# Plan: kroger-walk — 3D walkthrough of a local Kroger for pre-planning a trip

**Status:** pending approval
**Date:** 2026-12-21
**Repo state:** empty directory; every file below is new.

## Requirements summary

| Decision | Choice (from interview) |
|---|---|
| Store layout source | A hand-written JSON file describing one local store |
| Shelf contents | A one-time seed script runs category searches against the Kroger Products API for that store and caches the results |
| Cart | Kept in the app, in walking order, with one button that pushes it to the real Kroger cart (OAuth) |
| Devices | Desktop (first-person WASD and mouse) and phone (touch joystick and drag to look) |
| Hosting | Runs locally (phone connects over home Wi-Fi), with config set up so it can be hosted later without a rewrite |

What the Kroger API can and can't do, which the design depends on:
- `GET /v1/products?filter.term=&filter.locationId=` returns `aisleLocations[]` (`number`, `description`, `side`, `bayNumber`, `shelfNumber`, `shelfPositionInBay`, `numberOfFacings`), plus price and image URLs. It is search only (up to 50 results per call), with a limit of about 10,000 calls a day.
- `GET /v1/locations` gives store details but **no floor plan**, which is why the layout comes from our own JSON file.
- `PUT /v1/cart/add` needs a user OAuth token (`cart.basic:write`) and can only add items; it can't read the cart.
- **Not yet confirmed:** what `side` and `bayNumber` mean physically, and how perimeter departments are reported. Milestone 0 checks this before any 3D work starts.

## Stack

- **Frontend:** Vite + TypeScript + plain three.js. Plain three.js rather than React Three Fiber because the phone needs fine control over draw calls and instancing. The 2D overlay UI (search, cart, product panel) is plain DOM.
- **Backend:** Node 22 + Fastify + better-sqlite3. It holds the API keys, the product cache, the image proxy, the cart and the OAuth flow.
- **Shared:** TypeScript types and the layout schema (zod), used by both sides.
- **Tests:** Vitest (unit tests) and Playwright (smoke tests on desktop and a mobile viewport).

```
kroger-walk/
  data/store-layout.json        # your store, hand-written
  data/seed-terms.txt           # ~300 category search terms
  shared/layout-schema.ts       # zod schema + types
  shared/placement.ts           # aisle/bay/shelf -> world coords (pure, unit-tested)
  server/src/{index,kroger,cache,images,cart,oauth}.ts
  server/scripts/{find-store,probe-aisles,seed}.ts
  web/src/{main,store-builder,products,controls-desktop,controls-touch,interact,minimap,route,ui}.ts
  .env.example                  # KROGER_CLIENT_ID, KROGER_CLIENT_SECRET, LOCATION_ID, BASE_URL, PORT
```

## Implementation steps

### M0. API spike (de-risk before building anything)
1. `server/scripts/find-store.ts --zip 12345` calls the Locations API and prints `locationId`, name and address.
2. `server/scripts/probe-aisles.ts` runs about 30 varied terms (cereal, milk, bananas, ground beef, bread, frozen pizza, shampoo) and writes `data/probe-report.json`, which records:
   - the share of products that have `aisleLocations`;
   - every distinct `aisleLocations.description` and `number` (to see how produce, meat and dairy are reported);
   - the values seen for `side`, and the ranges of `bayNumber` and `shelfNumber`.
3. Compare the report with 3 or 4 products you know the location of in the real store. That settles what L/R and bay 1 mean (see "Store facts to collect").

**Exit:** a short `docs/api-findings.md` that defines what side, bay and shelf mean and how departments map to `aisleLocations`.

### M1. Server, cache and seed
1. `server/src/kroger.ts`: client-credentials token with caching and refresh, a typed product search, and 429 handling (back off, then stop for the day).
2. `server/src/cache.ts`: SQLite tables `products(productId PK, upc, description, brand, size, price, promoPrice, imageUrl, categories, fetchedAt)` and `locations(productId, aisleNum, aisleDesc, side, bay, shelf, posInBay, facings)`.
3. `server/scripts/seed.ts`: for each term in `data/seed-terms.txt`, fetch up to 2 pages (100 products) and upsert them. A budget guard stops at 2,000 calls. It is safe to re-run, and products older than 7 days get refreshed.
4. Endpoints:
   - `GET /api/layout`
   - `GET /api/products?aisle=N` (everything placed in that aisle)
   - `GET /api/search?q=` (cache first; on a miss it calls the live API, caches and returns)
   - `GET /api/img/:productId` (downloads the image once, stores it on disk and serves it with CORS headers)

