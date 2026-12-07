/**
 * The environment variables this front end reads, on the server only (`$app/env/private`). `.env` holds them in
 * development (create-spillway wrote it; .env.example explains each), and they are read when the server starts, never
 * written into the build: `npm start` loads .env, a host sets them itself.
 */
import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;
const address = (fallback: string) => (value: string | undefined) => (value || fallback).replace(/\/+$/, '');

export const variables = defineEnvVars({
  SPILLWAY_URL: { description: 'The Spillway site this front end reads, its public address.', schema: address('http://localhost:3000') },
  SPILLWAY_TOKEN: { description: 'An API token with content.view_drafts, for draft previews; optional.', schema: optional },
  SPILLWAY_SITE: { description: "The site's key on a multisite instance; optional.", schema: optional },
  SPILLWAY_WEBHOOK_SECRET: { description: 'The secret of the webhook rules that post to /api/revalidate.', schema: optional },
  SPILLWAY_PREVIEW_SECRET: { description: 'Guards /api/preview?preview=1 and signs its cookie.', schema: optional },
  DEPLOY_HOOK_URL: { description: 'A deploy hook the revalidation route calls on brand.published; optional.', schema: optional },
  SPILLWAY_MEMBERS_CLIENT_ID: { description: 'The front end registered under Site settings → Accounts → Front ends; turns members on.', schema: optional },
  SPILLWAY_MEMBERS_CLIENT_SECRET: { description: "That front end's secret, when it is confidential; optional.", schema: optional },
  MEMBER_SESSION_SECRET: { description: 'Seals the member session cookie: a random string of at least 32 characters.', schema: optional },
  SITE_URL: { description: "This front end's own address.", schema: address('http://localhost:5173') },
  SPILLWAY_CACHE_SECONDS: { description: 'Seconds a page stays in the in-memory cache; 0 turns it off.', schema: optional },
});
