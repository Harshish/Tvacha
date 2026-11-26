import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

// A polite HTTP client for harvesting: one request at a time per host with a pause between them, retries on rate limits
// and server errors, robots.txt respected outside documented APIs, and every response cached on disk so a re-run does
// not hit the sources again. The User-Agent names the tool only; set HARVEST_CONTACT to add a contact address.

const agent = `TvachaKnowledgeHarvester/1.0 (research tool${process.env.HARVEST_CONTACT ? `; ${process.env.HARVEST_CONTACT}` : ''})`;
// Documented public APIs: they set their own limits and their robots.txt governs crawlers, not API clients.
const apis = new Set(['query.wikidata.org', 'www.wikidata.org', 'en.wikipedia.org', 'commons.wikimedia.org', 'eutils.ncbi.nlm.nih.gov',
  'api.tech.ec.europa.eu']);
const pause: Record<string, number> = { 'eutils.ncbi.nlm.nih.gov': 400, 'query.wikidata.org': 1000, 'commons.wikimedia.org': 2500 };

export class Http {
  private readonly last = new Map<string, number>();
  private readonly robots = new Map<string, string[]>();
  private readonly cache: URL;
  private readonly options: { offline?: boolean; log?: (line: string) => void };

  constructor(cache: URL, options: { offline?: boolean; log?: (line: string) => void } = {}) {
    this.cache = cache;
    this.options = options;
    mkdirSync(cache, { recursive: true });
  }

  async text(url: string, init: { accept?: string; body?: string } = {}): Promise<string> {
    return new TextDecoder().decode(await this.bytes(url, init));
  }

  /** Parsed JSON. A reply that does not parse (a timeout cut short, an error page) is dropped from the cache. */
  async json<T = unknown>(url: string, init: { accept?: string; body?: string } = {}): Promise<T> {
    const text = await this.text(url, { accept: 'application/json', ...init });
    try {
      return JSON.parse(text) as T;
    } catch {
      rmSync(this.file(url, init.body), { force: true });
      throw new Error(`Not JSON (cut short or an error page) from ${url}: ${text.slice(-200)}`);
    }
  }

  private file(url: string, body = '') {
    return new URL(createHash('sha256').update(`${url}\n${body}`).digest('hex'), this.cache);
  }

  async bytes(url: string, { accept, body }: { accept?: string; body?: string } = {}): Promise<Uint8Array> {
    const file = this.file(url, body);
    if (existsSync(file)) return new Uint8Array(readFileSync(file));
    if (this.options.offline) throw new Error(`Not cached and offline: ${url}`);
    const { host, pathname } = new URL(url);
    if (!apis.has(host) && !(await this.allowed(host, pathname))) throw new Error(`robots.txt disallows ${url}`);
    for (let attempt = 1; ; attempt++) {
      await this.wait(host);
      const response = await fetch(url, {
        method: body ? 'POST' : 'GET', body,
        headers: { 'user-agent': agent, ...(accept && { accept }), ...(body && { 'content-type': 'application/x-www-form-urlencoded' }) },
      });
      if (response.ok) {
        const data = new Uint8Array(await response.arrayBuffer());
        writeFileSync(file, data);
        this.options.log?.(`fetched ${url}`);
        return data;
      }
      // Rate limited or a server hiccup: wait as asked (Retry-After), or back off exponentially, and try again.
      if ((response.status === 429 || response.status >= 500) && attempt < 7) {
        const asked = Number(response.headers.get('retry-after'));
        const wait = Number.isFinite(asked) && asked > 0 ? asked * 1000 : 2000 * 2 ** attempt;
        this.options.log?.(`${response.status} from ${host}; retrying in ${Math.round(wait / 1000)} s`);
        await new Promise((resolve) => setTimeout(resolve, wait));
        continue;
      }
      throw new Error(`${response.status} ${response.statusText} for ${url}`);
    }
  }

  private async wait(host: string) {
    const gap = pause[host] ?? 1500;
    const ready = (this.last.get(host) ?? 0) + gap;
    if (Date.now() < ready) await new Promise((resolve) => setTimeout(resolve, ready - Date.now()));
    this.last.set(host, Date.now());
  }

  // Disallow rules for all agents ("*"); a missing robots.txt allows everything.
  private async allowed(host: string, path: string): Promise<boolean> {
    if (!this.robots.has(host)) {
      const response = await fetch(`https://${host}/robots.txt`, { headers: { 'user-agent': agent } }).catch(() => undefined);
      const text = response?.ok ? await response.text() : '';
      const rules: string[] = [];
      let applies = false;
      for (const raw of text.split('\n')) {
        const [key, ...rest] = raw.split('#')[0].split(':');
        const value = rest.join(':').trim();
        if (/^user-agent$/i.test(key.trim())) applies = value === '*';
        else if (applies && /^disallow$/i.test(key.trim()) && value) rules.push(value);
      }
      this.robots.set(host, rules);
    }
    return !this.robots.get(host)!.some((rule) => path.startsWith(rule.replace(/\*.*$/, '')));
  }
}
