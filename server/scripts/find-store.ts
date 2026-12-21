// Usage: npm run find-store -- <zip>
import { findLocations } from '../src/kroger.ts';

const zip = process.argv[2];
if (!zip) {
  console.error('Usage: npm run find-store -- <zip code>');
  process.exit(1);
}

const locs = await findLocations(zip);
if (locs.length === 0) console.log('No stores found near', zip);
for (const l of locs) {
  const a = l.address;
  console.log(`${l.locationId}  ${l.chain.padEnd(10)} ${l.name}  —  ${a.addressLine1}, ${a.city} ${a.state} ${a.zipCode}`);
}
console.log('\nPut the right locationId into .env as LOCATION_ID, then run: npm run probe');
