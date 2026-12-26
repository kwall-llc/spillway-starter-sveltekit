import type { PublicPath } from '@spillway-cms/client';
import { cached } from '../../lib/server/cache';
import { SHELL_TAG, SITE_URL, spillway } from '../../lib/server/spillway';
import { STATIC } from '../../lib/server/output';
import type { RequestHandler } from './$types';

// Static output writes it to build/ with the pages.
export const prerender = STATIC;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** /sitemap.xml from every published path in Spillway that search engines may list, on this front end's address. */
export const GET: RequestHandler = async () => {
  let paths: PublicPath[] = [];
  try {
    paths = await cached('paths', async () => ({ value: await spillway.paths(), tags: [SHELL_TAG] }));
  } catch {
    // Spillway is not reachable: an empty sitemap rather than an error
  }
  const urls = paths.filter((p) => !p.noindex).map((p) => `  <url><loc>${esc(`${SITE_URL}${p.path === '/' ? '' : p.path}`)}</loc><lastmod>${esc(p.updatedAt)}</lastmod></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
