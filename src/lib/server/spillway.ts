/**
 * Everything this front end reads from Spillway, on the server only (src/lib/server is never sent to a browser): the
 * client (with SPILLWAY_TOKEN), the in-memory cache in ./cache.ts, and `resolveView`, which turns a request into what a
 * page shows: a Spillway page with its block area rendered by Spillway (the HTML render), the search page, or a 404, with
 * the shell around it (the site name, menus, language switcher, brand and preview bar). The Svelte pages only lay that out.
 */
import {
  SpillwayError,
  createClient,
  footerMenuItems,
  frameLayout,
  languageLinks,
  localizedPath,
  previewFromRequest,
  splitLocalePath,
  type PreviewState,
  type PublicRedirect,
  type PublicRender,
  type PublicSite,
} from '@spillway-cms/client';
import { SITE_URL as SITE_ADDRESS, SPILLWAY_PREVIEW_SECRET, SPILLWAY_SITE, SPILLWAY_TOKEN, SPILLWAY_URL } from '$app/env/private';
import { BASE_PATH, LOCK_HEADERS, STATIC, href, htmlLinks, menuLinks } from './output';
import type { HeadData, SearchHit, SearchView, Shell, View } from '../view';
// The brand as the last build wrote it (scripts/brand.mjs); a newer published brand is inlined until the next build.
import builtBrand from '../spillway-brand.json';
import { cached } from './cache';
import { memberClient, type MemberSession } from '@spillway-cms/client/members';
import { members } from './members';

export { SPILLWAY_URL };

/** This front end's own address with its base path (static output), for canonical links, the sitemap and robots.txt. */
export const SITE_URL = BASE_PATH && !SITE_ADDRESS.endsWith(BASE_PATH) ? `${SITE_ADDRESS}${BASE_PATH}` : SITE_ADDRESS;

/** Tag of the entries every webhook purges: the site settings, the brand, the menus, the redirects and the path list. */
export const SHELL_TAG = 'shell';

/**
 * The server-side client. The preview secret checks /api/preview and signs the draft preview cookie. A static build reads what
 * the public API shows a visitor, without the token, and sends a locked site's lock pass (SPILLWAY_LOCK_PASS) as a header.
 */
export const spillway = createClient({
  baseUrl: SPILLWAY_URL,
  token: STATIC ? undefined : SPILLWAY_TOKEN,
  site: STATIC ? undefined : SPILLWAY_SITE,
  previewSecret: STATIC ? undefined : SPILLWAY_PREVIEW_SECRET,
  headers: LOCK_HEADERS,
});

/** Search and suggestions read as a visitor: without the token, which would also find drafts. */
export const visitor = spillway.with({ token: undefined, site: undefined });

/** The preview this request is in, from the cookie /api/preview set; null for a visitor. */
export function readPreview(request: Request): PreviewState | null {
  return previewFromRequest(request, { secret: spillway.options.previewSecret });
}

// ---------- What a page shows (the types are in ../view.ts) ----------

/** A page with its block area rendered by Spillway (`client.renderHtml`). */
export type HtmlPage = PublicRender & { html: NonNullable<PublicRender['html']> };

/** Query parameters that open a preview rather than reach the page's blocks. */
const PREVIEW_PARAMS = new Set(['release', 'workstream', 'token', 'preview', 'secret']);

/** The site settings (name, locales, search), cached; null when Spillway does not answer. */
export function loadSite(preview: PreviewState | null = null): Promise<PublicSite | null> {
  const load = () => spillway.withPreview(preview).site();
  return (preview ? load() : cached('site', async () => ({ value: await load(), tags: [SHELL_TAG] }))).catch(() => null);
}

/**
 * The page at `path`, or null when Spillway has none. A preview skips the cache; so does a page whose blocks read the query.
 * A members-only page throws on (README.md, Members); `loadMemberPage` reads pages as a signed-in member.
 */
