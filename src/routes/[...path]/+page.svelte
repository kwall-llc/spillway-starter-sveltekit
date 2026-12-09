<script lang="ts">
  // The brand as the last build wrote it (scripts/brand.mjs, before every build): the --sw-* variables and fonts.
  import builtBrandCss from '../../lib/spillway-brand.css?raw';
  import SearchPage from '../../lib/components/SearchPage.svelte';
  import SiteShell from '../../lib/components/SiteShell.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const view = $derived(data.view);
  const head = $derived(view.head);
  // The brand (one published since the last build arrives with the brand.published webhook and wins until the next build
  // writes it), then Spillway's CSS for the page and the JSON-LD, as they are.
  const styles = $derived([view.shell.brandCss ?? builtBrandCss, ...head.css].filter(Boolean).map((css) => `<style>${css}</style>`).join(''));
  const jsonLd = $derived(head.jsonLd.map((ld: string) => `<script type="application/ld+json">${ld}</` + 'script>').join(''));
  const scripts = $derived(view.kind === 'page' ? view.scripts.map((js: string) => `<script>${js}</` + 'script>').join('') : '');
</script>

<svelte:head>
  <title>{head.title}</title>
  {#if head.description}
    <meta name="description" content={head.description} />
    <meta property="og:description" content={head.description} />
  {/if}
  <meta property="og:title" content={head.title} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={view.shell.siteName} />
  {#if head.canonical}
    <link rel="canonical" href={head.canonical} />
    <meta property="og:url" content={head.canonical} />
  {/if}
  {#each head.alternates as a (a.hreflang)}
    <link rel="alternate" hreflang={a.hreflang} href={a.href} />
  {/each}
  {#if head.ogImage}<meta property="og:image" content={head.ogImage} />{/if}
  {#if head.noindex}<meta name="robots" content="noindex, nofollow" />{/if}
  {#if view.kind === 'redirect'}
    <!-- Static output: a redirect in Spillway is a page that sends the browser on. -->
    <meta http-equiv="refresh" content={`0; url=${view.to}`} />
    <link rel="canonical" href={view.to} />
  {/if}
  {@html styles}
  {@html jsonLd}
  <!-- The main menu's sub-menus close on Escape and a click outside, one open at a time (static/spillway-menus.js). -->
  <script src={`${view.shell.static?.basePath ?? ''}/spillway-menus.js`} defer></script>
  {#if view.shell.suggestions}
    <!-- Search suggestions; with static output they are read in the browser from Spillway's public suggest endpoint. -->
    {#if view.shell.static}
      <script src={`${view.shell.static.basePath}/spillway-suggest.js`} data-sw-endpoint={`${view.shell.static.spillwayUrl}/api/search/suggest`} data-sw-base={view.shell.static.basePath} defer></script>
    {:else}
      <script src="/spillway-suggest.js" defer></script>
    {/if}
  {/if}
</svelte:head>

<SiteShell shell={view.shell}>
  {#if view.kind === 'page'}
    <div class="spillway-page">{@html view.body}</div>
  {:else if view.kind === 'search'}
    <SearchPage search={view.search} shell={view.shell} />
  {:else if view.kind === 'redirect'}
    <p class="redirect">This page has moved to <a href={view.to}>{view.to}</a>.</p>
  {:else if view.kind === 'members-only'}
    <section class="members-only">
      <h1>{view.forbidden ? 'Not available' : 'Members only'}</h1>
      {#if view.forbidden}
        <p>This page is for other members of the site.</p>
      {:else if view.shell.members}
        <p>This page is for members of the site. <a href={`/auth/login?returnTo=${encodeURIComponent(view.path)}`}>Sign in</a> to see it.</p>
      {:else}
        <p>This page is for members of the site.</p>
      {/if}
    </section>
  {:else}
    <section class="not-found">
      <h1>Page not found</h1>
      <p>There is no published page at this address. <a href={view.shell.home}>Go to the home page</a>.</p>
    </section>
  {/if}
</SiteShell>
<!-- The scripts the page's blocks need (the motion and media players), after the body. -->
{@html scripts}
