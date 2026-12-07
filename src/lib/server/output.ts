/**
 * How this front end is built (README.md, Static output). By default it is a SvelteKit server on the Node adapter: pages
 * render on request through the cache, the webhook purges it, members sign in here and previews work. With
 * `SPILLWAY_OUTPUT=static`, `npm run build` prerenders every page into build/ for any static host instead (vite.config.ts,
 * adapter-static): every page is read from Spillway at build time, and the server routes (the webhook, previews,
 * suggestions, sign-in) are not part of it.
 *
 * Read from process.env by vite.config.ts and the server code (src/lib/server is never sent to a browser).
 */
import { formsMode, frontEndUrl, normalizeBasePath, rewriteHtmlUrls, type PublicMenuItem } from '@spillway-cms/client';

const output = (process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase();
if (output && output !== 'server' && output !== 'static') {
  throw new Error(`SPILLWAY_OUTPUT is "${process.env.SPILLWAY_OUTPUT}": set it to static for plain files, or leave it out (server) for a Node server.`);
}

/** True for a static build (`SPILLWAY_OUTPUT=static`). */
export const STATIC = output === 'static';

/** The Spillway site (SPILLWAY_URL in .env). */
export const SPILLWAY_URL = (process.env.SPILLWAY_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** With static output, the path this front end is served under (`SPILLWAY_BASE_PATH=/site`); '' for the root. */
export const BASE_PATH = STATIC ? normalizeBasePath(process.env.SPILLWAY_BASE_PATH) : '';

/**
 * With static output, where the Form block posts (`SPILLWAY_FORMS`): to the Spillway site (the default), or `same-origin` for a
 * host that forwards `/api/forms/*` to the site itself, as Spillway's hosted front ends do (it sets this for every build).
 */
export const FORMS = STATIC ? formsMode(process.env.SPILLWAY_FORMS) : 'site';

/** A locked site: the host gives a static build a short-lived lock pass that reads only what a visitor of the open site sees. */
export const LOCK_HEADERS: Record<string, string> | undefined = STATIC && process.env.SPILLWAY_LOCK_PASS ? { 'x-spillway-lock-pass': process.env.SPILLWAY_LOCK_PASS } : undefined;

/**
 * A link on this front end: with static output, a page's path gets the base path and Spillway's own paths (the account area,
 * media, form posts) go to the Spillway site, which has no proxy here. With server output it is unchanged.
 */
export function href(path: string, origin: string = SPILLWAY_URL): string {
  return STATIC ? frontEndUrl(path, { basePath: BASE_PATH, origin, forms: FORMS }) : path;
}

/** `href` over the links in HTML Spillway wrote (a page's blocks); `origin` is the site's public origin (`page.site.origin`). */
export function htmlLinks(html: string, origin: string = SPILLWAY_URL): string {
  return STATIC ? rewriteHtmlUrls(html, { basePath: BASE_PATH, origin, forms: FORMS }) : html;
}

/** A menu with `href` on every link (static output). */
export function menuLinks(items: PublicMenuItem[]): PublicMenuItem[] {
  return STATIC ? items.map((i) => ({ ...i, href: href(i.href), ...(i.children ? { children: menuLinks(i.children) } : {}) })) : items;
}
