<script lang="ts">
  /**
   * The shell around every page: the site name, the main and footer menus, the language switcher, the preview bar and, with
   * members set up (README.md, Members), Sign in or the member's name and Sign out. With static output, Sign in and Account
   * go to the Spillway site's own account pages, when the site has accounts on.
   */
  import type { Snippet } from 'svelte';
  import type { Shell } from '../view';
  import SpillwayMenu from './SpillwayMenu.svelte';

  import { page } from '$app/state';

  let { shell, children }: { shell: Shell; children: Snippet } = $props();
</script>

<a class="skip-link" href="#main">Skip to content</a>
{#if shell.preview}
  <div class="preview-bar" role="status">
    <span>Preview: you are seeing unpublished content.</span>
    <a href="/api/preview/exit">Exit preview</a>
  </div>
{/if}
<header class="site-header">
  <a class="site-name" href={shell.home}>{shell.siteName}</a>
  <nav class="site-nav" aria-label="Main"><SpillwayMenu items={shell.main} /></nav>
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
</header>
<main id="main">{@render children()}</main>
<footer class="site-footer">
  <nav class="site-nav" aria-label="Footer"><SpillwayMenu items={shell.footer} /></nav>
  {#each shell.footerNote as line, i (i)}
    <p>{line}</p>
  {/each}
</footer>
