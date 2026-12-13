/**
 * The live DataSource.
 *
 * Live from free public APIs (no database yet; Next's data cache holds responses):
 *   - MPG per trim:      FuelEconomy.gov  /vehicle/{epaId}            (30 days)
 *   - Recalls:           NHTSA            /recalls/recallsByVehicle   (1 day)
 *   - Complaint counts:  NHTSA            /complaints/complaintsByVehicle (1 day)
 *   - VIN decode:        NHTSA vPIC       /DecodeVinValues            (1 year)
 *   - Gas price:         EIA weekly WA regular with EIA_API_KEY, otherwise
 *                        FuelEconomy.gov's U.S. average             (12 hours)
 *
 * From reference data (lib/data/reference.ts), because no free API has it:
 * the catalog, vehicle class, resale factor, units sold, risk flags, AAA cost
 * factors, WA tax and fee tables, and typical listings (market value).
 *
 * Any API failure falls back to the reference value with `stale: true`, so a
 * government API outage shows a "paused" note instead of an error page.
 */
import "server-only";
import { unstable_cache } from "next/cache";
import { getStateRegular } from "../sources/eia";
import { getCombinedMpg, getNationalRegular } from "../sources/fueleconomy";
import { decodeVin, getComplaints, getRecalls } from "../sources/nhtsa";
import { complaintSummary, countComplaints, matchTrim, normalizeRecalls } from "../sources/nhtsa-normalize";
import { lookupLocale } from "./mock/locales";
import {
  BY_MODEL,
  REFERENCE_DATES,
  daysAgo,
  listCatalog,
  referenceMarketValue,
  referenceSafety,
  resolve,
  stamp,
  today,
  typicalListing,
  vehicleRecord,
  isOlderThan,
  listingAreaFor,
  listingCountFor,
  MARKET_STALE_DAYS,
} from "./reference";
import type { DataSource, PricePoint, SafetyData, VinDecodeResult } from "./types";

/**
 * Market values: trims with a listingCount come from the Cars.com snapshot on
 * LISTINGS_DATE (lib/data/mock/listings-snapshot.md); the rest are estimates
 * entered on ESTIMATES_DATE. Update these when the snapshot is refreshed.
 */
const LISTINGS_DATE = "2026-12-06";
const ESTIMATES_DATE = "2026-11-01";
const REFERENCE_GAS = 4.29;

const warn = (what: string, err: unknown) => console.warn(`[redline] ${what} failed, using reference data:`, (err as Error).message);

/**
 * NHTSA counts per model, cached for a day. Thousands of raw complaints go in; a few numbers come out.
 * Any failed call throws, and unstable_cache doesn't store a throw, so a brief outage
 * isn't pinned for 24 hours. The next request tries NHTSA again.
 */
const nhtsaCounts = unstable_cache(
  async (year: number, make: string, model: string) => {
    const [recalls, complaints] = await Promise.all([getRecalls(year, make, model), getComplaints(year, make, model)]);
    return {
      recalls: normalizeRecalls(recalls),
      complaints: countComplaints(complaints),
      complaintTotal: complaints.length,
      pulledAt: today(),
    };
  },
  ["nhtsa-counts-v4"],
  { revalidate: 60 * 60 * 24 },
);

