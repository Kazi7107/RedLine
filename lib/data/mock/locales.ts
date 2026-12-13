import type { Locale } from "../../cost/types";
import { isWashingtonZip } from "../../validation";
import { COUNTY_BY_ZIP } from "./wa-zip-county";

/**
 * Washington sales tax by ZIP, approximated from WA DOR location codes.
 * All EXACT rates checked against the WA DOR address rate lookup (webgis.dor.wa.gov),
 * period Q4 2026, using each city's city hall address. Other ZIPs are placed in their
 * county (wa-zip-county.ts) and get that county's main-city rate (COUNTY below).
 * Future (db): could become the wa_tax_rates reference table, loaded quarterly
 * from the WA DOR rate files (they key by location code, not ZIP, so the
 * table maps ZIP -> location code -> rate).
 */
const EXACT: Record<string, Omit<Locale, "zip">> = {
  "98201": { city: "Everett", county: "Snohomish", salesTaxRate: 0.099, rta: true },
  "98203": { city: "Everett", county: "Snohomish", salesTaxRate: 0.099, rta: true },
  "98012": { city: "Mill Creek", county: "Snohomish", salesTaxRate: 0.106, rta: true },
  "98011": { city: "Bothell", county: "King", salesTaxRate: 0.103, rta: true },
  "98004": { city: "Bellevue", county: "King", salesTaxRate: 0.103, rta: true },
  "98052": { city: "Redmond", county: "King", salesTaxRate: 0.104, rta: true },
  "98105": { city: "Seattle", county: "King", salesTaxRate: 0.1055, rta: true },
  "98195": { city: "Seattle", county: "King", salesTaxRate: 0.1055, rta: true },
  "98402": { city: "Tacoma", county: "Pierce", salesTaxRate: 0.105, rta: true },
  "98225": { city: "Bellingham", county: "Whatcom", salesTaxRate: 0.092, rta: false },
  "98501": { city: "Olympia", county: "Thurston", salesTaxRate: 0.10, rta: false },
  "98660": { city: "Vancouver", county: "Clark", salesTaxRate: 0.089, rta: false },
  "98801": { city: "Wenatchee", county: "Chelan", salesTaxRate: 0.09, rta: false },
  "98901": { city: "Yakima", county: "Yakima", salesTaxRate: 0.086, rta: false },
  "99163": { city: "Pullman", county: "Whitman", salesTaxRate: 0.082, rta: false },
  "99201": { city: "Spokane", county: "Spokane", salesTaxRate: 0.091, rta: false },
  "99336": { city: "Kennewick", county: "Benton", salesTaxRate: 0.088, rta: false },
};

/**
 * Fallback rate for each county: the Q4 2026 combined rate of its main city (named per
 * line) from the WA DOR local sales & use tax rate table. RTA is set only for the three
 * Sound Transit counties; the district doesn't cover their rural edges (e.g. Enumclaw,
 * Gig Harbor, Monroe), so those ZIPs are slightly overcharged until they're added to EXACT.
 */
const COUNTY: Record<string, { salesTaxRate: number; rta: boolean }> = {
  Adams: { salesTaxRate: 0.082, rta: false }, // Othello
  Asotin: { salesTaxRate: 0.085, rta: false }, // Clarkston
  Benton: { salesTaxRate: 0.088, rta: false }, // Kennewick
  Chelan: { salesTaxRate: 0.09, rta: false }, // Wenatchee
  Clallam: { salesTaxRate: 0.089, rta: false }, // Port Angeles
  Clark: { salesTaxRate: 0.089, rta: false }, // Vancouver
  Columbia: { salesTaxRate: 0.084, rta: false }, // Dayton
  Cowlitz: { salesTaxRate: 0.082, rta: false }, // Longview
  Douglas: { salesTaxRate: 0.088, rta: false }, // East Wenatchee
  Ferry: { salesTaxRate: 0.08, rta: false }, // Republic
  Franklin: { salesTaxRate: 0.089, rta: false }, // Pasco
  Garfield: { salesTaxRate: 0.081, rta: false }, // Pomeroy
  Grant: { salesTaxRate: 0.085, rta: false }, // Moses Lake
  "Grays Harbor": { salesTaxRate: 0.0908, rta: false }, // Aberdeen
  Island: { salesTaxRate: 0.093, rta: false }, // Oak Harbor
  Jefferson: { salesTaxRate: 0.095, rta: false }, // Port Townsend
  King: { salesTaxRate: 0.103, rta: true }, // Bellevue
  Kitsap: { salesTaxRate: 0.092, rta: false }, // Bremerton
  Kittitas: { salesTaxRate: 0.086, rta: false }, // Ellensburg
  Klickitat: { salesTaxRate: 0.077, rta: false }, // Goldendale
  Lewis: { salesTaxRate: 0.084, rta: false }, // Chehalis
  Lincoln: { salesTaxRate: 0.08, rta: false }, // Davenport
  Mason: { salesTaxRate: 0.089, rta: false }, // Shelton
  Okanogan: { salesTaxRate: 0.085, rta: false }, // Omak
  Pacific: { salesTaxRate: 0.082, rta: false }, // Raymond
  "Pend Oreille": { salesTaxRate: 0.077, rta: false }, // Newport
  Pierce: { salesTaxRate: 0.103, rta: true }, // Lakewood
  "San Juan": { salesTaxRate: 0.0865, rta: false }, // Friday Harbor
  Skagit: { salesTaxRate: 0.09, rta: false }, // Mount Vernon
  Skamania: { salesTaxRate: 0.08, rta: false }, // Stevenson
  Snohomish: { salesTaxRate: 0.099, rta: true }, // Everett
  Spokane: { salesTaxRate: 0.091, rta: false }, // Spokane
  Stevens: { salesTaxRate: 0.08, rta: false }, // Colville
  Thurston: { salesTaxRate: 0.1, rta: false }, // Olympia
  Wahkiakum: { salesTaxRate: 0.078, rta: false }, // Cathlamet
  "Walla Walla": { salesTaxRate: 0.091, rta: false }, // Walla Walla
  Whatcom: { salesTaxRate: 0.092, rta: false }, // Bellingham
  Whitman: { salesTaxRate: 0.082, rta: false }, // Pullman
  Yakima: { salesTaxRate: 0.086, rta: false }, // Yakima
};

/** Whole prefixes that are one city, used before the county default. */
const CITY_PREFIX: Record<string, Omit<Locale, "zip">> = {
  "981": { city: "Seattle", county: "King", salesTaxRate: 0.1055, rta: true },
  "984": { city: "Tacoma", county: "Pierce", salesTaxRate: 0.105, rta: true },
};

/** Statewide fallback for a WA ZIP we can't place (new ZIPs): a mid-range rate, no county claimed. */
const UNKNOWN: Omit<Locale, "zip"> = { city: "", county: "", salesTaxRate: 0.089, rta: false };

export function lookupLocale(zip: string): Locale | null {
  if (!isWashingtonZip(zip)) return null;
  if (EXACT[zip]) return { zip, ...EXACT[zip] };
  const county = COUNTY_BY_ZIP.get(zip);
  const city = CITY_PREFIX[zip.slice(0, 3)];
  if (city && (!county || county === city.county)) return { zip, ...city };
  if (county && COUNTY[county]) return { zip, city: "", county, ...COUNTY[county] };
  return { zip, ...UNKNOWN };
}
