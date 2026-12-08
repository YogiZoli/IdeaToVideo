<script lang="ts">
  // VideoGoal: a ONE Video's goal on its Script tab (DECISIONS 207). By default the Identity's
  // (Identity, Goal); "Set a goal for this video" gives this video its own, in project.json `goal`,
  // which the next Write script, the Publishing Card and the description use. One place only.
  import type { AppState, Goal, GoalState, VideoGoalState } from "../api";
  import { goalState, saveVideoGoal, errorText } from "../api";
  import ErrorBox from "../ErrorBox.svelte";
  import GoalForm from "./GoalForm.svelte";

  let { app, dir, info = null, disabled = false, changed, openPage }: { app: AppState; dir: string; info?: VideoGoalState | null; disabled?: boolean; changed?: () => Promise<void> | void; openPage?: (page: string) => void } = $props();

  let editing = $state(false);
  let options = $state<GoalState | null>(null);
  let draft = $state<Goal>({ kind: "lead-magnet", name: "", url: "", gets: "", keyword: null });
  let error = $state("");
  let busy = $state(false);

  const used = $derived(info?.used ?? null);
  const own = $derived(info?.from === "video");
  function line(g: Goal | null): string {
    if (!g) return "none";
    if (g.kind === "subscribe") return "just subscribe";
    return `${g.name || g.url}${g.keyword ? `, keyword ${g.keyword}` : ""}`;
  }

  async function edit() {
    error = "";
    try {
      options ??= await goalState(app.config?.channel ?? null);
      const start = info?.own ?? info?.used ?? options.goal;
      draft = start ? { ...start } : { kind: "lead-magnet", name: "", url: "", gets: "", keyword: null };
      editing = true;
    } catch (e) {
      error = errorText(e);
    }
  }
  async function save(goal: Goal | null) {
    busy = true;
    error = "";
    try {
      await saveVideoGoal(dir, goal ? ($state.snapshot(goal) as Goal) : null);
      editing = false;
      await changed?.();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }
</script>

<div class="goal" id="sec-video-goal">
  <p class="hint">
    <b>Goal of this video:</b> {line(used)}{own ? " (this video's own)" : used ? " (the Identity's)" : ""}.
    {#if !editing}
      <button type="button" class="link" {disabled} onclick={edit}>{own ? "Change it" : "Set a goal for this video"}</button>
      {#if own}<button type="button" class="link" disabled={disabled || busy} onclick={() => save(null)}>Use the Identity's goal</button>{/if}
      {#if !used}<button type="button" class="link" onclick={() => openPage?.("goal")}>Set the Identity's goal</button>{/if}
    {/if}
  </p>
  {#if error}<ErrorBox message={error} context={{ step: "video-goal" }} />{/if}
  {#if editing && options}
    <div class="form">
      <GoalForm bind:goal={draft} kinds={options.kinds} keywords={options.keywords} name="video-goal-kind" />
      <div class="row">
        <button type="button" class="primary" disabled={disabled || busy} onclick={() => save(draft)}>Save for this video</button>
        <button type="button" class="ghost" disabled={busy} onclick={() => (editing = false)}>Cancel</button>
      </div>
      <p class="hint">Used from the next Write script, and on this video's Publishing Card.</p>
    </div>
  {/if}
</div>

<style>
  .goal { margin: 8px 0; }
  .hint { font-size: 13px; color: var(--muted-foreground); margin: 0; }
  .form { border: 1px solid var(--border); border-radius: 8px; padding: 12px; margin-top: 8px; }
  .row { display: flex; gap: 8px; margin-top: 12px; }
  .link { border: none; background: none; padding: 0 0 0 6px; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: inherit; font-family: inherit; min-height: 0; }
</style>
