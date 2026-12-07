<script lang="ts">
  /** A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. */
  import type { PublicMenuItem } from '@spillway-cms/client';
  import SpillwayMenu from './SpillwayMenu.svelte';

  let { items }: { items: PublicMenuItem[] } = $props();
</script>

{#if items.length}
  <ul>
    {#each items as item (`${item.href}:${item.label}`)}
      <li class={item.current ? 'is-current' : undefined}>
        <a href={item.href} aria-current={item.current ? 'page' : undefined} target={item.newTab ? '_blank' : undefined} rel={item.newTab ? 'noopener' : undefined}>{item.label}</a>
        {#if item.children?.length}<SpillwayMenu items={item.children} />{/if}
      </li>
    {/each}
  </ul>
{/if}
