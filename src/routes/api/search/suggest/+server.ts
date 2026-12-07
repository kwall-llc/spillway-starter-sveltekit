/**
 * GET /api/search/suggest?q=&locale=: up to six published pages for what a visitor has typed, for the suggestions under
 * search fields (static/spillway-suggest.js). Read as a visitor, so drafts never show.
 */
import { visitor } from '../../../../lib/server/spillway';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const q = (url.searchParams.get('q') ?? '').slice(0, 100);
  const locale = url.searchParams.get('locale');
  try {
    return Response.json(await visitor.suggest(q, locale ? { locale } : {}), { headers: { 'cache-control': 'public, max-age=60' } });
  } catch {
    return Response.json({ q, items: [] });
  }
};