### M2. Layout schema and a 2D check (before any 3D)
1. `shared/layout-schema.ts`. Units are feet, and the origin is the front-left corner of the store, seen from the entrance looking in.
   ```jsonc
   {
     "storeName": "...", "locationId": "...",
     "footprint": { "width": 220, "depth": 160 },
     "entrances": [{ "x": 40, "wall": "front", "width": 12 }],
     "checkout": { "x": 60, "y": 10, "w": 100, "d": 15 },
     "aisles": {
       "count": 24, "firstX": 50, "spacing": 9,   // centre to centre, numbered left to right
       "startY": 30, "length": 80,
       "bayWidth": 4, "shelvesPerBay": 5, "shelfHeight": 6.5,
       "bay1End": "front",                        // set by the M0 findings
       "leftSide": "west",                        // set by the M0 findings
       "overrides": { "7": { "length": 60 } }     // for odd aisles
     },
     "departments": [
       { "name": "Produce", "match": ["PRODUCE"], "rect": [0, 30, 40, 80], "fixture": "tables" },
       { "name": "Dairy", "match": ["DAIRY"], "rect": [50, 120, 120, 10], "fixture": "coolers", "wall": "back" }
     ],
     "unplacedBin": { "x": 10, "y": 15 }          // the "location unknown" display
   }
   ```
2. `shared/placement.ts`: `placeProduct(loc, layout) -> { x, y, z, facing }` and `placeDepartmentItem(...)`. It is pure code with no rendering.
3. A debug page at `web/debug.html` draws the floor plan top-down on a 2D canvas, with a dot for every cached product. You check it against the real store before building any 3D.

### M3. 3D store shell and walking (desktop)
1. `web/src/store-builder.ts`: builds the floor, walls, entrance gap, checkout, aisle shelving (one InstancedMesh per fixture type), department fixtures and hanging aisle-number signs, all from the layout file.
2. `web/src/controls-desktop.ts`: PointerLockControls with WASD and arrow keys, eye height 5.5 ft, walking speed 4 ft/s (Shift to go faster). It collides against aisle and fixture boxes so you can't walk through shelves.
3. `web/src/minimap.ts`: a top-down canvas in the corner showing where you are and which way you face. Clicking an aisle on it teleports you there.

### M4. Products on the shelves and interaction
1. `web/src/products.ts`: each product is a flat card textured with its image, sized by `facings` and placed with `placeProduct`.
   - Each aisle's products load lazily when you come within 2 aisles of it, and are freed when you are more than 6 aisles away.
   - Far aisles show plain colored blocks instead of product images.
   - Each aisle has one texture atlas, so each aisle costs about one draw call.
2. `web/src/interact.ts`: click or tap a card (raycast) to open a panel with the name, size, price/promo, aisle, bay and shelf, a quantity control and "Add to cart". Items already in the cart get a highlighted outline.
3. Search box: results come from `/api/search`, and picking one draws a guide line on the floor to its shelf and highlights it. Products with no location go to the "location unknown" bin and are flagged in the cart.

### M5. Cart in walking order
1. `server/src/cart.ts`: the cart is stored in SQLite (one user), so desktop and phone share it. Endpoints: `GET/POST/PATCH/DELETE /api/cart`.
2. `web/src/route.ts`: sorts the cart into the order you'd walk it. The route goes from the entrance through the departments in layout order, then the aisles in a zig-zag (each aisle walked in the direction it is entered), then checkout. Within an aisle, items are sorted by bay.
3. The cart panel lists items grouped by aisle in that order, with a total estimated price and a printable view. "Walk route" draws the path on the minimap and the floor.

### M6. Push to the real Kroger cart
1. `server/src/oauth.ts`: authorization-code flow with PKCE (`/auth/login`, `/auth/callback`), scope `cart.basic:write`. Tokens are stored server-side and refreshed automatically.
2. `POST /api/cart/push` calls `PUT /v1/cart/add` with `items[{ upc, quantity, modality: "PICKUP" }]` and reports which items succeeded and which failed. Since the API can't read the cart, pushing twice adds the items twice: the UI shows "last pushed at" and asks for confirmation before pushing again.
3. While running locally, sign in from the desktop. The redirect goes to `http://localhost:PORT/auth/callback`, which a phone can't reach. The phone uses the same server-side token once you've signed in on the desktop.

