<script lang="ts">
  // The shell around Spillway's blocks. The brand goes inline in every page, ahead of Spillway's CSS ([...path]/+page.svelte).
  import '../lib/site.css';

  let { children } = $props();
</script>

{@render children()}
