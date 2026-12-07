import { SITE_URL } from '../../lib/server/spillway';
import { STATIC } from '../../lib/server/output';
import type { RequestHandler } from './$types';

// Static output writes it to build/ with the pages.
export const prerender = STATIC;

/** /robots.txt: everything may be crawled except the API routes; the sitemap is on this front end's address. */
export const GET: RequestHandler = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
