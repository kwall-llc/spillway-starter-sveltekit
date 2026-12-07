/**
 * Every request passes here. Spillway's redirects (Marketing → Redirects) are answered before any page, as on a
 * Spillway-rendered site: 301 or 302 to the target, with the query string kept; the list is cached and purged by the
 * redirects.updated webhook. Pages then get the language and motion level of what they show on <html>, and the 404
 * status when there is nothing at the address.
 *
 * Members (README.md, Members): the signed-in member, if any, goes to `event.locals.member` (their session refreshed when
 * due), and what is rendered for them is private.
 */
import type { Handle } from '@sveltejs/kit/hooks';
import { redirectFor } from './lib/server/spillway';
import { readMember } from './lib/server/members';
import { STATIC } from './lib/server/output';

const SKIP = ['/api/', '/_app/'];
const attr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export const handle: Handle = async ({ event, resolve }) => {
  const { pathname } = event.url;
  const method = event.request.method;
  event.locals.member = pathname.startsWith('/_app/') ? null : await readMember(event.cookies);
  // Static output writes each redirect as a page that sends the browser on (src/lib/server/spillway.ts, resolveView).
  if (!STATIC && (method === 'GET' || method === 'HEAD') && !SKIP.some((p) => pathname.startsWith(p))) {
    const hit = await redirectFor(pathname);
    const search = event.url.search;
    if (hit) return new Response(null, { status: hit.status, headers: { location: search && !hit.to.includes('?') ? `${hit.to}${search}` : hit.to, 'cache-control': 'no-store' } });
  }
  const response = await resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace('%spillway.lang%', attr(event.locals.lang ?? 'en')).replace('%spillway.motion%', event.locals.motion ? ` data-sw-motion="${attr(event.locals.motion)}"` : ''),
  });
  // Static output writes the not-found page as 404.html (scripts/static-build.mjs), which the static host answers with its 404.
  if (event.locals.notFound && !STATIC && response.status === 200) return new Response(response.body, { status: 404, statusText: 'Not Found', headers: response.headers });
  if (event.locals.membersOnly && response.status === 200) return new Response(response.body, { status: event.locals.membersOnly, headers: response.headers });
  return response;
};
