<script lang="ts">
  /**
   * The search page: a GET form, the published pages that match (read as a visitor, so drafts never show) and a pager.
   * With suggestions on in Spillway (Site settings → Search), static/spillway-suggest.js suggests pages while visitors type.
   * With static output the page is a file: static/spillway-search.js reads the results in the browser from Spillway's public
   * search (published pages only), and without JavaScript a link searches on the Spillway site.
   */
  import type { SearchView, Shell } from '../view';

  let { search, shell }: { search: SearchView; shell: Shell } = $props();
  const pageHref = (n: number) => `${shell.searchPath}?q=${encodeURIComponent(search.q)}${n > 1 ? `&page=${n}` : ''}`;
</script>

<section class="search-page">
  <h1>Search</h1>
  <form class="search-form" role="search" method="get" action={shell.searchPath}>
    <label class="sw-visually-hidden" for="search-q">Search this site</label>
    <input id="search-q" type="search" name="q" value={search.q} placeholder="Search" enterkeyhint="search" data-sw-suggest={shell.suggestions ? '' : undefined} data-sw-locale={shell.suggestions ? shell.lang : undefined} />
    <button type="submit">Search</button>
  </form>
  {#if shell.static}
    <!-- Static output: static/spillway-search.js reads the results in the browser from Spillway's public search. -->
    <div data-sw-search-results="" data-sw-endpoint={`${shell.static.spillwayUrl}/api/search`} data-sw-locale={shell.lang} data-sw-base={shell.static.basePath}></div>
    <noscript><p>Searching here needs JavaScript. <a href={shell.static.siteSearch}>Search on the site</a> instead.</p></noscript>
    <script src={`${shell.static.basePath}/spillway-search.js`} defer></script>
  {:else if search.error}
    <p role="alert">Search is not available right now. Please try again later.</p>
  {:else if search.q}
    <p role="status">{search.total === 1 ? '1 result' : `${search.total} results`} for “{search.q}”</p>
    {#if search.results.length}
      <ol class="search-results">
        {#each search.results as r (r.id)}
          <li>
            <h2><a href={r.href}>{r.title}</a></h2>
            {#if r.snippet.length}<p>{#each r.snippet as part, i (i)}{#if part.hit}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}</p>{/if}
          </li>
        {/each}
      </ol>
    {/if}
    {#if search.pages > 1}
      <nav class="search-pager" aria-label="Result pages">
        {#if search.page > 1}<a href={pageHref(search.page - 1)} rel="prev">Previous</a>{/if}
        <span>Page {search.page} of {search.pages}</span>
        {#if search.page < search.pages}<a href={pageHref(search.page + 1)} rel="next">Next</a>{/if}
      </nav>
    {/if}
  {/if}
</section>
