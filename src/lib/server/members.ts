/**
 * Members (README.md, Members): sign-in through the Spillway site's OpenID Connect provider, with this front end registered
 * under Site settings → Accounts → Front ends. On while SPILLWAY_MEMBERS_CLIENT_ID and MEMBER_SESSION_SECRET are set.
 *
 * The session is one cookie, sealed with MEMBER_SESSION_SECRET and HttpOnly. src/hooks.server.ts reads it into
 * `event.locals.member`, refreshing it when its access token is about to expire; `resolveView` then reads Spillway with the
 * member's own access token, never through the shared cache, so members-only pages render for them.
 */
import type { Cookies } from '@sveltejs/kit';
import { MEMBER_SESSION_MAX_AGE, createMemberAuth, memberCookieNames, memberCookieOptions, type MemberAuth, type MemberSession } from '@spillway-cms/client/members';
import { STATIC } from './output';
import { MEMBER_SESSION_SECRET, SITE_URL, SPILLWAY_MEMBERS_CLIENT_ID, SPILLWAY_MEMBERS_CLIENT_SECRET, SPILLWAY_URL } from '$app/env/private';

// Static output signs no one in here: members sign in on the Spillway site (README.md, Static output).
export const members: MemberAuth | null =
  !STATIC && SPILLWAY_MEMBERS_CLIENT_ID && MEMBER_SESSION_SECRET
    ? createMemberAuth({
        issuer: SPILLWAY_URL,
        clientId: SPILLWAY_MEMBERS_CLIENT_ID,
        clientSecret: SPILLWAY_MEMBERS_CLIENT_SECRET,
        redirectUri: `${SITE_URL}/auth/callback`,
        postLogoutRedirectUri: `${SITE_URL}/`,
        secret: MEMBER_SESSION_SECRET,
      })
    : null;

export const secureCookies = SITE_URL.startsWith('https://');
/** The cookies' names: `__Host-` prefixed over https, so no other site, not even a sibling subdomain, can plant one. */
export const { session: SESSION_COOKIE, flow: FLOW_COOKIE } = memberCookieNames(secureCookies);
export const cookieOptions = (maxAge: number) => memberCookieOptions(maxAge, secureCookies);

/** The member signed in on this request (refreshed, and the cookie set again, when due), or null. */
export async function readMember(cookies: Cookies): Promise<MemberSession | null> {
  const raw = cookies.get(SESSION_COOKIE);
  if (!members || !raw) return null;
  const current = await members.session(raw).catch(() => undefined);
  if (current === undefined) return null; // Spillway did not answer: a visitor for now, the cookie stays
  if (!current) {
    cookies.delete(SESSION_COOKIE, { path: '/', secure: secureCookies });
    return null;
  }
  if (current.refreshed) cookies.set(SESSION_COOKIE, current.sessionCookie, cookieOptions(MEMBER_SESSION_MAX_AGE));
  return current.session;
}
