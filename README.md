# kroger-walk

A 3D walkthrough of a real Kroger store (store `02600580`). Products are placed on the shelves using the aisle, bay and shelf data from the Kroger API, so you can plan a shopping trip and send the list to your Kroger cart.

- Plan: `.omc/plans/kroger-walk.md`
- What the API returns: `docs/api-findings.md`

## Setup

```sh
cp .env.example .env              # fill in KROGER_CLIENT_ID / KROGER_CLIENT_SECRET
npm install
npm run find-store -- <zip>       # put the store's locationId into .env as LOCATION_ID
npm run probe                     # writes data/probe-report.json
```

---

## Store survey checklist

Take this to the store, on paper or your phone. Rough numbers are fine. Pace distances out (one normal step is about 2.5 ft), or count shelf sections (one section is about 4 ft wide). Take photos wherever it's easier than writing.

"Front" means the checkout and entrance side. Directions like left and right assume you are **standing inside the front doors, looking into the store**.

### 1. Store shape and entrances
Already known from satellite measurement ([docs/store-footprint-satellite.png](docs/store-footprint-satellite.png); footprint 11,797 m² ≈ 127,000 sq ft, perimeter 1,525 ft):
- [x] Front wall (bottom edge in the image, where the entrance is): **~470 ft** wide, outside to outside
- [x] Building depth, outside walls: **~255–290 ft** (the image is slightly skewed; use ~270 ft). The back-right corner has a ~38 ft notch, probably the loading dock.
- [x] **Sales-floor depth**, from inside the front doors to the back wall of the shopping area: **230 ft** (decided; the remaining ~40 ft of building depth is back room). Section 2's front gap + aisle length + back gap should add up to about this.
- [ ] Number of entrances: ______
- [ ] Where each entrance is along the front (for example "near the left corner" or "middle"):
  - Entrance 1: __________________
  - Entrance 2: __________________
- [ ] Where the checkouts are (which part of the front) and roughly how many lanes: __________________
- [ ] Self-checkout location: __________________

### 2. Center aisles
- [ ] Which way do they run? (front to back / side to side): __________
- [ ] Typical aisle length: ______ ft (or ______ shelf sections)
- [ ] Distance from the center of one aisle to the center of the next (shelf plus walkway): ______ ft
- [ ] Gap between the front of the store and the front ends of the aisles: ______ ft
- [ ] Gap between the back ends of the aisles and the back wall: ______ ft
- [ ] **Aisle numbers in order, left to right** (read them off the hanging signs; note any gaps or wider walkways between groups):

  `____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____ ____`

  (The data includes aisles 2, 10, 12, 15–19, 21–27, 29, 36, 40, 44, 47, 49, 57, 59 and 61. Please confirm what's actually in the store.)
- [ ] Aisles that are refrigerated or freezer cases (glass doors): __________________
- [ ] Aisles that are shorter or longer than the rest: __________________
- [ ] Is there a separate general-merchandise or home section with its own aisles? Where? __________________

### 3. Which end is "bay 1", and which side is "L"? (important)
The API says which bay and which side an item is on, but not which end of the aisle bay 1 is at. Please check these items. For each, walk in from the **front (checkout) end** of the aisle and note which side the item is on (your left or right) and whether it's near the front, middle or back of the aisle.

| Item | API says | Your side (L/R) | Front / middle / back |
|---|---|---|---|
| Raisin Bran, large size (aisle 26) | R, bay 2 | | |
| Honey Nut Cheerios (aisle 26) | R, bay 14 | | |
| Malt-O-Meal cereals (aisle 26) | L, bay 10–12 | | |
| Kroger Large White Eggs (aisle 36) | L, bay 9–11 | | |
| Pepperidge Farm Farmhouse White Bread (aisle 10) | R, bay 1 | | |
| Kroger Classic White Bread (aisle 10) | R, bay 7 | | |
| Thomas' Plain Bagels (aisle 12) | L, bay 7 | | |

Bonus: take a photo of the label strip on the shelf edge under any item. Kroger tags sometimes print the aisle, bay and shelf.

### 4. Departments around the edges
For each one, note the **wall** (left / back / right / front) and **which part** of it (for example "left wall, front half" or "back wall, left third").

| Department | Wall and position | Shelving type (wall case, tables, counter, open cooler) |
|---|---|---|
| Produce (and produce tables) | | |
| Meat | | |
| Seafood | | |
| Deli | | |
| Bakery | | |
| Dairy (a long wall, about 43 bays) | | |
| Frozen | | |
| Back wall (anything not listed above) | | |
| Floral | | |
| Pharmacy | | |
| Other (Starbucks, liquor, customer service, etc.) | | |

- [ ] Produce tables: how many, and roughly where in the produce area? __________________
- [ ] Where are the dairy bays numbered from? Bay 1 is at the ______ end. Milk gallons (dairy bays 38–43) are near: __________________
- [ ] Where are the meat bays numbered from? Chicken breasts (meat bays 2–5) are near: __________________. Ground beef (meat bays 6–9) is near: __________________

### 5. Rough sketch
A quick top-down drawing on paper is very useful: walls, doors, checkouts, the aisle block with numbers, and labelled departments. Take a photo of it and drop it in `docs/`.