export const liveSource: DataSource = {
  name: "live",

  async listCatalog() {
    // Future (db): select from vehicle_models join vehicle_trims.
    return listCatalog();
  },

  async getVehicle(key) {
    const hit = resolve(key);
    if (!hit) return null;
    try {
      const mpg = await getCombinedMpg(hit.trim.epaId);
      return vehicleRecord(hit, mpg, stamp("fueleconomy", today()));
    } catch (err) {
      warn(`FuelEconomy.gov MPG for ${hit.trimKey}`, err);
      return vehicleRecord(hit, hit.trim.mpg, stamp("fueleconomy", daysAgo(30), true));
    }
  },

  async getSafety(modelKey): Promise<SafetyData> {
    const m = BY_MODEL.get(modelKey);
    if (!m) throw new Error(`Unknown model ${modelKey}`);
    const ref = referenceSafety(modelKey, stamp("nhtsa", daysAgo(7), true));
    const { year, make } = m.seed;
    const model = m.seed.nhtsaModel ?? m.seed.model;

    let live: Awaited<ReturnType<typeof nhtsaCounts>>;
    try {
      live = await nhtsaCounts(year, make, model);
    } catch (err) {
      warn(`NHTSA for ${modelKey}`, err);
      return ref;
    }
    const counted = Object.values(live.complaints).reduce((s, n) => s + (n ?? 0), 0);
    // NHTSA sometimes files no complaints under a model it has recalls for (2015 F-150).
    // That's a gap in their index, not a spotless car, so keep the reference counts.
    const complaintsGap = counted === 0 && Object.keys(m.seed.complaints).length > 0;
    const complaints = complaintsGap ? m.seed.complaints : live.complaints;

    return {
      recalls: live.recalls,
      complaints,
      complaintSummary: complaintsGap ? m.seed.complaintSummary : complaintSummary(complaints),
      unitsSold: m.seed.unitsSold, // Future (db): vehicle_models.units_sold
      stamp: stamp(
        "nhtsa",
        complaintsGap ? ref.stamp.pulledAt : live.pulledAt,
        false,
        complaintsGap ? "NHTSA (complaint counts from reference data)" : undefined,
      ),
    };
  },

  async getGasPrice(): Promise<PricePoint> {
    const key = process.env.EIA_API_KEY;
    if (key) {
      try {
        const { value, period } = await getStateRegular(key, "WA");
        return { value, stamp: stamp("eia", period) };
      } catch (err) {
        warn("EIA WA gas price", err);
      }
    }
    try {
      const value = await getNationalRegular();
      return { value, stamp: stamp("fueleconomy", today(), false, "FuelEconomy.gov (U.S. average)") };
    } catch (err) {
      warn("FuelEconomy.gov gas price", err);
      return { value: REFERENCE_GAS, stamp: stamp("eia", daysAgo(7), true) };
    }
  },

  async getMarketValue(trimKey, mileage) {
    // Median listing price for this trim from the snapshot, adjusted for the buyer's mileage.
    const n = listingCountFor(trimKey);
    const date = n ? LISTINGS_DATE : ESTIMATES_DATE;
    const stale = isOlderThan(date, MARKET_STALE_DAYS);
    const where = listingAreaFor(trimKey) === "wa" ? "across Washington" : "near Seattle";
    const priceStamp = n
      ? stamp("marketcheck", date, stale, `Cars.com listings ${where} (${n} cars)`)
      : stamp("marketcheck", date, stale, "Typical WA listing (estimate)");
    return referenceMarketValue(trimKey, mileage, priceStamp);
  },

  async getAaaStamp() {
    return stamp("aaa", REFERENCE_DATES.aaa);
  },

  async getLocale(zip) {
    // Future (db): wa_zip_locations → wa_tax_rates, wa_registration_fees.
    const locale = lookupLocale(zip);
    if (!locale) return null;
    return { locale, stamps: [stamp("wa-dor", REFERENCE_DATES.waDor), stamp("wa-dol", REFERENCE_DATES.waDol)] };
  },

  async decodeVin(raw): Promise<VinDecodeResult | null> {
    const vin = raw.trim().toUpperCase();
    // An outage throws through to the route's 503 ("VIN lookup is down"), so it isn't
    // reported as "we don't cover that car".
    const d = await decodeVin(vin);
    if (!d.year || !d.make || !d.model) return null;

    // vPIC says "RAV4" for the hybrid too; ElectrificationLevel tells them apart.
    const hybrid = /hybrid|HEV/i.test(d.electrification ?? "");
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const sameModel = (ours: string, theirs: string | null) =>
      !!theirs && (norm(ours).startsWith(norm(theirs)) || norm(theirs).startsWith(norm(ours)));
    const inYearMake = listCatalog().filter((c) => c.year === d.year && norm(c.make) === norm(d.make!));
    // Some makes put the sub-model in Model and the family in Series (BMW: "328i" / "3-series").
    let viaSeries = false;
    let candidates = inYearMake.filter((c) => sameModel(c.model, d.model));
    if (!candidates.length) {
      candidates = inYearMake.filter((c) => sameModel(c.model, d.series));
      viaSeries = candidates.length > 0;
    }
    const model =
      candidates.find((c) => /hybrid/i.test(c.model) === hybrid && norm(c.model) === norm(d.model!)) ??
      candidates.find((c) => /hybrid/i.test(c.model) === hybrid) ??
      candidates[0];
    if (!model) return null;

    const common = model.trims.find((t) => t.mostCommon)?.name;
    const names = model.trims.map((t) => t.name);
    // When the family came from Series, Model is usually the trim ("328i").
    const trimName = (viaSeries ? matchTrim(d.model, names, common) : null) ?? matchTrim(d.trim, names, common);
    const trim = model.trims.find((t) => t.name === trimName) ?? null;
    return {
      vin,
      modelKey: model.key,
      trimKey: trim?.key ?? null,
      year: model.year,
      make: model.make,
      model: model.model,
      trim: trim?.name ?? null,
      engine: trim?.engine ?? (d.displacementL ? `${Number(d.displacementL).toFixed(1)}L` : null),
    };
  },

  async getTypicalListing(key) {
    return typicalListing(key);
  },
};
