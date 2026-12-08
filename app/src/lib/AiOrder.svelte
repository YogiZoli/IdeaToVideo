<script lang="ts">
  // The order the AI chain tries the other saved keys in when the chosen AI does not
  // answer (DECISIONS 210). Only keys that are saved take part; the rest wait at the end.
  import type { Llm } from "./api";
  import { LLM_PROVIDERS, SUGGESTED_AI_ORDER, aiOrder } from "./catalog";

  let { llm = $bindable(), keys }: { llm: Llm; keys: Record<string, boolean> } = $props();

  const order = $derived(aiOrder(llm.order));
  const label = (id: string) => LLM_PROVIDERS.find((p) => p.id === id)?.label ?? id;
  const suggested = $derived(order.join() === SUGGESTED_AI_ORDER.join());

  function move(i: number, by: number) {
    const next = [...order];
    const j = i + by;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    llm = { ...llm, order: next };
  }
</script>

<div class="order">
  <h3>When the AI above does not answer</h3>
  <p class="hint">The app tries your other saved keys in this order. A service that answers "no credit", "no such model" or "limit reached" is skipped for an hour and named once on the Preview tab; a busy one for 10 minutes. The suggested order: DeepSeek first (paid, but about a cent a video), Gemini right after it, then the other free ones (Groq, Mistral, OpenRouter), then the other paid ones.</p>
  <ol>
    {#each order as id, i (id)}
      <li class:off={!keys[id] || id === llm.provider}>
        <span class="name">{label(id)}</span>
        <span class="hint">{id === llm.provider ? "the AI above" : keys[id] ? "key saved" : "no key, skipped"}</span>
        <button type="button" class="ghost small" disabled={i === 0} aria-label={`Move ${label(id)} up`} onclick={() => move(i, -1)}>Up</button>
        <button type="button" class="ghost small" disabled={i === order.length - 1} aria-label={`Move ${label(id)} down`} onclick={() => move(i, 1)}>Down</button>
      </li>
    {/each}
  </ol>
  <button type="button" class="ghost" disabled={suggested} onclick={() => (llm = { ...llm, order: [...SUGGESTED_AI_ORDER] })}>Use the suggested order</button>
</div>

<style>
  .order { margin-top: 14px; }
  h3 { font-size: 14px; margin: 0 0 4px; }
  ol { margin: 6px 0 8px; padding-left: 22px; }
  li { display: flex; gap: 8px; align-items: center; padding: 2px 0; }
  li.off .name { opacity: 0.55; }
  .name { min-width: 160px; }
  .hint { flex: 1; }
  .small { min-height: 0; padding: 2px 8px; font-size: 12px; }
</style>
