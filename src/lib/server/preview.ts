import { PREVIEW_COOKIE } from '@spillway-cms/client';

/** The Set-Cookie value for the preview cookie: this site only, never readable by scripts. */
export function previewCookie(value: string, secure: boolean, maxAge?: number): string {
  return [`${PREVIEW_COOKIE}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', ...(secure ? ['Secure'] : []), ...(maxAge !== undefined ? [`Max-Age=${maxAge}`] : [])].join('; ');
}
