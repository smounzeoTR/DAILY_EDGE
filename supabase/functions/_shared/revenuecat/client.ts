// RevenueCat REST API v2 (server only, secret key). The customer id is the app user id
// (the Supabase user id the app logs in with).
import type { RcPurchase, RcSubscription } from './state.ts';

type List<T> = { items: T[]; next_page?: string | null };

export class RevenueCatClient {
  private readonly base: string;
  private readonly project: string;
  private readonly key: string;
  private products: { at: number; ids: Map<string, string> } | null = null;

  constructor(options: { base?: string; project: string; key: string }) {
    this.base = (options.base || 'https://api.revenuecat.com/v2').replace(/\/+$/, '');
    this.project = options.project;
    this.key = options.key;
  }

  private async get<T>(path: string): Promise<T | null> {
    const res = await fetch(`${this.base}/projects/${encodeURIComponent(this.project)}${path}`, {
      headers: { Authorization: `Bearer ${this.key}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`revenuecat ${res.status} on ${path.split('?')[0]}`);
    return (await res.json()) as T;
  }

  private async all<T>(path: string): Promise<T[]> {
    const out: T[] = [];
    let next: string | null = path.includes('?') ? `${path}&limit=100` : `${path}?limit=100`;
    for (let page = 0; next && page < 10; page += 1) {
      const list: List<T> | null = await this.get<List<T>>(next);
      if (!list) break;
      out.push(...list.items);
      // next_page is a full path from /v2/projects/...: keep what follows the project id
      next = list.next_page ? (list.next_page.split(`/projects/${this.project}`)[1] ?? null) : null;
    }
    return out;
  }

  // RevenueCat product id -> store identifier, cached 10 minutes per instance
  async productIds(): Promise<Map<string, string>> {
    if (this.products && Date.now() - this.products.at < 600_000) return this.products.ids;
    const items = await this.all<{ id: string; store_identifier: string }>('/products');
    const ids = new Map(items.map((p) => [p.id, p.store_identifier]));
    this.products = { at: Date.now(), ids };
    return ids;
  }

  async customerState(appUserId: string): Promise<{
    exists: boolean;
    subscriptions: RcSubscription[];
    purchases: RcPurchase[];
  }> {
    const id = encodeURIComponent(appUserId);
    const customer = await this.get<{ id: string }>(`/customers/${id}`);
    if (!customer) return { exists: false, subscriptions: [], purchases: [] };
    const [subscriptions, purchases] = await Promise.all([
      this.all<RcSubscription>(`/customers/${id}/subscriptions`),
      this.all<RcPurchase>(`/customers/${id}/purchases`),
    ]);
    return { exists: true, subscriptions, purchases };
  }
}
