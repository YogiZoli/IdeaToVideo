<script lang="ts">
  // The end of a Playlist page (DECISIONS 203): where its result went and the one next step, with
  // exactly one main button. No button when there is nothing to do but read the sentence.
  let { text, button = "", go = () => {} }: { text: string; button?: string; go?: () => void } = $props();
</script>

<section class="card next" aria-label="Next step">
  <div class="text">
    <span class="label">Next</span>
    <p>{text}</p>
  </div>
  {#if button}<button type="button" class="primary big" onclick={go}>{button}</button>{/if}
</section>

<style>
  .next { display: flex; justify-content: space-between; align-items: center; gap: 16px; border: 2px solid var(--primary); }
  .text { display: grid; gap: 2px; min-width: 0; }
  .label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--primary); }
  p { margin: 0; font-size: 15px; }
  .big { flex: none; font-size: 15px; padding: 10px 20px; }
</style>
