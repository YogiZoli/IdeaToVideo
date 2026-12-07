<script lang="ts">
  // The "where am I" line over the three Playlist pages (DECISIONS 204, which takes back DECISIONS
  // 176's "no numbers or buttons between pages"): four steps, the page you are on highlighted, the
  // done steps marked by the word "done". Each step is a link; every link lands through placeOf.
  import type { Guide, GuidePage } from "../nextStep";
  import { guideSteps } from "../nextStep";

  let { guide, page, goto }: { guide: Guide | null; page: GuidePage; goto: (id: string) => void } = $props();
  const steps = $derived(guideSteps(guide, page));
</script>

<nav class="guide" aria-label="The steps of a playlist">
  {#each steps as s (s.n)}
    <button type="button" class="step" class:here={s.here} class:done={s.done} aria-current={s.here ? "step" : undefined} onclick={() => !s.here && goto(s.link)}>
      <span class="n">{s.n}</span>
      <span class="label">{s.label}</span>
      {#if s.here}<span class="mark">{s.done ? "done, you are here" : "you are here"}</span>{:else if s.done}<span class="mark">done</span>{/if}
    </button>
  {/each}
</nav>
{#if page === "courses"}<p class="hint other">This page is the other way to do step 2: bring a playlist file made somewhere else, and it becomes one video per lesson.</p>{/if}

<style>
  .guide { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
  .step { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; column-gap: 8px; align-items: center; text-align: left; padding: 8px 10px; min-height: 0; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); font-size: 13px; cursor: pointer; }
  .step.here { border: 2px solid var(--primary); cursor: default; }
  .n { grid-row: span 2; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--muted, #eee); font-weight: 700; font-size: 12px; }
  .here .n { background: var(--primary); color: var(--primary-foreground, #fff); }
  .done .n { background: var(--success); color: #fff; }
  .label { font-weight: 600; line-height: 1.2; }
  .mark { font-size: 12px; color: var(--muted-foreground); }
  .done .mark { color: var(--success); }
  .here .mark { color: var(--primary); }
  .other { margin: -4px 0 12px; }
  .hint { color: var(--muted-foreground); font-size: 13px; }
  @media (max-width: 760px) { .guide { grid-template-columns: repeat(2, 1fr); } }
</style>
