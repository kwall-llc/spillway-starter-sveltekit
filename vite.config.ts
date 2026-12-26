import nodeAdapter from '@sveltejs/adapter-node';
import staticAdapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { createClient, isStaticRoute, localizedPath, siteLocales } from '@spillway-cms/client';
import { defineConfig } from 'vite';
import { BASE_PATH, LOCK_HEADERS, SPILLWAY_URL, STATIC } from './src/lib/server/output.ts';

// Server output on the Node adapter (the default): every page is rendered on request from Spillway's content and cached in
// memory (src/lib/server/cache.ts) until a webhook says it changed. `npm start` runs the build with .env loaded.
//
// Static output (SPILLWAY_OUTPUT=static, README.md, Static output): `npm run build` prerenders every published path, every
// redirect (a page that sends the browser on), each language's search page, the sitemap, robots.txt and the not-found page into
// build/ with adapter-static, under SPILLWAY_BASE_PATH; then scripts/static-build.mjs (postbuild) names the not-found page
// 404.html and copies the media the pages use into build/media. No server runs afterwards, so the server routes (the webhook,
// previews, suggestions, sign-in) are not part of it: `strict: false` lets adapter-static leave them out.
export default defineConfig(async () => ({
  plugins: [
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
      },
      ...(STATIC
        ? { adapter: staticAdapter({ strict: false }), paths: { base: BASE_PATH as '' | `/${string}` }, prerender: { crawl: false, entries: await staticEntries() } }
        : { adapter: nodeAdapter() }),
    }),
  ],
}));

/** The route the not-found page is prerendered at; scripts/static-build.mjs names it 404.html. */
const NOT_FOUND_ROUTE = '/__spillway-not-found';

/**
 * Every path a static build writes, read from Spillway: the published paths, the redirects, each language's search page, the
 * sitemap, robots.txt and the not-found page. A build that cannot read them stops with the reason, rather than writing a
 * site without pages; it names the settings only a server uses.
 */
async function staticEntries(): Promise<`/${string}`[]> {
  try {
    process.loadEnvFile('.env');
  } catch {
    // no .env: the environment provides the values
  }
  if (process.env.SPILLWAY_SITE) {
    throw new Error("Static output: SPILLWAY_SITE needs SPILLWAY_TOKEN, which a static build does not use. Set SPILLWAY_URL to the site's own address instead.");
  }
  if (process.env.SPILLWAY_TOKEN) console.warn('[spillway] static output: SPILLWAY_TOKEN is not used. The build reads what Spillway shows a visitor; previews need server output.');
  if (process.env.SPILLWAY_MEMBERS_CLIENT_ID) console.warn('[spillway] static output: SPILLWAY_MEMBERS_CLIENT_ID is not used. Members sign in on the Spillway site; signing in here needs server output.');
  // A locked site's host gives the build a short-lived lock pass in SPILLWAY_LOCK_PASS; every read sends it.
  const client = createClient({ baseUrl: SPILLWAY_URL, headers: LOCK_HEADERS, requestInit: { signal: AbortSignal.timeout(15_000) } });
  let paths: string[];
  let searches: string[];
  try {
    const res = await fetch(`${SPILLWAY_URL}/api/public/site`, { headers: { accept: 'application/json', ...LOCK_HEADERS }, signal: AbortSignal.timeout(15_000) });
    if (res.status === 401) throw new Error(`it answered 401: the site is locked (Site settings → Site lock)${LOCK_HEADERS ? ' and the lock pass was refused' : '; a static build of a locked site needs a lock pass in SPILLWAY_LOCK_PASS'}`);
    if (!res.ok) throw new Error(`it answered ${res.status}`);
    const site = await client.site();
    paths = (await client.paths({ hidden: true })).map((p) => p.path);
    searches = siteLocales(site).map((locale) => localizedPath(site, locale, '/search'));
  } catch (err) {
    throw new Error(`Static output: the build reads every page from Spillway, and ${SPILLWAY_URL} could not be read (${err instanceof Error ? err.message : String(err)}). Check SPILLWAY_URL.`);
  }
  const redirects = await client.redirects().catch(() => []);
  const all = new Set([...paths, ...redirects.map((r) => r.from), ...searches]);
  // Only plain page paths: never `..`, a backslash or a control character, nor the framework's or Spillway's own folders.
  return [...[...all].filter((p): p is `/${string}` => isStaticRoute(p)), '/sitemap.xml', '/robots.txt', NOT_FOUND_ROUTE];
}
