<script lang="ts">
  // GoalPage: Identity, Goal (DECISIONS 207). One goal per Identity, in <identity>/goal.json. Every
  // video uses it by itself: the script's last call, the description's first link, the pinned
  // comment and the keyword replies. It offers to fill itself from what exists (the YouTube
  // Channel wizard's links, the old Landing page fields, a comment call's offer), and shows how a
  // video says it while you type.
  import { onMount } from "svelte";
  import type { AppState, Goal, GoalState, GoalPreview, InstagramSettingsView, InstagramSettings } from "../api";
  import { goalState, saveGoal, previewGoal, errorText, instagramSettings, saveInstagramSettings } from "../api";
  import { log } from "../logger";
  import ErrorBox from "../ErrorBox.svelte";
  import GoalForm from "./GoalForm.svelte";

  let { app, onmoved = () => {}, goto = () => {} }: { app: AppState; onmoved?: () => void; goto?: (id: string) => void } = $props();

  const empty = (): Goal => ({ kind: "lead-magnet", name: "", url: "", gets: "", keyword: null });
  let st = $state<GoalState | null>(null);
  let draft = $state<Goal>(empty());
  let preview = $state<GoalPreview | null>(null);
  let previewError = $state<string | null>(null);
  let error = $state("");
  let message = $state("");
  let busy = $state(false);

  async function load() {
    try {
      st = await goalState(app.config?.channel ?? null);
      draft = st.goal ? { ...st.goal } : empty();
      if (st.moved) {
        message = "Your old landing page link and offer are this goal now. Check it below.";
        onmoved();
      }
    } catch (e) {
      error = errorText(e);
    }
  }
  onMount(load);

  // Instagram (DECISIONS 216): the handle and the account type. The keyword and the DM come from
  // the goal above, never from a second place.
  let ig = $state<InstagramSettingsView | null>(null);
  let igDraft = $state<InstagramSettings>({ handle: null, accountType: "creator" });
  let igMessage = $state("");
  let igError = $state("");
  onMount(async () => {
    try {
      ig = await instagramSettings();
      igDraft = { ...ig.settings };
    } catch (e) {
      igError = errorText(e);
    }
  });
  async function saveIg() {
    igError = "";
    try {
      ig = await saveInstagramSettings($state.snapshot(igDraft) as InstagramSettings);
      igDraft = { ...ig.settings };
      igMessage = "Saved.";
      log("choice_changed", { field: "Instagram account type", value: igDraft.accountType });
    } catch (e) {
      igError = errorText(e);
    }
  }

  // the preview follows the fields, a moment after the last key
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const g = $state.snapshot(draft) as Goal;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const r = await previewGoal(g).catch((e) => ({ preview: null, error: errorText(e) }));
      preview = r.preview;
      previewError = r.error;
    }, 250);
  });
  const typed = $derived(draft.kind === "subscribe" || !!(draft.name?.trim() || draft.url?.trim()));

  async function save() {
    busy = true;
    error = "";
    try {
      st = await saveGoal($state.snapshot(draft) as Goal);
      draft = st.goal ? { ...st.goal } : empty();
      message = "Saved. Every new script and Publishing Card of this Identity uses this goal.";
      log("choice_changed", { field: "Identity goal", value: draft.kind });
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }
  async function remove() {
    busy = true;
    try {
      st = await saveGoal(null);
      draft = empty();
      message = "Removed. Videos of this Identity ask for nothing until you set a goal again.";
      log("choice_changed", { field: "Identity goal", value: "none" });
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }
  function use(s: { label: string; goal: Goal }) {
    draft = { ...empty(), ...s.goal };
    message = `Filled from ${s.label.charAt(0).toLowerCase()}${s.label.slice(1)}. Check it, then Save goal.`;
  }
</script>

<section class="card" id="sec-goal">
  <h2>The goal of {app.identity?.name}</h2>
  <p class="hint">One thing every video asks the viewer to do. The script's last call, the first link of the description, the pinned comment and the keyword replies all use it by themselves. A single video can have its own goal on its Script tab.</p>
  {#if error}<ErrorBox message={error} context={{ step: "goal" }} />{/if}
  {#if st}
    {#if st.suggestions.length}
      <div class="suggest">
        <span class="hint">Fill it from what you already have:</span>
        {#each st.suggestions as s (s.label)}<button type="button" disabled={busy} onclick={() => use(s)}>{s.label}</button>{/each}
      </div>
    {/if}
    <GoalForm bind:goal={draft} kinds={st.kinds} keywords={st.keywords} />
    <div class="row">
      <button type="button" class="primary" disabled={busy} onclick={save}>Save goal</button>
      {#if st.goal}<button type="button" class="ghost" disabled={busy} onclick={remove}>Remove goal</button>{/if}
    </div>
    {#if message}<p class="ok">{message}</p>{/if}
    {#if !st.goal}<p class="hint">No goal yet. That is fine: videos are still made, they just ask for nothing.</p>{/if}
  {:else if !error}
    <p class="hint">Loading...</p>
  {/if}
</section>

<section class="card" id="sec-goal-preview">
  <h2>How a video says it</h2>
  {#if typed && previewError}
    <p class="hint">{previewError}</p>
  {:else if typed && preview}
    <h3>First lines of the description</h3>
    <pre>{preview.description}</pre>
    <h3>Pinned comment</h3>
    <pre>{preview.pinned}</pre>
    <p class="hint">Every Publishing Card has the pinned comment ready to copy. For a Subscribe goal the link comes from <button type="button" class="link" onclick={() => goto("channel")}>Identity, YouTube Channel</button>.</p>
  {:else}
    <p class="hint">Fill in the goal to see the description and the pinned comment here.</p>
  {/if}
</section>

<section class="card" id="sec-instagram">
  <h2>Instagram</h2>
  <p class="hint">Every Short is also an Instagram Trial Reel. Its caption asks for the goal's keyword, and your comment to DM tool sends the goal's link. The app only prepares the text: it never posts and never logs in.</p>
  {#if ig}
    <p class="rec">{ig.creatorLine}</p>
    <div class="igrow">
      <label>Instagram handle <input type="text" placeholder="yourname" value={igDraft.handle ?? ""} oninput={(e) => (igDraft.handle = (e.currentTarget as HTMLInputElement).value)} /></label>
      <label>Account type
        <select bind:value={igDraft.accountType}>
          {#each ig.accountTypes as a (a.id)}<option value={a.id}>{a.label}</option>{/each}
        </select>
      </label>
      <button type="button" onclick={saveIg}>Save</button>
    </div>
    {#if igDraft.accountType === "personal"}<p class="hint">A personal account has no Trial Reels and no comment to DM tools. Switch to Creator in the Instagram app, under Settings, Account type and tools.</p>{/if}
    {#if igMessage}<p class="ok">{igMessage}</p>{/if}
  {/if}
  {#if igError}<ErrorBox message={igError} context={{ step: "instagram settings" }} />{/if}
</section>

<style>
  .rec { font-size: 13px; margin: 6px 0 10px; font-weight: 600; }
  .igrow { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
  .igrow label { display: grid; gap: 4px; font-size: 13px; }
  .suggest { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 8px 0 14px; }
  .row { display: flex; gap: 8px; margin-top: 14px; }
  .ok { color: var(--primary); font-size: 13px; margin: 10px 0 0; }
  .hint { font-size: 13px; color: var(--muted-foreground); }
  h3 { font-size: 13px; margin: 12px 0 4px; }
  pre { white-space: pre-wrap; word-break: break-word; margin: 0; padding: 10px 12px; border-radius: 8px; background: var(--muted); font-family: inherit; font-size: 13px; }
  .link { border: none; background: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: inherit; font-family: inherit; min-height: 0; }
</style>
