/**
 * Every path: a Spillway page with its block area as Spillway renders it, the search page (/search, /es/search), or a
 * 404. src/lib/server/spillway.ts works out which and reads everything from Spillway; +page.svelte lays it out.
 */
import { resolveView } from '../../lib/server/spillway';
import { BASE_PATH, STATIC } from '../../lib/server/output';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, request, locals, setHeaders }) => {
  // locals.member: the signed-in member (src/hooks.server.ts), whose pages are read with their own token.
  // A prerendered page (static output) is the same for every query string: it has none to read.
  // The page's path on Spillway: without the base path a static build is served under (SPILLWAY_BASE_PATH).
  const path = BASE_PATH && url.pathname.startsWith(BASE_PATH) ? url.pathname.slice(BASE_PATH.length) || '/' : url.pathname;
  const view = await resolveView(path, STATIC ? {} : Object.fromEntries(url.searchParams), request, locals.member ?? null);
  locals.lang = view.shell.lang;
  locals.motion = view.head.motion;
  locals.notFound = view.kind === 'not-found';
  if (view.kind === 'members-only') locals.membersOnly = view.forbidden ? 403 : 401;
  // A preview, and anything rendered for a signed-in member, is private.
  if (view.shell.preview || view.shell.member) setHeaders({ 'cache-control': 'private, no-store' });
  return { view };
};
