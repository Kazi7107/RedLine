# Market value snapshot: Cars.com, December 6, 2026

Market value in Redline (`typicalPrice` / `typicalMileage` in `seed.ts`) is the median asking price and median mileage of current used listings for the trim. The app then adjusts it for the buyer's mileage (about $0.06 per mile for cars, $0.04 for trucks).

## How the numbers were collected

- **Site:** Cars.com, one search per trim, run by hand in a browser.
- **Search:** used, exact year, make, model and trim; **Clean title** filter on; within **100 miles of 98101** (Seattle).
- **Too few listings (under 5):** widened to 500 miles, counting only Washington listings ("WA-wide").
- **Median:** middle listing by price (average of the middle two for an even count). Listings with no price were left out of the price median.
- **BMW:** trim names are inconsistent on Cars.com, so the 3 Series was searched by model and sorted by hand. The 328i count includes 328i xDrive but not the 328 Gran Turismo.

**Caveat:** Cars.com's "Clean title" filter keeps only cars with a verified clean history report. That's stricter than just excluding salvage, rebuilt and flood titles, and it is why many trims had fewer than 5 listings.

## What the app uses

| Trim | Listings | Median price | Median mileage | Area | Used in app as |
|---|---|---|---|---|---|
| 2017 Honda Civic EX | 5 | $17,195 | 79,850 | WA-wide | **Measured**: $17,200 @ 79,850 |
| 2015 Ford Focus SE | 5 | $9,932 | 93,403 | 100 mi | **Measured**: $9,950 @ 93,400 |
| 2015 Toyota Prius Two | 5 | $11,999 | 115,029 | 100 mi | **Measured**: $12,000 @ 115,000 |
| 2016 BMW 328i | 6 | $15,440 | 67,473 | 100 mi | **Measured**: $15,450 @ 67,500 |
| 2015 Ford F-150 XLT | 11 | $16,497 | 127,850 | 100 mi | **Measured**: $16,500 @ 127,850 |
| 2015 Ford F-150 Lariat | 6 | $21,750 | 127,354 | 100 mi | **Measured**: $21,750 @ 127,350 |

**Scaled siblings.** When another trim of the same model had fewer than 5 listings, its old estimate was scaled by how much the measured trim(s) moved, compared at the same mileage. These still show as estimates in the app.

| Model | Scale factor | From | Trims scaled |
|---|---|---|---|
| 2017 Civic | ×1.062 | EX | LX $15,900 → $16,900; Sport $16,800 → $17,850 |
| 2015 Focus | ×1.196 | SE | S $7,400 → $8,850; Titanium $9,900 → $11,850 |
| 2015 Prius | ×0.923 | Two | Three $14,200 → $13,100; Four $15,500 → $14,300 |
| 2016 BMW 3 Series | ×0.955 | 328i | 320i $13,900 → $13,300; 340i $19,900 → $19,000 |
| 2015 F-150 | ×0.807 | avg of XLT (0.773) and Lariat (0.842) | XL $18,500 → $14,950 |

**Unchanged.** The 2016 Corolla (no trim had 5+ listings with the clean-title filter) and every other model in the catalog keep their earlier estimates.

## Thin results (fewer than 5 listings, not used directly)

| Trim | Listings | Median price | Median mileage |
|---|---|---|---|
| 2017 Civic LX | 3 | $18,962 | 56,100 |
| 2017 Civic Sport | 2 (1 priced) | $17,199 | 87,963 |
| 2016 Corolla L | 2 | $10,948 | 128,138 |
| 2016 Corolla LE | 3 | $15,987 | 100,638 |
| 2016 Corolla S | 0 | n/a | n/a |
| 2015 Focus S | 0 | n/a | n/a |
| 2015 Focus Titanium | 1 | $10,490 | 45,175 |
| 2015 Prius Three | 1 | $16,788 | 42,240 |
| 2015 Prius Four | 1 | $13,150 | 161,089 |
| 2016 BMW 320i | 1 | $13,700 | 74,139 |
| 2016 BMW 340i | 0 | n/a | n/a |
| 2015 F-150 XL | 3 | $13,425 | 144,271 |

## Search URLs

Pattern (swap year, make, model and trim; `maximum_distance=500` for WA-wide):

```
https://www.cars.com/shopping/results/?stock_type=used&year_min=2015&year_max=2015&makes[]=ford&models[]=ford-f_150&trims[]=ford-f_150-xlt&clean_title=true&include_shippable=false&zip=98101&maximum_distance=100&sort=list_price&page_size=100
```

BMW searches use `models[]=bmw-320`, `bmw-328` and `bmw-340` with no trim parameter.
