// Minimal Kroger Public API client (client-credentials flow).
// Docs: https://developer.kroger.com/documentation/public/
const API = 'https://api.kroger.com/v1';

export class KrogerApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let cached: { token: string; expiresAt: number } | undefined;
export let callCount = 0;

function creds(): { id: string; secret: string } {
  const id = process.env.KROGER_CLIENT_ID;
  const secret = process.env.KROGER_CLIENT_SECRET;
  if (!id || !secret) {
    throw new Error('KROGER_CLIENT_ID / KROGER_CLIENT_SECRET missing — copy .env.example to .env and fill them in.');
  }
  return { id, secret };
}

async function appToken(): Promise<string> {
  if (cached && Date.now() < cached.expiresAt - 60_000) return cached.token;
  const { id, secret } = creds();
  const res = await fetch(`${API}/connect/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
    },
    body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'product.compact' }),
  });
  if (!res.ok) throw new KrogerApiError(res.status, `token request failed: ${res.status} ${await res.text()}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return cached.token;
}

async function get<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') qs.set(k, String(v));
  callCount++;
  const res = await fetch(`${API}${path}?${qs}`, {
    headers: { Authorization: `Bearer ${await appToken()}`, Accept: 'application/json' },
  });
  if (!res.ok) throw new KrogerApiError(res.status, `GET ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

// ---- Types (only the fields we use) ----
export interface AisleLocation {
  bayNumber?: string;
  description?: string;
  number?: string;
  numberOfFacings?: string;
  sequenceNumber?: string;
  side?: string;
  shelfNumber?: string;
  shelfPositionInBay?: string;
}

export interface Product {
  productId: string;
  upc: string;
  brand?: string;
  description: string;
  categories?: string[];
  aisleLocations?: AisleLocation[];
  images?: { perspective: string; featured?: boolean; sizes: { size: string; url: string }[] }[];
  items?: { itemId: string; size?: string; price?: { regular: number; promo: number } }[];
}

export interface Location {
  locationId: string;
  chain: string;
  name: string;
  address: { addressLine1: string; city: string; state: string; zipCode: string };
  departments?: { departmentId: string; name: string }[];
}

export async function findLocations(zip: string, limit = 10): Promise<Location[]> {
  const r = await get<{ data: Location[] }>('/locations', {
    'filter.zipCode.near': zip,
    'filter.limit': limit,
  });
  return r.data;
}

export async function searchProducts(
  term: string,
  locationId: string,
  opts: { limit?: number; start?: number } = {},
): Promise<Product[]> {
  const r = await get<{ data: Product[] }>('/products', {
    'filter.term': term,
    'filter.locationId': locationId,
    'filter.limit': opts.limit ?? 50,
    'filter.start': opts.start,
  });
  return r.data;
}
