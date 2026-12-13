# Redline

**The true 5-year cost of a used car in Washington State.** Not just the sticker price: value you lose, fuel, insurance, maintenance, repairs, and taxes and registration, plus a reliability score built from NHTSA recalls and complaints.

UW CSS 496 capstone · Next.js (App Router, TypeScript) · Vercel

> **Status: complete for CSS 496.** Every screen, state and interaction is built and deployed on Vercel. MPG, recalls, owner complaints, VIN decoding and gas prices come **live** from FuelEconomy.gov, NHTSA and EIA. Market value, insurance, maintenance and WA taxes come from reference tables (no free API has them), checked against WA DOR, the 2025 transportation law (ESSB 5801), WA DOL and Bankrate. There is no database, by design: see [Why there's no database](#why-theres-no-database-plans-changed).

---

## Run it

```bash
npm install
npm run dev                  # http://localhost:3000, live data, no keys needed
# optional: cp .env.example .env.local and add a free EIA_API_KEY for WA gas prices
```

| Command | What it does |
| --- | --- |
| `npm run check` | lint + typecheck + tests + production build |
| `npm test` | Vitest unit tests (pure logic only) |
| `npm run screenshots` | Screens at 390px and 1440px into `screenshots/` (needs `npm start` running and Chrome installed) |

### Env vars (all optional, in `.env.local`)

| Var | Effect |
| --- | --- |
| `EIA_API_KEY` | Live Washington weekly gas price. Without it, gas uses FuelEconomy.gov's U.S. average. |
| `USE_MOCK_DATA=true` | Runs on the seed instead of the APIs (offline demos; tests always do this). |
| `MOCK_LATENCY=0` | Mock mode: turns off the artificial delay. Leave it on to see the loading states. |
| `MOCK_MARKETCHECK_LIMIT_HIT=true` | Mock mode: shows the stale market-value state, as if the listings snapshot were out of date. |

---

## What's built

| Route | Screen |
| --- | --- |
| `/` | Landing page: sticky header with scrollspy, hero with inline year/make/model, data-source strip, how it works, what we count, Focus vs Corolla "why it matters", sources table, FAQ, dark CTA band, footer |
| `/compare` | Empty state, then the add-car flow (year → make → model → trim with **Not sure**, mileage, price, ZIP, annual miles, optional VIN with a decode animation, inline validation, add/edit/remove up to 3 cars) |
| `/compare?cars=…` | Results: 5-year total + $/mo, 1-year/5-year toggle, biggest-cost callout, expandable breakdown with a "How we got this number" sheet on every line, reliability gauge, best-value pick with reason, share link, change ZIP/miles. Columns on desktop; swipeable cards with tabs on phones |
| `/car/[id]` | Detail: risk flags, year-by-year stacked chart + table, maintenance schedule, recalls with a next step, top complaint categories, inspection note |
| `/methodology` | Every category, sources and refresh rates, the adjustments (repairs +25% over 10 years old, German luxury +40 to 50%). `/how-it-works` redirects here |
| `/states` | Design-review gallery: empty, loading, error, stale price, link to 404 (not linked from the site, `noindex`) |
| any bad URL | 404 page |

**Try these:**
- `/compare?cars=2017-honda-civic-lx.68400.15900~2016-toyota-corolla-le.74200.14200~2015-ford-focus-se.81500.8900&zip=98201`
- Error state: add a **2009 Saturn Astra**
- Hybrid battery risk: `/car/2014-toyota-prius-two`
- VIN decode: on the add-car form, click **Try a sample VIN**, or paste `2T1BURHE5GC512345`

**Design system:** tokens are CSS custom properties in [app/globals.css](app/globals.css). Light mode only. Red is reserved for best value, the biggest cost and risk flags, and it always comes with a label or icon. Barlow Condensed for numbers and headlines, IBM Plex Sans for body text, IBM Plex Mono for sources. Fonts are self-hosted by `next/font`. No CSS framework, no chart library: the chart is HTML/CSS. Motion uses CSS plus one shared IntersectionObserver, and `prefers-reduced-motion` turns it all off.

---

## How the data flows

```
page / API route ──► lib/data/index.ts ──► DataSource (mock | live) ──► raw inputs
                           │                                              (MPG, recalls, gas,
                           ▼                                               market value, ZIP tax)
                     lib/cost/*  (pure, unit tested)
                           │
                           ▼
                  EstimateResponse  ◄── the shape /api/estimate returns
```

- **[lib/data/index.ts](lib/data/index.ts)** is the only module pages and routes call. It picks the source from `USE_MOCK_DATA`, runs the cost model and builds the response.
- **[lib/data/types.ts](lib/data/types.ts)** holds the `DataSource` interface and the `EstimateResponse` shape. The live implementation must keep both.
- **[lib/cost/](lib/cost/)** holds the pure math: cost model, reliability score, best value, horizon/monthly. No I/O.
- **`/api/estimate`** has `stage=summary` (totals) and `stage=full` (breakdown, recalls, complaints). The results page calls summary first, so the total shows before the breakdown.

### What's live and what's reference data

| Data | Source | Where |
| --- | --- | --- |
| Combined MPG per trim | **Live**, FuelEconomy.gov `/vehicle/{epaId}` (each trim's EPA id is in the seed) | [lib/sources/fueleconomy.ts](lib/sources/fueleconomy.ts) |
| Recalls | **Live**, NHTSA `recallsByVehicle` | [lib/sources/nhtsa.ts](lib/sources/nhtsa.ts) |
| Owner complaints by category | **Live**, NHTSA `complaintsByVehicle`, sorted into categories by component | [lib/sources/nhtsa-normalize.ts](lib/sources/nhtsa-normalize.ts) |
| VIN decode | **Live**, NHTSA vPIC, matched to the catalog | same |
| Gas price | **Live**, EIA weekly WA regular (with key), else FuelEconomy.gov U.S. average | [lib/sources/eia.ts](lib/sources/eia.ts) |
| Catalog of 28 cars, class, resale factor, units sold, risk flags | Reference | [lib/data/mock/seed.ts](lib/data/mock/seed.ts) via [lib/data/reference.ts](lib/data/reference.ts) |
| Market value (median WA listing for the trim ± mileage) | Reference: Cars.com snapshot (Dec 2026) for six trims with 5+ listings (Civic EX, Focus SE, Prius Two, BMW 328i, F-150 XLT and Lariat), estimates for the rest, including the homepage Civic LX and Corolla LE; in live mode each car's label says which, and values older than 90 days are marked as due for a refresh | [lib/data/mock/listings-snapshot.md](lib/data/mock/listings-snapshot.md), `typicalPrice` / `typicalMileage` in [lib/data/mock/seed.ts](lib/data/mock/seed.ts) |
| Insurance (Bankrate WA average), maintenance and repair factors (AAA) | Reference | `CLASS_PARAMS` in [lib/cost/calculate.ts](lib/cost/calculate.ts) |
| ZIP → sales tax / RTA | Reference (WA DOR, Q4 2026) | [lib/data/mock/locales.ts](lib/data/mock/locales.ts) |

[lib/data/live.ts](lib/data/live.ts) ties it together. Responses sit in Next's data cache (MPG 30 days, NHTSA 1 day, gas 12 hours). If an API fails, that line falls back to the reference value and is marked paused, so an outage never breaks a page. NHTSA quirks handled: it answers "no results" with HTTP 400, and it files no complaints under some models (2015 F-150), in which case the reference counts are used and labeled.

The cost model, reliability score, best-value pick, monthly math, URL sharing and validation are all real code with unit tests.

---

## Why there's no database (plans changed)

The original plan put Supabase (Postgres) behind the app: reference tables for the catalog, tax rates and cost factors, plus cache tables for API responses. That schema is still in [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) as a record of the design, but it is **not used**, on purpose:

- **Everything the app shows is either live or versioned reference data.** MPG, recalls, complaints, VINs and gas prices come straight from the government APIs. The catalog, WA tax rates and cost factors change a few times a year at most, so they live in typed, reviewed, tested files in the repo, where every change shows up in git history.
- **Caching is already handled.** Next's data cache on Vercel keeps API responses (MPG 30 days, NHTSA 1 day, gas 12 hours) and serves the reference value, marked as paused, if an API is down.
- **Nothing needs to be stored per user.** There are no accounts, and comparisons are shared through the URL, so there's nothing to save.
- **One less service** to run, secure, pay for and keep in sync with the code.

A database would earn its place if Redline added user accounts or saved comparisons, a catalog too big to ship in code, or paid data that has to be refreshed on a schedule. The spots that would read from it are marked `Future (db):` in [lib/data/live.ts](lib/data/live.ts).

## Future work

- **Fresher market values.** Market value comes from a hand-collected snapshot of WA listings; an automated feed would keep it current, but the ones available need a paid account.
- **Bigger catalog** than the current 28 cars.
- **Itemized DOL fees:** registration and title totals are not yet itemized against the DOL fee schedule, and SUVs over 4,000 lb don't get the higher weight fee.

---

## Project layout

```
app/                 routes, API routes, CSS (globals.css + styles/*)
components/          shared UI (header, footer, gauge, sheet, count-up)
components/compare/  add-car form, roster, result card, states, data hook
components/detail/   year-by-year chart
components/landing/  hero quick start
lib/cost/            pure cost model (tested)
lib/data/            data layer: index (entry), types (contract), reference, mock/, live.ts
lib/sources/         API clients: FuelEconomy.gov, NHTSA, EIA (+ pure normalizers, tested)
lib/share.ts         comparison <-> URL (tested)
lib/view.ts          card/chart view models (tested)
lib/catalog.ts       dropdown helpers (tested)
supabase/migrations/ original database schema (not used, see above)
tests/               Vitest
```

---

A University of Washington capstone project by Kazim Syed. Costs are Washington-specific for now. Estimates, not quotes.
