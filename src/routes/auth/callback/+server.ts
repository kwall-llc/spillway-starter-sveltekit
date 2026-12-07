/** GET /auth/callback: the code from the Spillway site becomes the member's session cookie (README.md, Members). */
import { error, redirect } from '@sveltejs/kit';
import { MEMBER_SESSION_MAX_AGE, MemberAuthError } from '@spillway-cms/client/members';
import { cookieOptions, members, SESSION_COOKIE, FLOW_COOKIE, secureCookies } from '../../../lib/server/members';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
  if (!members) error(404, 'Members are not set up on this site');
  let returnTo = '/';
  try {
    const done = await members.callback(url, cookies.get(FLOW_COOKIE));
    cookies.set(SESSION_COOKIE, done.sessionCookie, cookieOptions(MEMBER_SESSION_MAX_AGE));
    cookies.delete(FLOW_COOKIE, { path: '/', secure: secureCookies });
    returnTo = done.returnTo;
  } catch (err) {
    const message = err instanceof MemberAuthError ? err.message : 'Signing in did not work. Try again.';
    return new Response(`<!doctype html><title>Sign in</title><p>${message.replace(/[<&]/g, '')}</p><p><a href="/auth/login">Sign in again</a></p>`, { status: 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  redirect(303, returnTo);
};
