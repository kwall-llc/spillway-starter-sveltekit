import { safeRedirectUrl } from '@spillway-cms/client';
import { previewCookie } from '../../../../lib/server/preview';
import type { RequestHandler } from './$types';

/** GET /api/preview/exit: ends the preview and goes back to the live home page. */
export const GET: RequestHandler = ({ url }) => {
  const headers = new Headers({ location: safeRedirectUrl('/', url.origin).href, 'cache-control': 'no-store' });
  headers.append('set-cookie', previewCookie('', url.protocol === 'https:', 0));
  return new Response(null, { status: 307, headers });
};
