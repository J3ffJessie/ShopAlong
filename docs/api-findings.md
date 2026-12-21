# Kroger API findings (M0 probe, store 02600580, 2026-12-21)

The probe ran 34 searches (34 calls) and returned 679 products. 666 of them (98%) have `aisleLocations`, and 88 (13%) have more than one location.

## Aisle numbers in `aisleLocations.number`
- Center aisles use their real numbers with gaps between them: 2, 10, 12, 15–19, 21–27, 29, 36, 40, 44, 47, 49, 57, 59, 61. Their description is "AISLE n".
- Department codes:
  - `100 DAIRY` (bays up to 43)
  - `101 MEAT`
  - `102 SEAFOOD`
  - `103 DELI`
  - `105 PRODUCE`
  - `109 FUEL CENTER`
  - `150 FRONT-OTHER`
  - `152 BACK WALL`
  - `300 CHECKLANE n`
  - `35x PRODUCE TABLE n` (351 is table 2, 355 is table 6)
  - `44x DELI n` (441 is DELI 2)
  - `45x BAKERY n` (459 is BAKERY 5)
  - `900 ROLLING FIXTURES`
- Number `0`, with a description of FRUIT, PRODUCE, MEAT, DELI/BAKE, GROCERY or DRUG/GM, means the department is known but there is no side, bay or shelf. These products are placed in the department area without a position.

## Fields
- `side`: `L` or `R`, and missing on the department-only (`0`) entries.
- `bayNumber`: 1–43, plus `999` (seen on FRONT-OTHER, meaning it isn't a real bay).
- `shelfNumber`: 1–18 (high values appear on produce tables and service counters). It is assumed that 1 is the bottom shelf.
- `shelfPositionInBay`: 1–40. `numberOfFacings`: 1–14.

## Not yet confirmed (check with the reference products)
- Bay 1 is assumed to be at the front (checkout) end of each aisle.
- L and R are assumed to be as you face into the aisle from the front.
