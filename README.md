# spillway-starter-sveltekit

A SvelteKit front end on a [Spillway CMS](https://spillwaycms.com) site, made with `create-spillway`. Editors keep working in Spillway's admin; this site places the block area Spillway renders as HTML inside Svelte pages of its own, keeps pages in memory and drops them the moment a webhook says they changed.

## Set up

1. Install and start it. `npm ci` installs the exact versions `package-lock.json` pins, the ones this starter was tested with; `npm install` when you add or update a package. The lockfile is npm's: pnpm, yarn or bun would resolve fresh versions without the pinning.

   ```bash
   npm ci
   npm run dev        # http://localhost:5173
   ```

2. Check `.env` (written for you; `.env.example` explains every value). `SPILLWAY_URL` is your Spillway site's address. The webhook and preview secrets were generated for you; keep the file out of version control.
3. In Spillway, under **Site settings → Notifications**, add a rule with the channel **Webhook** for each of the events published, unpublished, deleted, menu changed, redirects changed, site settings changed and brand published (`entity.published`, `entity.unpublished`, `entity.deleted`, `menu.updated`, `redirects.updated`, `site.updated`, `brand.published`), all pointing at `https://<this front end>/api/revalidate` with the secret `SPILLWAY_WEBHOOK_SECRET`. **Test send** on a rule should show as delivered in the **Outbox** below the rules. If you gave `create-spillway` the address this front end will have (`--deploy-url`) and a token with `site.settings`, it added these rules for you; check them there.
4. For draft previews, create an API token under the account menu → **API tokens** with `content.view_drafts` and set it as `SPILLWAY_TOKEN`. Release share links work without it. Previews need `SPILLWAY_PREVIEW_SECRET`.

## What is in it

| File | What it does |
| --- | --- |
| `vite.config.ts` | SvelteKit on the Node adapter; with static output, `adapter-static` and the paths to write |
| `src/lib/server/output.ts` | Server or static output (`SPILLWAY_OUTPUT`), the base path, where forms post (`SPILLWAY_FORMS`), the lock pass, and `href()` for links with static output |
| `scripts/static-build.mjs` | Static output only (`postbuild`): `404.html`, and the media the pages use copied into `build/media` with `@spillway-cms/client/static-media` |
| `src/env.ts` | The environment variables, read on the server from `$app/env/private` |
| `src/lib/server/spillway.ts` | The server-side client and `resolveView`: what a request shows (a Spillway page, the search page or a 404) with its head and the shell around it. Canonical links on `SITE_URL`; redirects; the signed preview cookie |
| `src/lib/server/cache.ts` | The in-memory cache, tagged with Spillway's cache tags and the path; `SPILLWAY_CACHE_SECONDS` bounds it |
| `src/routes/[...path]/` | Every path: `+page.server.ts` loads the view, `+page.svelte` writes the head (title, description, canonical, hreflang, Open Graph, JSON-LD, Spillway's CSS) and the page, the search page or the 404 |
| `src/lib/components/` | `SiteShell.svelte` (the site name, the `main` and `footer` menus, the language switcher, the preview bar, and the header and footer layout from Brand → Header and footer), `SpillwayMenu.svelte`, `SearchPage.svelte` |
| `src/hooks.server.ts` | Spillway's redirects (301 and 302) before any page; the page's language on `<html>`; the 404 status |
| `src/routes/api/revalidate/+server.ts` | The webhook target: verifies `X-Spillway-Signature` and purges the paths and tags the event touched (`affectedByWebhook`) |
| `src/routes/api/preview/+server.ts`, `exit/+server.ts` | Starts a preview from a release share link or `?preview=1&secret=`, and ends it |
| `src/routes/api/search/suggest/+server.ts`, `static/spillway-suggest.js` | Search suggestions while visitors type |
| `static/spillway-menus.js` | The main menu's sub-menus close on Escape and a click outside, one open at a time (they open without it) |
| `static/spillway-search.js` | Static output only: the search results read in the browser |
| `src/routes/sitemap.xml/`, `robots.txt/` | `/sitemap.xml` from the published paths, without pages hidden from search engines, `/robots.txt` |
| `scripts/brand.mjs` | Writes the brand stylesheet (`src/lib/spillway-brand.css`) with `@spillway-cms/brand`; runs before every build |

## How the page is put together

Spillway renders the block area: `client.renderHtml(path)` (`GET /api/public/render/<path>?format=html`) answers the page's blocks and regions as HTML, the CSS they need (the theme variables, the block styles and the page's block-style rules) and the few scripts some blocks run (the motion and media players), with the SEO data, the menus and the cache tags. This starter puts that HTML in the page as it is and owns everything around it: the routing, the head, the header and footer, the search page and the cache. The blocks look and behave as on Spillway, Form blocks post to Spillway itself (the form endpoint accepts posts from other origins) and media load from it. Write your own components around the block area; to change a block, change it in Spillway.

Pages are sent without SvelteKit's client scripts (`export const csr = false` in `src/routes/+layout.server.ts`): Spillway's HTML brings the scripts its blocks need and every link loads the next page as a whole. When you add components that need to run in the browser, turn `csr` on for those routes only, and keep `data-sveltekit-reload` on the block area's links (or `csr` off around it): scripts inside Spillway's HTML run only when the page loads as a whole.

## Search

`/search` (and `/es/search` and so on, on a site with several languages) is the search page: the published pages that match, ten a page, read from Spillway's search without `SPILLWAY_TOKEN`, so drafts never show. Spillway's Search block sends visitors there. While visitors type, `static/spillway-suggest.js` suggests pages from this site's `/api/search/suggest`, unless suggestions are off under **Site settings → Search**.

## Languages

On a site with more than one language (**Site settings → Languages**), every language but the default lives under its prefix (`/es/about`), as on Spillway, and the header has a language switcher: each language links to the translation of the page, or to that language's home page when the page has none. The `<html lang>`, the menus and the search page follow the page's language. The links come from `languageLinks` in `@spillway-cms/client` (`src/lib/server/spillway.ts`).

## Members

Members of the Spillway site sign in on this front end through the site's own OpenID Connect provider, and see the pages only members (or members of their groups) may see. Sign-up, password resets and two-step sign-in stay on Spillway's account pages, which send the member back here.

1. In Spillway, turn on accounts (Site settings → Accounts) and, under **Front ends**, add this front end: a public front end, with `<SITE_URL>/auth/callback` as its redirect URI and `<SITE_URL>/` as its post-logout redirect URI (`http://localhost:5173/auth/callback` and `http://localhost:5173/` while you develop). A confidential front end also gets a secret, shown once.
2. Set `SPILLWAY_MEMBERS_CLIENT_ID` (and `SPILLWAY_MEMBERS_CLIENT_SECRET` for a confidential front end) in the env file. `MEMBER_SESSION_SECRET` seals the session cookie; create-spillway wrote a random one. `SPILLWAY_URL` must be the site's own address, the provider's issuer.
3. Restart. The header has **Sign in**; a members-only page asks visitors to sign in, and shows a member what Spillway shows them.

A redirect from or to a members-only page is in Spillway's list only for those who may see it. A signed-in member who follows such an old link is sent on: when there is no page at the address, their list is read with their own access token, and never cached. A visitor gets the not-found page, unless `SPILLWAY_TOKEN` has the permission `content.view_members`; then they are sent on, and the page asks them to sign in.

The session is one `HttpOnly` cookie, sealed with `MEMBER_SESSION_SECRET`, holding the member's tokens; the browser cannot read it, and over https it is named `__Host-spillway_member`, so no other site, not even a sibling subdomain, can plant one. `src/hooks.server.ts` reads the session into `event.locals.member` (refreshing it when its access token is about to expire), and `resolveView` reads a member's pages with their own access token, never through the cache. The routes are `src/routes/auth/login`, `callback` and `logout`; `src/lib/server/members.ts` holds the rest. Sign out ends the sign-in at Spillway too. Set `ORIGIN` to the front end's address where it runs (`ORIGIN=https://www.example.org`): without it the Node adapter assumes https, and SvelteKit refuses the Sign out form, a POST, from any other origin. The flow is `@spillway-cms/client/members`: the authorization code flow with PKCE, `state` and `nonce`, and the ID token checked against the site's keys, with no other dependency.

## Previews

- **A release share link**: `/api/preview?path=/about&release=<release id>&token=<share token>`. Spillway checks the token.
- **The latest drafts**: `/api/preview?path=/about&preview=1&secret=<SPILLWAY_PREVIEW_SECRET>`, read through `SPILLWAY_TOKEN`.

Both set the preview cookie (a draft preview's is signed with `SPILLWAY_PREVIEW_SECRET` and lasts an hour, so a cookie written by hand opens nothing; Spillway checks a share link on every request), and show the preview bar; **Exit preview** (`/api/preview/exit`) ends it. Preview pages are never cached.

## The brand

`src/lib/spillway-brand.css` holds the brand as Spillway publishes it (colors, fonts, type scale, spacing as `--sw-*` variables), and every page carries it inline ahead of Spillway's CSS. `npm run brand` refreshes it, and every build does. When someone publishes a brand change, the `brand.published` webhook purges the cache and pages use the new brand until the next build writes it; set `DEPLOY_HOOK_URL` to have that webhook start the build.

With Tailwind v4, add `@tailwindcss/vite` to `vite.config.ts`, write `brandStylesheet(brand, { tailwind: 'v4' })` in `scripts/brand.mjs` and import `spillway-brand.css` after `@import "tailwindcss";` in a stylesheet of your own: `bg-primary`, `text-primary-700`, `font-heading` and `rounded-brand` then follow the brand.

## Deploy

```bash
npm run build
npm start          # node build with .env loaded; PORT and HOST set the address
```

Run it on any host with Node 22 (a container, Fly.io, Render, a VM) with the variables from `.env.example` and `SITE_URL` the public address, then point the webhook rules at it. The cache lives in the server process: with several instances or a CDN in front, purge those in `src/routes/api/revalidate/+server.ts` too (`affected.tags` are the tags Spillway sends as `Cache-Tag`). For a serverless host, swap `@sveltejs/adapter-node` for that host's adapter.

Or build it as plain files with static output (below).

## Static output

With `SPILLWAY_OUTPUT=static`, `npm run build` writes plain files to `build/` (`@sveltejs/adapter-static`, every route prerendered) for a host that only serves files, such as a host that builds the front end and publishes what the build writes:

```bash
SPILLWAY_OUTPUT=static SPILLWAY_BASE_PATH=/site npm run build   # SPILLWAY_BASE_PATH is optional
npx serve build                                                  # look at it locally
```

Every page is read from Spillway while it builds, as a visitor sees it: one file for each published path (`about.html`, `es/about.html`), for each redirect in Spillway (a page that sends the browser on), for each language's search page, `sitemap.xml`, `robots.txt`, and `404.html` for the rest (`staticEntries` in `vite.config.ts`). The files stay as the build wrote them: there is no server to answer a webhook, and no time after which a page is read again. A page published, changed, unpublished or deleted later, and a change of who may see a page, show with the next build. So let every change start one: point all the webhook rules at your host's deploy hook instead of `/api/revalidate`. Where a change should show within seconds, use server output. The build stops with the reason when Spillway cannot be read, rather than writing a site without pages. It does not use `SPILLWAY_TOKEN`, and `SPILLWAY_SITE` needs it, so set `SPILLWAY_URL` to the site's own address. A locked site (Site settings → Site lock) answers a build only with a lock pass, a short-lived credential that reads the public API and media as a visitor of the open site would and nothing else: Spillway's hosted front ends give each build one in `SPILLWAY_LOCK_PASS`, and every read of the build sends it (the routes' list, every page and `scripts/brand.mjs`). Elsewhere, a person with Site settings can make one with `POST /api/site/lock/passes`.

What changes:

- **The server routes are left out**, since nothing runs after the build: `/api/revalidate`, `/api/preview`, `/api/search/suggest` and the sign-in routes under `/auth` are not prerendered, and `adapter-static` runs with `strict: false` so it leaves them out rather than stopping. Routes of your own that need a server need server output. `scripts/static-build.mjs` (`postbuild`) names the not-found page `404.html` and drops the `__data.json` files SvelteKit writes beside each page, which client-side navigation would read and these pages do not use.
- **`SPILLWAY_BASE_PATH`**: the path the site is served under (`/site`). SvelteKit's `paths.base` puts it on its own files; `href()` in `src/lib/server/output.ts` puts it on the menus, the language switcher and the links in Spillway's blocks. `SITE_URL` is the address with or without it.
- **Forms post to Spillway**, as with server output (Spillway answers those posts from any origin); links to Spillway's own paths (`/account`, `/media`, a Collection's downloads) go to `SPILLWAY_URL`. With `SPILLWAY_FORMS=same-origin` the forms post to this front end's own `/api/forms/<key>/submit` instead, for a host that forwards those posts to the site: Spillway's hosted front ends set it for every build, and their edge forwards the posts (a locked site's too, for a visitor who entered its password). A CAPTCHA's site key (Site settings → Forms) must list the front end's hostname as well as the site's: Cloudflare Turnstile, hCaptcha and reCAPTCHA refuse a widget on a hostname their key does not name.
- **Media are copied into the build.** Once every page is written, `scripts/static-build.mjs` (`postbuild`) fetches each image, file and font the pages use from Spillway once (with the lock pass, when there is one, and only from `SPILLWAY_URL`), saves it under `build/media/<id>/<file>` (a resized copy under `build/media/<id>/_<size>/<file>`) and points the pages at the copy, under the base path. The front end then serves its own media, so they show on a locked site too, behind the front end's own password. Only passive types are copied (PNG, JPEG, GIF, WebP and AVIF images, MP4 and WebM video, sound, PDF and fonts), each named with the extension of the type Spillway sent, and SVG images of up to 1 MB once they are cleaned (scripts, links and references to other hosts taken out); anything else (an SVG that cannot be cleaned, HTML, XML, scripts, stylesheets, other files), a file over `SPILLWAY_STATIC_MEDIA_MAX_MB` (50), files past the run's budgets (`SPILLWAY_STATIC_MEDIA_MAX_TOTAL_MB`, 500 in all; `SPILLWAY_STATIC_MEDIA_MAX_FILES`, 2,000; `SPILLWAY_STATIC_MEDIA_DEADLINE_SECONDS`, 900) and one Spillway does not serve stay at Spillway's address, with a warning in the build log. `SPILLWAY_STATIC_MEDIA=remote` keeps every one at Spillway's address. A changed image appears with the next build.
- **Search runs in the browser.** `static/spillway-suggest.js` asks Spillway's public `GET /api/search/suggest` for suggestions, and `static/spillway-search.js` shows the results on the search page from `GET /api/search`; Spillway lets any origin read both, and they show published pages only. Without JavaScript, the search page links to the search on the Spillway site.
- **Members sign in on the Spillway site.** Members-only pages are not in the build (the public API leaves them out). On a site with accounts on (Site settings → Accounts), the header links **Sign in** and **Account** to the site's own account pages.
- **Blocks that read the address** (a Collection's filters and pager, a calendar's month) show their first view: a file is the same for every query string.
- **Previews stay with Spillway**: the admin's Preview and release share links show Spillway's own render.

See [the headless docs](https://github.com/kwall-llc/spillway-cms/blob/main/docs/adapters.md) for the API and the starters.
