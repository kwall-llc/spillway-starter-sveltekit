/**
 * GET /api/preview: starts a preview and shows a page as it will be.
 *
 * - A release share link: /api/preview?path=/about&release=<release id>&token=<share token>. Spillway checks the token;
 *   the editor shares the link from the release in the admin.
 * - The latest drafts through this front end's token: /api/preview?path=/about&preview=1&secret=<SPILLWAY_PREVIEW_SECRET>.
 *   Needs SPILLWAY_TOKEN with content.view_drafts.
 *
 * It sets the preview cookie (a draft preview's is signed with SPILLWAY_PREVIEW_SECRET and lasts an hour, so a cookie
 * written by hand opens nothing) and opens the page on this site, never another one; /api/preview/exit removes it.
 */
import { PREVIEW_MAX_AGE, SpillwayError, checkPreviewRequest, previewCookieValue, safeRedirectUrl } from '@spillway-cms/client';
import { previewCookie } from '../../../lib/server/preview';
import { spillway } from '../../../lib/server/spillway';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, url }) => {
  const secret = spillway.options.previewSecret;
  const check = checkPreviewRequest(request, { secret });
  if (!check.ok) return Response.json({ error: check.error }, { status: check.status });
  try {
    await spillway.withPreview(check.state).render(check.path);
  } catch (err) {
    if (err instanceof SpillwayError && (err.status === 401 || err.status === 403)) return Response.json({ error: 'Preview credential refused' }, { status: 401 });
    if (!(err instanceof SpillwayError && err.status === 404)) throw err; // a missing page still opens the preview
  }
  const headers = new Headers({ location: safeRedirectUrl(check.path, url.origin).href, 'cache-control': 'no-store' });
  headers.append('set-cookie', previewCookie(previewCookieValue(check.state, { secret }), url.protocol === 'https:', secret ? PREVIEW_MAX_AGE : undefined));
  return new Response(null, { status: 307, headers });
};
