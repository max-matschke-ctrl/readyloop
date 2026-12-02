// Testhilfe (FE-40): minimale Cache-Storage-Attrappe im Speicher für offline-speicher.test.ts und sw.test.ts.

function schluessel(req: RequestInfo | URL, basis: string): string {
  const url = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url;
  return new URL(url, basis).toString();
}

export class CacheAttrappe {
  eintraege = new Map<string, { body: string; headers: [string, string][]; status: number }>();
  constructor(private basis: string) {}
  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    const e = this.eintraege.get(schluessel(req, this.basis));
    return e ? new Response(e.body, { status: e.status, headers: e.headers }) : undefined;
  }
  async put(req: RequestInfo | URL, antwort: Response): Promise<void> {
    const body = await antwort.text();
    this.eintraege.set(schluessel(req, this.basis), { body, headers: [...antwort.headers.entries()], status: antwort.status });
  }
  async delete(req: RequestInfo | URL): Promise<boolean> {
    return this.eintraege.delete(schluessel(req, this.basis));
  }
  async keys(): Promise<Request[]> {
    return [...this.eintraege.keys()].map((u) => new Request(u));
  }
}

export class CacheStorageAttrappe {
  caches = new Map<string, CacheAttrappe>();
  constructor(private basis = 'http://localhost') {}
  async open(name: string): Promise<CacheAttrappe> {
    let c = this.caches.get(name);
    if (!c) {
      c = new CacheAttrappe(this.basis);
      this.caches.set(name, c);
    }
    return c;
  }
  async has(name: string): Promise<boolean> {
    return this.caches.has(name);
  }
  async delete(name: string): Promise<boolean> {
    return this.caches.delete(name);
  }
  async keys(): Promise<string[]> {
    return [...this.caches.keys()];
  }
  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    for (const c of this.caches.values()) {
      const r = await c.match(req);
      if (r) return r;
    }
    return undefined;
  }
}
