/** POST /auth/logout (a form on this site): the sign-in ends at Spillway too, which sends the browser back here. */

import { members, SESSION_COOKIE, secureCookies } from '../../../lib/server/members';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies, locals }) => {
  // SvelteKit refuses form posts from other origins before they get here (csrf.checkOrigin).
  const to = members ? await members.signOut(locals.member ?? null) : '/';
  cookies.delete(SESSION_COOKIE, { path: '/', secure: secureCookies });
  // A Response rather than redirect(): SvelteKit's redirect() refuses another origin (the provider's logout).
  return new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store' } });
};
