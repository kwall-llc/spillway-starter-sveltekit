/** GET /auth/login?returnTo=/path: off to the Spillway site's sign-in, coming back to /auth/callback (README.md, Members). */
import { error } from '@sveltejs/kit';
import { MEMBER_FLOW_MAX_AGE } from '@spillway-cms/client/members';
import { cookieOptions, members, FLOW_COOKIE } from '../../../lib/server/members';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies, setHeaders }) => {
  if (!members) error(404, 'Members are not set up on this site');
  const { url: to, flowCookie } = await members.signIn({ returnTo: url.searchParams.get('returnTo') ?? '/' });
  cookies.set(FLOW_COOKIE, flowCookie, cookieOptions(MEMBER_FLOW_MAX_AGE));
  setHeaders({ 'cache-control': 'no-store' });
  // A Response rather than redirect(): SvelteKit's redirect() refuses another origin. The cookie still goes along.
  return new Response(null, { status: 302, headers: { location: to } });
};