### M7. Phone
1. `web/src/controls-touch.ts`: a virtual joystick on the left half of the screen for walking and dragging on the right half to look; a tap picks a product.
2. Phone settings: render at device pixel ratio 1, no shadows, products shown only in the current aisle and its two neighbours, and atlases capped at 2048 px.
3. The app has to be served on `0.0.0.0` so a phone on the same Wi-Fi can reach it, and the server prints the LAN URL and a QR code when it starts.

### M8. Ready for hosting later
- Every URL comes from `BASE_URL` and the OAuth redirect from `REDIRECT_URI`, with no hard-coded localhost anywhere.
- One `npm run build` that produces the server and static web files, plus a Dockerfile. Actually deploying is out of scope.

## Store facts to collect (you, on one store visit, with photos)
1. Which wall the entrance is on, and roughly how far it is from each side (pacing it out is fine).
2. How many aisles there are, which way they run, and which end aisle 1 is at.
3. How long an aisle is (count the 4-ft shelf sections) and how wide one is from centre to centre.
4. Where the perimeter departments are: produce, meat, seafood, deli, bakery, dairy, frozen, pharmacy, floral.
5. Photos of 3 or 4 products in known places (aisle, which side, near the front or the back). These are needed to settle the side and bay meanings in M0.
6. Prerequisite: a Kroger developer account and an app at developer.kroger.com with the Products and Cart APIs enabled.

## Acceptance criteria
1. `npm run seed` caches 3,000 or more products for the configured store using no more than 2,000 API calls, and running it again within 7 days makes no more than 50 calls.
2. 80% or more of cached products in aisles or departments have a resolved world position, and the rest appear in the "location unknown" bin.
3. Unit tests for `placement.ts` cover: aisle 1, the last aisle, both sides, bay 1 and the last bay, top and bottom shelves, a department item, and an aisle override. All pass.
4. The reference products from "Store facts" step 5 appear on the right aisle, the right side and the right end of the aisle (checked by hand, with screenshots saved in `docs/`).
5. Desktop (Chrome): 55 fps or better while walking any aisle, measured with a stats panel. Phone (any 2022-or-newer mid-range device): 30 fps or better.
6. You can't walk through shelves or walls (Playwright test: hold W facing a shelf for 3 s and the position stays outside its box).
7. Click or tap a product, add 2 to the cart, reload the page on the other device: the cart shows the same item with quantity 2.
8. The cart list is in the walking order from M5.2 (unit test with a fixed layout and fixed items).
9. "Push to Kroger" with 3 items: those 3 items appear in the Kroger cart at kroger.com (checked by hand), and the per-item result is shown.
10. No Kroger secret appears in the built `web/` bundle (`grep` over `dist/` for the client secret finds nothing).

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| The meaning of `side`, `bay` or `shelf` is unclear or varies between aisles | M0 checks it against the reference products. The layout file has per-aisle `bay1End` and `leftSide` overrides, and the 2D debug view shows mistakes before any 3D work. |
| Many products have no `aisleLocations` | A "location unknown" bin and a flag in the cart; M0 measures how many first. |
| Rate limits (about 10k calls a day) | Seed budget guard, a 7-day cache, and live search only when the cache has nothing. |
| Kroger image hotlinking or CORS errors | The server downloads and caches images and serves them itself. |
| The phone runs too slowly | Load products near you only, one atlas per aisle, InstancedMesh, DPR 1, plain blocks for far aisles, and the fps targets in the acceptance criteria. |
| OAuth won't redirect to a LAN address | Sign in on the desktop at localhost and share the token through the server. A hosted deploy later uses an HTTPS `REDIRECT_URI`. |
| Pushing the cart twice duplicates items | Show the time of the last push and ask before pushing again. |
| Kroger's API terms may limit caching | Check the developer terms in M0. The cache is personal, local and refreshed weekly. |

## Verification steps
1. `npm test` (Vitest): placement, route ordering and schema checks.
2. `npm run e2e` (Playwright, desktop and Pixel 7 viewport): the scene loads, walking, collision, adding to the cart, and the cart surviving a reload.
3. `npm run seed -- --dry-run` against recorded fixtures (no network) to test the budget guard and upserts.
4. By hand: the reference products in the 2D debug view, then in 3D; an fps check on the phone; pushing 3 items and checking kroger.com.
5. `grep -r "$KROGER_CLIENT_SECRET" web/dist` finds nothing.

## Out of scope (for now)
More than one store, a layout editor, pathfinding around obstacles beyond the zig-zag order, deploying online, sharing between users, and 3D product models (flat image cards only).
