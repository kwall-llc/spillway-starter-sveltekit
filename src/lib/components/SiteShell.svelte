<script lang="ts">
  /**
   * The shell around every page: the site name, the main and footer menus, the language switcher, the preview bar and, with
   * members set up (README.md, Members), Sign in or the member's name and Sign out. With static output, Sign in and Account
   * go to the Spillway site's own account pages, when the site has accounts on. Brand → Header and footer → Layout
   * (site.frame) arranges them: data-layout on the header and the footer, the top bar of utility links, the header's button
   * and the footer's call-to-action band (docs: theming.md, Layouts).
   */
  import type { Snippet } from 'svelte';
  import type { Shell } from '../view';
  import SpillwayMenu from './SpillwayMenu.svelte';
  import { frameMenuDisclosures } from '@spillway-cms/client';

  import { page } from '$app/state';

  let { shell, children }: { shell: Shell; children: Snippet } = $props();
  // The main menu's sub-menus close on Escape and a click outside, one open at a time (they work without this too).
  let mainNav: HTMLElement | undefined = $state();
  $effect(() => {
    if (!mainNav) return;
    const stop = frameMenuDisclosures(mainNav);
    return stop;
  });
</script>

<a class="skip-link" href="#main">Skip to content</a>
{#if shell.preview}
  <div class="preview-bar" role="status">
    <span>Preview: you are seeing unpublished content.</span>
    <a href="/api/preview/exit">Exit preview</a>
  </div>
{/if}
{#if shell.topBar.length}
  <nav class="site-topbar" aria-label="Utility">
    <ul>
      {#each shell.topBar as i (`${i.href}:${i.label}`)}
        <li><a href={i.href} target={i.newTab ? '_blank' : undefined} rel={i.newTab ? 'noopener' : undefined}>{i.label}</a></li>
      {/each}
    </ul>
  </nav>
{/if}
<header class="site-header" data-layout={shell.layout.header}>
  <a class="site-name" href={shell.home}>{shell.siteName}</a>
  <nav bind:this={mainNav} class="site-nav" aria-label="Main"><SpillwayMenu items={shell.main} disclosure /></nav>
  {#if shell.languages.length}
    <nav class="language-switcher" aria-label="Language">
      <ul>
        {#each shell.languages as l (l.locale)}
          <li><a href={l.href} hreflang={l.locale} lang={l.locale} aria-current={l.current ? 'true' : undefined}>{l.label}</a></li>
        {/each}
      </ul>
    </nav>
  {/if}
  {#if shell.siteAccount}
    <nav class="member-links" aria-label="Account">
      <a class="member-link" href={shell.siteAccount.signIn}>Sign in</a>
      <a class="member-link" href={shell.siteAccount.account}>Account</a>
    </nav>
  {:else if shell.members}
    {#if shell.member}
      <form class="member-links" method="post" action="/auth/logout">
        <span class="member-name">{shell.member.name || shell.member.email || 'Signed in'}</span>
        <button type="submit">Sign out</button>
      </form>
    {:else}
      <a class="member-link" href={`/auth/login?returnTo=${encodeURIComponent(page.url.pathname + page.url.search)}`}>Sign in</a>
    {/if}
  {/if}
  {#if shell.layout.cta}
    <a class={`site-cta site-cta--${shell.layout.cta.style}`} href={shell.layout.cta.href} target={shell.layout.cta.newTab ? '_blank' : undefined} rel={shell.layout.cta.newTab ? 'noopener' : undefined}>{shell.layout.cta.label}</a>
  {/if}
</header>
<main id="main">{@render children()}</main>
<footer class="site-footer" data-layout={shell.layout.footer}>
  {#if shell.layout.band}
    <div class="site-band">
      <div>
        <h2 class="site-band__heading">{shell.layout.band.heading}</h2>
        {#if shell.layout.band.text}<p>{shell.layout.band.text}</p>{/if}
      </div>
      <a class={`site-cta site-cta--${shell.layout.band.cta.style}`} href={shell.layout.band.cta.href} target={shell.layout.band.cta.newTab ? '_blank' : undefined} rel={shell.layout.band.cta.newTab ? 'noopener' : undefined}>{shell.layout.band.cta.label}</a>
    </div>
  {/if}
  <nav class="site-nav" aria-label="Footer"><SpillwayMenu items={shell.footer} /></nav>
  {#each shell.footerNote as line, i (i)}
    <p>{line}</p>
  {/each}
</footer>
