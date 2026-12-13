import { describe, expect, it } from "vitest";
import { lookupLocale } from "@/lib/data/mock/locales";

describe("lookupLocale", () => {
  it("places ZIPs outside the exact table in their real county", () => {
    expect(lookupLocale("98226")).toMatchObject({ county: "Whatcom", salesTaxRate: 0.092, rta: false }); // Bellingham
    expect(lookupLocale("98310")).toMatchObject({ county: "Kitsap", rta: false }); // Bremerton
    expect(lookupLocale("98362")).toMatchObject({ county: "Clallam", rta: false }); // Port Angeles
    expect(lookupLocale("98020")).toMatchObject({ county: "Snohomish", rta: true }); // Edmonds
    expect(lookupLocale("99301")).toMatchObject({ county: "Franklin" }); // Pasco
  });

  it("keeps whole-city prefixes and exact entries", () => {
    expect(lookupLocale("98101")).toMatchObject({ city: "Seattle", salesTaxRate: 0.1055, rta: true });
    expect(lookupLocale("98409")).toMatchObject({ city: "Tacoma", salesTaxRate: 0.105 });
    expect(lookupLocale("98225")).toMatchObject({ city: "Bellingham", county: "Whatcom" });
  });

  it("never invents a 'Washington County' for an unknown WA ZIP", () => {
    const l = lookupLocale("98990");
    expect(l).not.toBeNull();
    expect(l!.county).toBe("");
  });

  it("rejects non-WA ZIPs", () => {
    expect(lookupLocale("97201")).toBeNull();
  });
});