export async function loadPage(path: string, query: Record<string, string>, preview: PreviewState | null): Promise<HtmlPage | null> {
  const fetchPage = async (params: Record<string, string>) => {
    try {
      return await spillway.renderHtml(path, { previewState: preview, params });
    } catch (err) {
      if (err instanceof SpillwayError && err.status === 404) return null;
      throw err;
    }
  };
  if (preview) return fetchPage(query);
  const page = await cached(`render:${path}`, async () => {
    const value = await fetchPage({});
    // A 404 is not kept: the page may be published any moment.
    return { value, tags: value ? [...value.cacheTags, `path:${path}`] : [], keep: value !== null };
  });
  // Exposed filters, a pager or a calendar read the query string: render this request on its own (Spillway caches it briefly).
  return page?.queryDependent && Object.keys(query).length ? fetchPage(query) : page;
}

/** The page as a signed-in member sees it: with their own access token, never cached. */
export async function loadMemberPage(member: MemberSession, path: string, query: Record<string, string>): Promise<HtmlPage | null> {
  try {
    return await memberClient(spillway, member).renderHtml(path, { params: query });
  } catch (err) {
    if (err instanceof SpillwayError && err.status === 404) return null;
    throw err;
  }
}

async function loadShellParts(locale: string, preview: PreviewState | null) {
  const c = spillway.withPreview(preview);
  const read = <T>(key: string, load: () => Promise<T>): Promise<T | null> =>
    (preview ? load() : cached(key, async () => ({ value: await load(), tags: [SHELL_TAG] }))).catch(() => null);
  const [brand, main, footer, utility] = await Promise.all([
    read('brand', () => c.brand()),
    read(`menu:main:${locale}`, () => c.menu('main', { locale })),
    read(`menu:footer:${locale}`, () => c.menu('footer', { locale })),
    // The top bar's links, for the Top bar and main bar layout (a site without the menu gets null).
    read(`menu:utility:${locale}`, () => c.menu('utility', { locale })),
  ]);
  return { brand, main: main?.items ?? [], footer: footer?.items ?? [], utility: utility?.items ?? [] };
}

/** A URL on the Spillway site rewritten onto this front end (canonical links and alternates name Spillway's pages). */
export function onSite(href: string | undefined, origin: string): string | undefined {
  if (!href || !origin) return href;
  return href === origin || href.startsWith(`${origin}/`) ? SITE_URL + href.slice(origin.length) : href;
}

/** Spillway marks the matched words in a search snippet «like this»; the parts, for a <mark> around each match. */
export function snippetParts(snippet: string): SearchHit['snippet'] {
  const parts: SearchHit['snippet'] = [];
  for (const [i, text] of snippet.split(/[«»]/).entries()) if (text) parts.push({ text, hit: i % 2 === 1 });
  return parts;
}

const jsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * Spillway's HTML with the form posts and downloads pointed at Spillway itself: the Form block posts to
 * /api/forms/<key>/submit (a stepped form checks each step at /validate) and the Collection block links its downloads under
 * /api/collections/, which live on Spillway (the form endpoint accepts posts from other origins). Media URLs are already
 * absolute.
 */
