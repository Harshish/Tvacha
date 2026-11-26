import { createServer, type Server } from 'node:http';
import type { Library } from './export.ts';

// The app reads its recipe library over HTTP, straight from the database on every request: there is no copy to go
// stale. GET /library holds published recipes only; GET /library?drafts=1 adds complete drafts for development builds.

// `log` prints one line per answered request.
export function libraryServer(load: (drafts: boolean) => Promise<Library>, { log = false } = {}): Server {
  return createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    // The browser preview runs on another origin.
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' }).end();
      return;
    }
    if (request.method !== 'GET' || url.pathname !== '/library') {
      response.writeHead(404, { 'Content-Type': 'application/json' }).end('{"error":"Not found"}');
      return;
    }
    try {
      const library = await load(url.searchParams.get('drafts') === '1');
      response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(library));
      if (log) console.log(`${new Date().toLocaleTimeString()} ${request.url} → ${library.recipes.length} recipes (${request.headers.origin ?? 'no origin'})`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      response.writeHead(503, { 'Content-Type': 'application/json' }).end('{"error":"The knowledge base is unavailable"}');
    }
  });
}
