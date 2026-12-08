<script lang="ts">
  // GoalForm: the fields of a goal (DECISIONS 207), on Identity, Goal and on a video's Script tab.
  // Four kinds, the name in the user's words, the link, one sentence on what the viewer gets and
  // an optional comment keyword. Just subscribe needs no name, link or keyword.
  import type { Goal, GoalState } from "../api";

  let { goal = $bindable(), kinds, keywords, name = "goal-kind" }: { goal: Goal; kinds: GoalState["kinds"]; keywords: GoalState["keywords"]; name?: string } = $props();
  const subscribe = $derived(goal.kind === "subscribe");
</script>

<fieldset class="kinds">
  <legend>What should a viewer do after the video?</legend>
  {#each kinds as k (k.id)}
    <label class="kind">
      <input type="radio" {name} value={k.id} checked={goal.kind === k.id} onchange={() => (goal.kind = k.id)} />
      <span><b>{k.label}</b><br /><span class="hint">{k.hint}</span></span>
    </label>
  {/each}
</fieldset>

{#if !subscribe}
  <label class="field"><span>Its name, in your words</span><input type="text" maxlength="160" placeholder="the free starter checklist" bind:value={goal.name} /></label>
  <label class="field"><span>The link</span><input type="url" maxlength="1000" placeholder="https://..." bind:value={goal.url} /></label>
{/if}
<label class="field">
  <span>{subscribe ? "What viewers get when they subscribe (optional)" : "What the viewer gets, in one sentence"}</span>
  <input type="text" maxlength="400" placeholder={subscribe ? "A new video every week." : "The first ten things to set up, in order."} bind:value={goal.gets} />
</label>
{#if !subscribe}
  <label class="field">
    <span>Comment keyword (optional)</span>
    <select bind:value={goal.keyword}>
      <option value={null}>None</option>
      {#each keywords as k (k.keyword)}<option value={k.keyword}>{k.keyword}: {k.gets}</option>{/each}
    </select>
  </label>
  <p class="hint">With a keyword, the video's last call asks viewers to comment it, and you reply with the link.</p>
{/if}

<style>
  .kinds { border: none; padding: 0; margin: 0 0 12px; display: grid; gap: 8px; }
  legend { font-weight: 700; margin-bottom: 6px; }
  .kind { display: flex; gap: 8px; align-items: flex-start; cursor: pointer; }
  .kind input { margin-top: 3px; }
  .field { display: grid; gap: 4px; margin: 10px 0 0; }
  .field span { font-size: 13px; font-weight: 600; }
  .hint { font-size: 13px; color: var(--muted-foreground); margin: 4px 0 0; }
</style>
