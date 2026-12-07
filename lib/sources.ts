/** Client-safe descriptions of each data source. Shown on the landing page and /methodology. */
import type { SourceId } from "./data/types";

export interface SourceInfo {
  id: SourceId;
  name: string;
  short: string;
  gives: string;
  usedFor: string;
  refresh: string;
  url: string;
}

export const SOURCES: SourceInfo[] = [
  {
    id: "nhtsa",
    name: "NHTSA",
    short: "NHTSA",
    gives: "Recalls and owner complaints for each model year",
    usedFor: "Reliability score, recall list, complaint categories",
    refresh: "Daily",
    url: "https://www.nhtsa.gov/recalls",
  },
  {
    id: "fueleconomy",
    name: "FuelEconomy.gov",
    short: "FuelEconomy.gov",
    gives: "Combined MPG for the exact trim and engine",
    usedFor: "Fuel cost",
    refresh: "Monthly",
    url: "https://www.fueleconomy.gov",
  },
  {
    id: "eia",
    name: "EIA",
    short: "EIA",
    gives: "Washington average retail gas price",
    usedFor: "Fuel cost",
    refresh: "Weekly",
    url: "https://www.eia.gov/petroleum/gasdiesel/",
  },
  {
    id: "aaa",
    name: "AAA Your Driving Costs",
    short: "AAA",
    gives: "Maintenance and repair averages by type of car",
    usedFor: "Maintenance, repairs, value you lose",
    refresh: "Yearly",
    url: "https://newsroom.aaa.com/tag/your-driving-costs/",
  },
  {
    id: "bankrate",
    name: "Bankrate",
    short: "Bankrate",
    gives: "Average full-coverage insurance premium in Washington",
    usedFor: "Insurance range",
    refresh: "Yearly",
    url: "https://www.bankrate.com/insurance/car/average-cost-of-car-insurance-in-washington",
  },
  {
    id: "wa-dol",
    name: "WA Department of Licensing",
    short: "WA DOL",
    gives: "Registration, title and plate fees",
    usedFor: "Taxes and registration",
    refresh: "Yearly, or when fees change",
    url: "https://dol.wa.gov",
  },
  {
    id: "wa-dor",
    name: "WA Department of Revenue",
    short: "WA DOR",
    gives: "Sales tax rate for your ZIP, plus the Sound Transit (RTA) tax",
    usedFor: "Taxes and registration",
    refresh: "Quarterly",
    url: "https://dor.wa.gov",
  },
  {
    id: "marketcheck",
    name: "WA listings snapshot",
    short: "Listings",
    gives: "Median asking price and mileage of used listings for each trim near Seattle",
    usedFor: "Value you lose, and whether the asking price is over market",
    refresh: "Updated by hand, a few times a year",
    url: "https://github.com/Kazi7107/RedLine/blob/main/lib/data/mock/seed.ts",
  },
];

export const SOURCE_BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s])) as Record<SourceId, SourceInfo>;