export function pointApiAtSpillway(html: string, origin: string): string {
  // With static output every link in the blocks is placed for the static host (./output.ts: the base path on pages, the site's
  // origin on Spillway's own paths, the form posts where SPILLWAY_FORMS says).
  if (STATIC) return htmlLinks(html, origin || SPILLWAY_URL);
  return origin ? html.replace(/ (action|data-sw-validate)="\/api\/forms\//g, ` $1="${origin}/api/forms/`).replace(/ href="\/api\/collections\//g, ` href="${origin}/api/collections/`) : html;
}

/** What the request at `path` (with its query string) shows; `member` is the signed-in member (README.md, Members), or null. */
export async function resolveView(path: string, query: Record<string, string>, request: Request, member: MemberSession | null = null): Promise<View> {
  const preview = readPreview(request);
  const params = Object.fromEntries(Object.entries(query).filter(([k]) => !PREVIEW_PARAMS.has(k)));
  const site = await loadSite(preview);
  const local = site ? splitLocalePath(site, path) : { locale: 'en', path, prefixed: false };
  const isSearch = local.path === '/search';
  const blocked: { kind: 'members' | 'forbidden' | null } = { kind: null };
  const page = isSearch
    ? null
    : await (member && !preview ? loadMemberPage(member, path, params) : loadPage(path, params, preview)).catch((err) => {
        if (!(err instanceof SpillwayError) || (err.code !== 'members_only' && err.code !== 'invalid_token')) throw err;
        // invalid_token: the sign-in ended at Spillway (signed out, removed, deactivated); a visitor from here on.
        if (err.code === 'invalid_token') member = null;
        blocked.kind = err.status === 403 ? 'forbidden' : 'members';
        return null;
      });
  const locale = page?.locale ?? local.locale;
  const parts = await loadShellParts(locale, preview);
  const siteName = site?.name ?? page?.site.name ?? 'Spillway site';
  // The layouts, with the button links placed like menu links (the base path with static output).
  const frame = frameLayout(site ?? page?.site);
  const layout = { ...frame, cta: frame.cta && { ...frame.cta, href: href(frame.cta.href) }, band: frame.band && { ...frame.band, cta: { ...frame.band.cta, href: href(frame.band.cta.href) } } };
  const searchPath = site ? localizedPath(site, locale, '/search') : '/search';
  const shell: Shell = {
    siteName,
    footerNote: site?.footerNote?.split('\n').filter(Boolean) ?? [],
    lang: locale,
    main: menuLinks(page?.menus.main ?? parts.main),
    footer: menuLinks(footerMenuItems(page?.menus.footer ?? parts.footer, layout)),
    layout,
    topBar: layout.header === 'top-bar' ? menuLinks((page?.menus.utility ?? parts.utility).filter((i) => i.href)) : [],
    languages: [],
    brandCss: parts.brand && parts.brand.version !== builtBrand.version ? parts.brand.css : null,
    suggestions: site?.searchSuggestions ?? true,
    searchPath: href(searchPath),
    preview: Boolean(preview),
    members: Boolean(members),
    member: member ? { ...(member.name ? { name: member.name } : {}), ...(member.email ? { email: member.email } : {}) } : null,
    home: href('/'),
    // Static output: Sign in and Account go to the Spillway site's own account pages, when the site has accounts on.
    siteAccount: STATIC && site?.accounts ? { signIn: `${SPILLWAY_URL}/account/login`, account: `${SPILLWAY_URL}/account` } : null,
    static: STATIC ? { basePath: BASE_PATH, spillwayUrl: SPILLWAY_URL, siteSearch: `${SPILLWAY_URL}${searchPath}` } : null,
  };
  const withHrefs = (links: Shell['languages']) => (STATIC ? links.map((l) => ({ ...l, href: href(l.href) })) : links);

  // Static output: a redirect in Spillway is a page that sends the browser on (static files have no status codes of their own).
  if (STATIC && !isSearch) {
    const moved = await redirectFor(path);
    if (moved) return { kind: 'redirect', shell, head: { title: siteName, alternates: [], noindex: true, jsonLd: [], css: [], motion: null }, to: href(moved.to) };
  }

  if (page) {
    const origin = page.site.origin;
    shell.languages = withHrefs(site ? languageLinks(site, { locale: page.locale, path: page.path, alternates: page.seo.alternates }) : []);
    const head: HeadData = {
      title: page.seo.title,
      ...(page.seo.description ? { description: page.seo.description } : {}),
      ...(page.seo.canonical ? { canonical: onSite(page.seo.canonical, origin) } : {}),
      alternates: page.seo.alternates.map((a) => ({ hreflang: a.hreflang, href: onSite(a.href, origin) ?? a.href })),
      ...(page.seo.ogImage ? { ogImage: page.seo.ogImage } : {}),
      noindex: page.seo.noindex,
      jsonLd: page.seo.jsonLd.map(jsonLd),
      css: [page.html.css.theme, page.html.css.blocks, page.html.css.styles].filter(Boolean),
      motion: page.html.motion,
    };
    return { kind: 'page', shell, head, body: pointApiAtSpillway(page.html.body, origin), scripts: page.html.scripts };
  }

  const head: HeadData = { title: siteName, alternates: [], noindex: true, jsonLd: [], css: site?.themeCss ? [site.themeCss] : [], motion: null };
  if (isSearch) {
    const q = (query.q ?? '').trim().slice(0, 200);
    const pageNo = Math.max(1, Math.min(100, Number.parseInt(query.page ?? '1', 10) || 1));
    shell.languages = withHrefs(site ? languageLinks(site, { locale, alternates: [] }).map((l) => ({ ...l, href: `${localizedPath(site, l.locale, '/search')}${q ? `?q=${encodeURIComponent(q)}` : ''}`, translated: true })) : []);
    const search: SearchView = { q, page: pageNo, pages: 0, total: 0, results: [] };
    // Static output: the results are read in the browser (static/spillway-search.js), for the words in the address.
    if (q && !STATIC) {
      try {
        const found = await visitor.search(q, { locale, page: pageNo, limit: 10 });
        search.results = found.items.filter((r) => r.path).map((r) => ({ id: r.id, title: r.title, href: r.path!, snippet: snippetParts(r.snippet) }));
        search.total = found.total;
        search.pages = Math.ceil(found.total / (found.limit || 10));
      } catch (err) {
        search.error = err instanceof Error ? err.message : String(err);
      }
    }
    return { kind: 'search', shell, head: { ...head, title: q ? `Search: ${q} | ${siteName}` : `Search | ${siteName}` }, search };
  }
  shell.languages = withHrefs(site ? languageLinks(site, { locale, alternates: [] }) : []);
  if (blocked.kind) return { kind: 'members-only', shell, head: { ...head, title: `Members only | ${siteName}` }, forbidden: blocked.kind === 'forbidden', path };
  return { kind: 'not-found', shell, head: { ...head, title: `Page not found | ${siteName}` } };
}

// ---------- Redirects ----------

/** Redirect matching as Spillway does it: case-insensitive, without a trailing slash or a query. */
export function normalizePath(raw: string): string {
  let p = raw;
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep it as it is; a malformed escape never matches a stored path
  }
  const q = p.indexOf('?');
  if (q >= 0) p = p.slice(0, q);
  p = p.replace(/\/{2,}/g, '/').toLowerCase();
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p;
}

/** The redirect from `path` in a list of Spillway's. */
function matchRedirect(list: PublicRedirect[], path: string): PublicRedirect | undefined {
  const want = normalizePath(path);
  return list.find((r) => normalizePath(r.from) === want);
}

/** The redirect from `path` in Spillway's list (Marketing → Redirects), if there is one. */
export async function redirectFor(path: string): Promise<PublicRedirect | undefined> {
  // An older Spillway without the list, or Spillway is down: serve the page.
  const shared = await cached('redirects', async () => ({ value: await spillway.redirects(), tags: [SHELL_TAG, 'redirects'] })).catch(() => []);
  return matchRedirect(shared, path);
}

/**
 * The redirect from `path` for a signed-in member, who is also told of the redirects into and out of members-only sections:
 * read with their own access token and never cached. Asked only when there is no page at `path`, and no redirect in the shared list.
 */
export async function redirectForMember(member: MemberSession, path: string): Promise<PublicRedirect | undefined> {
  return matchRedirect(await memberClient(spillway, member).redirects().catch(() => []), path);
}
