// M0 spike: learn how this store reports aisle/side/bay/shelf.
// Usage: npm run probe            (writes data/probe-report.json and prints a summary)
import { writeFileSync } from 'node:fs';
import { searchProducts, callCount, type Product } from '../src/kroger.ts';

const locationId = process.env.LOCATION_ID;
if (!locationId) {
  console.error('LOCATION_ID missing in .env — run: npm run find-store -- <zip>');
  process.exit(1);
}

const TERMS = [
  'cereal', 'milk', 'eggs', 'bananas', 'apples', 'lettuce', 'ground beef', 'chicken breast', 'salmon',
  'bread', 'bagels', 'frozen pizza', 'ice cream', 'shampoo', 'toothpaste', 'paper towels', 'dog food',
  'pasta', 'pasta sauce', 'peanut butter', 'coffee', 'soda', 'beer', 'chips', 'cookies', 'canned soup',
  'rice', 'flour', 'cheese', 'yogurt', 'deli turkey', 'flowers', 'vitamins', 'batteries',
];

const products: Product[] = [];
for (const term of TERMS) {
  const res = await searchProducts(term, locationId, { limit: 20 });
  products.push(...res);
  process.stdout.write('.');
}
console.log();

const withLoc = products.filter((p) => p.aisleLocations?.length);
const count = <T>(xs: T[]) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(String(x), (m.get(String(x)) ?? 0) + 1);
  return Object.fromEntries([...m].sort((a, b) => b[1] - a[1]));
};
const locs = withLoc.flatMap((p) => p.aisleLocations!);
const nums = (k: 'bayNumber' | 'shelfNumber' | 'shelfPositionInBay') =>
  locs.map((l) => Number(l[k])).filter((n) => Number.isFinite(n));
const range = (xs: number[]) => (xs.length ? [Math.min(...xs), Math.max(...xs)] : null);

const report = {
  locationId,
  apiCalls: callCount,
  products: products.length,
  withAisleLocation: withLoc.length,
  pctWithLocation: Math.round((100 * withLoc.length) / Math.max(1, products.length)),
  multipleLocations: withLoc.filter((p) => p.aisleLocations!.length > 1).length,
  aisleNumberToDescription: count(locs.map((l) => `${l.number} | ${l.description}`)),
  sides: count(locs.map((l) => l.side)),
  bayRange: range(nums('bayNumber')),
  shelfRange: range(nums('shelfNumber')),
  posInBayRange: range(nums('shelfPositionInBay')),
  samples: withLoc.slice(0, 200).map((p) => ({
    desc: p.description,
    brand: p.brand,
    categories: p.categories,
    loc: p.aisleLocations,
  })),
  noLocation: products.filter((p) => !p.aisleLocations?.length).map((p) => p.description),
};

writeFileSync('data/probe-report.json', JSON.stringify(report, null, 2));
const { samples, noLocation, ...summary } = report;
console.log(JSON.stringify(summary, null, 2));
console.log('\nFull report: data/probe-report.json');
