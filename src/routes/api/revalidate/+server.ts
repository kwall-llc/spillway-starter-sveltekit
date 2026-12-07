/**
 * POST /api/revalidate: the target of the webhook rules in Spillway (Site settings → Notifications). Point one rule per
 * event at it (entity.published, entity.unpublished, entity.deleted, menu.updated, redirects.updated, site.updated,
 * brand.published) with the secret SPILLWAY_WEBHOOK_SECRET; create-spillway adds them when you give it a token.
 *
 * readWebhook checks the X-Spillway-Signature HMAC over the raw body (401 when it does not match); a test send is
 * acknowledged and changes nothing. affectedByWebhook finds what the event touched (the page's path and Spillway's cache
 * tags), and those pages leave the cache, with the site settings, brand, menus and redirects.
 */
import { WebhookError, affectedByWebhook, readWebhook, type WebhookPayload } from '@spillway-cms/client/webhook';
import { DEPLOY_HOOK_URL, SPILLWAY_WEBHOOK_SECRET } from '$app/env/private';
import { purge } from '../../../lib/server/cache';
import { SHELL_TAG } from '../../../lib/server/spillway';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  if (!SPILLWAY_WEBHOOK_SECRET) return Response.json({ error: 'SPILLWAY_WEBHOOK_SECRET is not set' }, { status: 503 });
  let payload: WebhookPayload;
  try {
    payload = await readWebhook(request, SPILLWAY_WEBHOOK_SECRET);
  } catch (err) {
    if (err instanceof WebhookError) return Response.json({ error: err.message }, { status: err.status });
    throw err;
  }
  const affected = affectedByWebhook(payload);
  if (affected.test) return Response.json({ ok: true, test: true });
  const dropped = purge([...affected.tags, SHELL_TAG], affected.paths);
  console.log(`[spillway] ${payload.event}: purged ${dropped} cached entries (paths ${affected.paths.join(', ') || '-'})`);
  if (payload.event === 'brand.published') await rebuildForBrand(payload);
  return Response.json({ ok: true, event: payload.event, paths: affected.paths, tags: affected.tags });
};

/**
 * Pages show a newly published brand at once (the view inlines it); a deploy hook makes the next build write it into
 * src/lib/spillway-brand.css as well. Optional: set DEPLOY_HOOK_URL to your host's deploy hook.
 */
async function rebuildForBrand(payload: WebhookPayload): Promise<void> {
  if (!DEPLOY_HOOK_URL) return;
  try {
    const res = await fetch(DEPLOY_HOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'spillway', event: payload.event, at: payload.at }) });
    if (!res.ok) console.warn(`[spillway] the deploy hook answered ${res.status}`);
  } catch (err) {
    console.warn(`[spillway] the deploy hook failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
