<script lang="ts">
  /**
   * A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. With `disclosure` (the
   * main menu), an item with sub-items is a <details> whose summary opens its links, its own link first: it opens from the
   * keyboard and works without script.
   */
  import type { PublicMenuItem } from '@spillway-cms/client';
  import SpillwayMenu from './SpillwayMenu.svelte';

  let { items, disclosure = false }: { items: PublicMenuItem[]; disclosure?: boolean } = $props();
</script>

{#if items.length}
  <ul>
    {#each items as item (`${item.href}:${item.label}`)}
      <li class={item.current ? 'is-current' : undefined}>
        {#if disclosure && item.children?.length}
          <details>
            <summary>{item.label}</summary>
            <SpillwayMenu items={item.href ? [{ ...item, children: undefined }, ...item.children] : item.children} />
          </details>
        {:else}
          <a href={item.href} aria-current={item.current ? 'page' : undefined} target={item.newTab ? '_blank' : undefined} rel={item.newTab ? 'noopener' : undefined}>{item.label}</a>
          {#if item.children?.length}<SpillwayMenu items={item.children} />{/if}
        {/if}
      </li>
    {/each}
  </ul>
{/if}
