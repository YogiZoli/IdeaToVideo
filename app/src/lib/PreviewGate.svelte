<script lang="ts">
  // The Preview tab (gate "review" in the runner): build the video from the
  // approved scenes, check it (0 errors), and show one still per scene.
  // Zoltan, 2026-10-05: "how do I change a scene here, how do I give
  // feedback, like to Claude: you suggest X, I approve it or ask for Y?"
  // Every still has an Edit (first video fixes, DECISIONS 212): the scene opens next to it with
  // its words on screen, its scene type and the avatar on or off, then one Update that builds
  // only that scene again, in seconds, with no AI. Only a wish typed under "Ask the AI" is an AI
  // call, its price first. After every build a free check looks for cut text, text off the
  // picture and an empty picture; the AI picture check is optional and runs only when asked.
  import { convertFileSrc } from "@tauri-apps/api/core";
  import ErrorBox from "./ErrorBox.svelte";
  import Advanced from "./Advanced.svelte";
  import Progress from "./Progress.svelte";
  import Needs from "./Needs.svelte";
  import BrollReview from "./BrollReview.svelte";
  import type { AppState, Gate, Still } from "./api";
  import { runner, onProgress, errorText } from "./api";
  import { running } from "./work.svelte";
  import { onDestroy } from "svelte";
  import type { TabId } from "./tabs";
  import { llmFor, describeLlm } from "./llm";
  import { ask } from "@tauri-apps/plugin-dialog";

  type Row = {
    index: number; start: number | null; duration: number | null; said: string; component: string; label: string; roleLabel: string;
    mainVar: string | null; mainText: string | null; shows: string; alternatives: { component: string; label: string }[];
    call: { keyword: string } | null;
  };
  type Visual = {
    checked: number; passed: number; passedFirst: number; model: string; by?: string; stopped?: string | null;
    swaps: { scene: number; from: string; to: string; problem: string; nowFits: boolean }[];
    stillFailing: { scene: number; component: string; problem: string; note: string | null }[];
  };
  type Table = { rows: Row[]; scenes?: { component: string; from: string; to?: string; vars: Record<string, unknown> }[] };
  type Free = { checked: number; problems: { scene: number; kind: string; problem: string }[] };
  type EditInfo = {
    index: number; said: string; call: { keyword: string } | null; template: string | null;
    fields: { id: string; label: string; value: string }[];
    types: { template: string; label: string; free: boolean }[];
    avatar: { name: string; on: boolean }[];
  };

  let {
    app,
    dir,
    gates,
    stills = [],
    look = "blue-professional",
    changed,
    goto,
    render,
    recipe = false,
    notes = [],
    recorded = false,
    freeOnly = false,
    vertical = false,
  }: {
    app: AppState;
    dir: string;
    gates: Record<string, Gate>;
    stills?: Still[];
    look?: string;
    changed: () => Promise<void>;
    goto: (t: TabId) => void;
    render: () => void;
    recipe?: boolean; notes?: { kind?: string; text: string }[];
    recorded?: boolean;
    // Free only (DECISIONS 199): the AI picture check is never offered, not even by hand
    freeOnly?: boolean;
    // a Short: its pictures are 9:16, shown whole, never cut to 16:9 (DECISIONS 199)
    vertical?: boolean;
  } = $props();

  const COMMANDS = ["build-video", "visual-check", "refill-scene", "save-scenes", "edit-scene"];
  const job = $derived(running(dir, COMMANDS));
  const rendering = $derived(!!running(dir, ["render-video"]));
  let busy = $state(false);
  const locked = $derived(busy || !!job || rendering);

  const gate = $derived(gates.review);
  const scenesApproved = $derived(gates.scenes?.state === "approved");
  // scene edits made here leave the scene table "pending" (runner edited()):
  // the preview then waits for "Update the preview"
  const edited = $derived(gates.scenes?.state === "pending");
  const built = $derived(gate?.state === "pending" || gate?.state === "approved");
  const approved = $derived(gate?.state === "approved");

  let error = $state("");
  let step = $state("");
  let stamp = $state(Date.now());
  let table = $state<Table>({ rows: [] });
  let open = $state<number | null>(null); // index of the opened still
  let changes = $state(0);
  // the avatar step as it was before an edit here: edits reset it in the
  // runner, the update puts it back (the clips themselves stay)
  let avatarBefore = $state<string | null>(null);

  async function loadTable() {
    try {
      table = await runner<Table>("scene-table", { projectDir: dir });
    } catch {
      table = { rows: [] };
    }
  }
  $effect(() => {
    if (scenesApproved || edited) loadTable();
  });

  // The visual check (DECISIONS 130): after the build the AI looks at every
  // scene, swaps the ones that do not fit what is said or do not read well
  // for the planner's next candidate, and builds those again. Its price is
  // shown first, as for every paid AI call.
  let visual = $state<Visual | null>(null);
  async function loadVisual() {
    try {
      visual = (await runner<{ report: Visual | null }>("visual-report", { projectDir: dir })).report;
    } catch {
      visual = null;
    }
  }
  // the free check of the last build (DECISIONS 212): no AI, no key
  let free = $state<Free | null>(null);
  async function loadFree() {
    try {
      free = (await runner<{ report: Free | null }>("free-report", { projectDir: dir })).report;
    } catch {
      free = null;
    }
  }
  $effect(() => {
    if (built) {
      loadVisual();
      loadFree();
    }
  });
  async function visualCheck() {
    if (freeOnly) return;
    const llm = llmFor(app.config, "scenes");
    let cost: string;
    let by: string;
    try {
      const r = await runner<{ text: string | null; by: string | null }>("visual-estimate", { projectDir: dir, llm, keys: app.keys });
      if (!r.text) {
        error = "None of your saved AI keys can look at pictures (DeepSeek and Groq read text only). Add an OpenRouter or Gemini key in Settings, AI Apps. The free check above needs no key.";
        return;
      }
      cost = r.text;
      by = r.by ?? describeLlm(llm);
    } catch (e) {
      error = errorText(e);
      return;
    }
    if (!(await ask(`The AI looks at two frames of every scene and checks that the picture fits what is said and reads well. A scene that does not is swapped for the next best scene type and checked again. ${by} looks at the pictures (the first of your keys that can see them); this costs ${cost}. It stops after 5 minutes, or at once when no AI answers. Check the pictures?`, { title: "Check the pictures", kind: "info" }))) return;
    busy = true;
    error = "";
    step = "The AI is looking at the scenes...";
    try {
      visual = (await runner<{ report: Visual }>("visual-check", { projectDir: dir, llm, look })).report;
      stamp = Date.now();
      await changed();
      await loadTable();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
      step = "";
    }
  }

  const unlisten = onProgress((p) => {
    const s = p.progress;
    if (p.command === "build-video" || p.command === "visual-check") {
      step = ({ "free-check": "Looking for cut text and empty pictures (free)...", "vision-ai": `${s.by ?? "The AI"} is looking at the pictures...`, visual: `The AI is looking at scenes ${s.scenes ?? ""}...`, "visual-swap": `Swapping scene ${s.scene ?? ""} for a better fit...`, build: "Putting the scenes together...", lint: "Checking the video for errors...", check: "Checking layout, motion and contrast...", snapshots: `Taking ${s.frames ?? ""} stills...`, sheet: "Making the overview sheet..." } as Record<string, string>)[String(s.step)] ?? step;
    }
  });
  onDestroy(() => unlisten.then((f) => f()));

  const src = (f: string) => convertFileSrc(f) + `?t=${stamp}`;
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  // the scene a still shows: by its time
  const rowAt = (at: number) => table.rows.find((r) => r.start !== null && r.duration !== null && at >= r.start && at < r.start + Math.max(r.duration, 0.01) + 0.5) ?? null;
  const openRow = $derived(open !== null && stills[open] ? rowAt(stills[open].at) : null);

  let grid = $state<HTMLElement>();
  async function build(scrollTo = true) {
    busy = true;
    error = "";
    step = "Starting...";
    try {
      if (gates.scenes?.state !== "approved") await runner("approve-gate", { projectDir: dir, gate: "scenes" });
      if (avatarBefore === "approved") await runner("approve-gate", { projectDir: dir, gate: "avatar" });
      if (avatarBefore === "skipped") await runner("skip-gate", { projectDir: dir, gate: "avatar" });
      await runner("build-video", { projectDir: dir, look });
      changes = 0;
      avatarBefore = null;
      stamp = Date.now();
      await changed();
      await loadTable();
      await loadFree();
      if (scrollTo) setTimeout(() => grid?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      // the AI picture check is no longer started here: it is optional, off by default (DECISIONS 212)
      visual = null;
    } catch (e) {
      error = errorText(e);
      await changed();
    } finally {
      busy = false;
      step = "";
    }
  }

  async function approveAndRender() {
    busy = true;
    error = "";
    try {
      await runner("approve-gate", { projectDir: dir, gate: "review" });
      render();
      await changed();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  // ---- the scene panel ------------------------------------------------
  let wish = $state("");
  let panelNote = $state("");
  let info = $state<EditInfo | null>(null);
  let words = $state<Record<string, string>>({});
  let type = $state("");
  let avatarOn = $state(true);
  async function loadInfo(index: number) {
    try {
      info = await runner<EditInfo>("scene-edit-info", { projectDir: dir, index, look });
      words = Object.fromEntries(info.fields.map((f) => [f.id, f.value]));
      type = "";
      avatarOn = info.avatar.every((a) => a.on);
    } catch (e) {
      info = null;
      panelNote = errorText(e);
    }
  }
  $effect(() => {
    // a new scene opened: its own words, an empty request
    const index = openRow?.index;
    wish = "";
    panelNote = "";
    info = null;
    if (index !== undefined && !recorded) loadInfo(index);
  });
  const wordsChanged = $derived(!!info && info.fields.some((f) => (words[f.id] ?? "").trim() && (words[f.id] ?? "").trim() !== f.value));
  const avatarChanged = $derived(!!info && info.avatar.length > 0 && avatarOn !== info.avatar.every((a) => a.on));
  const panelChanged = $derived(wordsChanged || !!type || avatarChanged);

  function openScene(i: number) {
    open = i;
  }
  // One Update: the words, the type (filled by rule) and the avatar, saved; then only this
  // scene is built again. No AI.
  async function update() {
    if (!openRow || !info) return;
    if (avatarBefore === null) avatarBefore = gates.avatar?.state ?? "todo";
    busy = true;
    error = "";
    panelNote = "";
    const changedWords = Object.fromEntries(info.fields.filter((f) => (words[f.id] ?? "").trim() && (words[f.id] ?? "").trim() !== f.value).map((f) => [f.id, words[f.id].trim()]));
    try {
      await runner("edit-scene", {
        projectDir: dir,
        index: openRow.index,
        words: Object.keys(changedWords).length ? changedWords : null,
        template: type || null,
        avatar: avatarChanged ? { names: info.avatar.map((a) => a.name), on: avatarOn } : null,
        look,
      });
      busy = false;
      await build(false);
      panelNote = "Updated. The new picture is on the left.";
      await loadInfo(openRow.index);
    } catch (e) {
      panelNote = errorText(e);
    } finally {
      busy = false;
    }
  }

  async function edit(command: string, request: Record<string, unknown>, said: string) {
    if (!openRow) return;
    if (avatarBefore === null) avatarBefore = gates.avatar?.state ?? "todo";
    busy = true;
    error = "";
    panelNote = "";
    try {
      table = await runner<Table>(command, { projectDir: dir, ...request });
      busy = false;
      await build(false);
      panelNote = said;
      if (openRow) await loadInfo(openRow.index);
    } catch (e) {
      panelNote = errorText(e);
    } finally {
      busy = false;
    }
  }
  // a swap of a scene without a style of its own, or a change asked for in words, is a paid AI
  // call: its price first
  async function priced(component: string | null): Promise<boolean> {
    const llm = llmFor(app.config, "scenes");
    try {
      const cost = (await runner<{ text: string }>("refill-estimate", { llm, component })).text;
      return await ask(`${component ? "The AI reads this scene type's code and fills it in from the sentence." : "The AI picks the best scene types for your wish from the catalog, reads their code and fills one in."} With ${describeLlm(llm)} this costs ${cost} from your AI key. Go ahead?`, { title: "Change the scene", kind: "info" });
    } catch (e) {
      error = errorText(e);
      return false;
    }
  }
  const swap = async (component: string) => {
    if (await priced(component)) await edit("refill-scene", { llm: llmFor(app.config, "scenes"), index: openRow!.index, component, look }, "Swapped and updated.");
  };
  const askChange = async () => {
    if (await priced(null)) await edit("refill-scene", { llm: llmFor(app.config, "scenes"), index: openRow!.index, request: wish.trim(), look }, "Changed as you asked and updated.");
  };

  function onKey(e: KeyboardEvent) {
    const i = open;
    if (i === null || (e.target as HTMLElement)?.closest?.("input, textarea, select")) return;
    if (e.key === "Escape") open = null;
    if (e.key === "ArrowRight") open = Math.min(stills.length - 1, i + 1);
    if (e.key === "ArrowLeft") open = Math.max(0, i - 1);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if notes.length}
  <section class="card run-notes">
    <h3>What this video did differently</h3>
    <ul>{#each notes as n (n.kind ?? n.text)}<li>{n.text}</li>{/each}</ul>
  </section>
{/if}
<section class="card">
  <h2>{recorded ? 2 : 5}. Preview</h2>
  <p class="hint lead">A check before the render: the app builds your video and shows one picture per scene. The render takes minutes; a mistake is cheaper to catch here.</p>

  {#if !scenesApproved && !edited}
    <Needs text={recorded ? "The preview is built from the recording's plan. Finish the Recording tab first." : "The preview is built from the approved scenes. Approve the scenes first."} tab={recorded ? "recording" : "scenes"} {goto} />
  {:else}
    {#if recorded}
    <p class="hint">One picture for each stretch of about 8 seconds. The words, the cuts, the chapters and the big words change on 1. Recording.</p>
    {:else}
    <details class="guide" open={!built}>
      <summary>How to change things before the render</summary>
      <ol>
        <li><b>Click Edit under a picture.</b> The scene opens next to it: what is said, and what is on screen.</li>
        <li><b>Change it.</b> Edit the words on screen, pick another scene type, or turn the avatar on or off. None of this uses an AI.</li>
        <li><b>Click "Update".</b> Only that scene is built again, in seconds, and its new picture appears. To have the AI redo a scene, type what you want under "Ask the AI" (you see the price first).</li>
        <li><b>Something else?</b> The spoken words: the Script tab. The voice or the music: the Voice and music tab. The avatar's place and size: the Avatar tab. Then come back here.</li>
      </ol>
    </details>
    {/if}

    {#if job === "build-video"}<Progress command="build-video" project={dir} label={step || "Building the preview"} />{/if}
    {#if error}<ErrorBox message={error} context={{ step: "review" }} />{:else if gate?.state === "failed" && gate.error}<ErrorBox message={`Last attempt failed: ${gate.error}`} context={{ step: "review" }} />{/if}
    {#if changes > 0}<p class="changes">You changed {changes} scene{changes > 1 ? "s" : ""}. Click "Update the preview" to see {changes > 1 ? "them" : "it"}.</p>{/if}

    {#if free && built && !recorded}
      <div class="visual" class:warn={free.problems.length > 0}>
        {#if free.problems.length}
          <p><b>Free check:</b> {new Set(free.problems.map((p) => p.scene)).size} of {free.checked} pictures need a look.</p>
          <ul class="problems">
            {#each free.problems as p (`${p.scene}/${p.kind}`)}
              <li>Scene {p.scene}: {p.problem}. {#if stills[p.scene - 1]}<button type="button" class="link" disabled={locked} onclick={() => openScene(p.scene - 1)}>Edit scene {p.scene}</button>{/if}</li>
            {/each}
          </ul>
        {:else}
          <p><b>Free check:</b> no cut text, no text off the picture, no empty picture in {free.checked} pictures. No AI was used.</p>
        {/if}
      </div>
    {/if}
    {#if job === "visual-check"}<Progress command="visual-check" project={dir} label={step || "The AI is looking at the scenes"} />{/if}
    {#if visual && built}
      <div class="visual">
        {#if visual.stopped}<p><b>The AI picture check stopped early:</b> {visual.stopped}. The pictures it did not reach stay as built.</p>{/if}
        <p><b>AI picture check:</b> {visual.passed} of {visual.checked} scenes fit what is said and read well{visual.passedFirst !== visual.passed ? ` (${visual.passedFirst} at the first look)` : ""}. Checked by {visual.by ?? visual.model}.</p>
        {#if visual.swaps.length}
          <ul>
            {#each visual.swaps as w (w.scene)}<li>Scene {w.scene}: swapped from {w.from} to {w.to}, because {w.problem}{w.nowFits ? "" : " (still not ideal)"}.</li>{/each}
          </ul>
        {/if}
        {#if visual.stillFailing.length}
          <p class="hint">Look at these yourself: {visual.stillFailing.map((x) => `scene ${x.scene} (${x.problem}${x.note ? `; ${x.note}` : ""})`).join(", ")}.</p>
        {/if}
      </div>
    {:else if built && !locked && !recorded && freeOnly}
      <p class="hint">Free only is on, so the AI does not check the pictures. The free check above still runs.</p>
    {:else if built && !locked && !recorded}
      <p class="hint">Optional: <button type="button" class="link" onclick={visualCheck}>let the AI check every picture</button> against what is said (paid, you see the price first, it stops after 5 minutes).</p>
    {/if}

    {#if stills.length}
      <div class="stills" bind:this={grid}>
        {#each stills as s, i (s.file)}
          <div class="still" class:on={open === i} class:tall={vertical} class:flag={free?.problems.some((p) => p.scene === s.scene)}>
            <button type="button" class="pic" onclick={() => openScene(i)} title="Scene {s.scene} at {clock(s.at)}: click to open">
              <img src={src(s.file)} alt="Scene {s.scene}" loading="lazy" />
            </button>
            <div class="cap">
              <span>Scene {s.scene} · {clock(s.at)}</span>
              {#if !recorded}<button type="button" class="edit" disabled={locked} onclick={() => openScene(i)}>Edit</button>{/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}

    {#if recipe}<BrollReview {app} {dir} {changed} {locked} />{/if}

    <div class="actionbar">
      {#if approved && !changes}
        <span class="say"><b>Approved.</b> {rendering ? `The video is rendering on ${recorded ? 3 : 6}. Your video.` : `Next: ${recorded ? 3 : 6}. Your video.`}</span>
        <Advanced><button type="button" disabled={locked} onclick={() => build()}>Build again</button></Advanced>
        <button type="button" class="primary" onclick={() => goto("video")}>Go to Your video</button>
      {:else if changes > 0 || (edited && stills.length > 0)}
        <span class="say">Your changes are saved. The preview shows them after the update.</span>
        <button type="button" class="primary" disabled={locked} onclick={() => build()}>Update the preview</button>
      {:else if built}
        <span class="say">Look at every picture: a wrong word, a scene that does not fit? Edit it, or approve, and the render starts.</span>
        <Advanced><button type="button" disabled={locked} onclick={() => build()}>Build again</button></Advanced>
        <button type="button" class="primary" disabled={locked} onclick={approveAndRender}>Approve and render</button>
      {:else}
        <span class="say">Building and checking takes about a minute.</span>
        <button type="button" class="primary" disabled={locked} onclick={() => build()}>Build the preview (Recommended)</button>
      {/if}
    </div>
  {/if}
</section>

{#if open !== null && stills[open]}
  <div class="lightbox" role="dialog" aria-modal="true" aria-label="Scene {stills[open].scene}">
    <button type="button" class="backdrop" aria-label="Close" onclick={() => (open = null)}></button>
    <div class="sheet">
      <figure>
        <img src={src(stills[open].file)} alt="Scene {stills[open].scene}" />
        <figcaption>
          <button type="button" disabled={open === 0} onclick={() => (open = Math.max(0, (open ?? 0) - 1))}>Previous</button>
          <span>Scene {stills[open].scene} of {stills.length} · {clock(stills[open].at)}</span>
          <button type="button" disabled={open === stills.length - 1} onclick={() => (open = Math.min(stills.length - 1, (open ?? 0) + 1))}>Next</button>
        </figcaption>
      </figure>
      <aside>
        <div class="ahead"><b>Scene {stills[open].scene}</b><button type="button" class="ghost" onclick={() => (open = null)}>Close</button></div>
        {#if recorded}
          {#if openRow}<p class="said">"{openRow.said}"</p>{/if}
          <p class="hint">What is said and what is on screen change on 1. Recording.</p>
        {:else if openRow}
          <p class="said">"{openRow.said}"</p>
          <p class="hint">{openRow.label}{openRow.roleLabel ? `, ${openRow.roleLabel}` : ""}</p>
          {#if openRow.call}
            <p class="hint">This is the comment call {openRow.call.keyword}: it always shows the keyword. Its words come from the script.</p>
          {:else if info}
            {#if info.fields.length}
              <span class="label">Words on screen</span>
              {#each info.fields as f (f.id)}
                <label class="small" for={`w-${f.id}`}>{f.label}</label>
                <input id={`w-${f.id}`} bind:value={words[f.id]} disabled={locked} />
              {/each}
            {:else}
              <p class="hint">On screen: {openRow.shows}</p>
            {/if}
            {#if info.types.length}
              <label class="label" for="type">Scene type</label>
              <select id="type" bind:value={type} disabled={locked}>
                <option value="">Keep: {openRow.label}</option>
                {#each info.types as t (t.template)}<option value={t.template} disabled={!t.free}>{t.label}{t.free ? "" : " (needs words this sentence does not say)"}</option>{/each}
              </select>
            {:else if openRow.alternatives.length}
              <label class="label" for="swapto">Another scene of this kind (the AI fills it in, you see the price first)</label>
              <select id="swapto" value="" disabled={locked} onchange={(e) => { const v = (e.currentTarget as HTMLSelectElement).value; if (v) swap(v); }}>
                <option value="">Pick one...</option>
                {#each openRow.alternatives as a}<option value={a.component}>{a.label}</option>{/each}
              </select>
            {/if}
            {#if info.avatar.length}
              <label class="check"><input type="checkbox" bind:checked={avatarOn} disabled={locked} /> The avatar is on in this scene</label>
            {/if}
            <div class="row end">
              <button type="button" class="primary" disabled={locked || !panelChanged} onclick={update}>Update</button>
            </div>
            <p class="hint">Builds only this scene again, in seconds. No AI.</p>
            <label class="label" for="wish">Ask the AI (optional)</label>
            <textarea id="wish" rows="3" bind:value={wish} disabled={locked} placeholder="In your own words, for example: make this a list of the three steps"></textarea>
            <div class="row end">
              <button type="button" disabled={locked || !wish.trim()} onclick={askChange}>Ask the AI</button>
            </div>
            <p class="hint">One small AI call, its price first. The scene changes; the words that are spoken stay.</p>
          {:else}
            <p class="hint">Opening the scene...</p>
          {/if}
          {#if job === "refill-scene" || job === "edit-scene" || job === "build-video"}<p class="hint">{step || "Working on it..."}</p>{/if}
          {#if panelNote}<p class="note">{panelNote}</p>{/if}
        {:else}
          <p class="hint">This picture is not a scene of the table: a CTA segment, your footage or the end screen.</p>
        {/if}
      </aside>
    </div>
  </div>
{/if}

<style>
  .run-notes { background: var(--warning-surface); color: var(--warning-text); margin-bottom: 8px; }
  .run-notes h3 { margin: 0 0 4px; font-size: 14px; }
  .run-notes ul { margin: 0; padding-left: 18px; font-size: 13px; }
  h2 { margin: 0 0 4px; font-size: 17px; }
  .lead { margin: 0 0 12px; }
  .guide { background: var(--muted); border-radius: 8px; padding: 8px 14px; font-size: 14px; }
  .guide summary { cursor: pointer; font-weight: 600; }
  .guide ol { margin: 8px 0 4px; padding-left: 20px; display: grid; gap: 4px; }
  .changes { margin: 10px 0 0; padding: 8px 12px; border-radius: 8px; background: var(--warning-surface); color: var(--warning-text); font-size: 14px; }
  .visual { margin: 10px 0 0; padding: 8px 12px; border-radius: 8px; background: var(--surface-2, #f4f4f4); font-size: 14px; }
  .visual ul { margin: 6px 0 0 18px; padding: 0; }
  .stills { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 12px; scroll-margin-top: 10px; }
  .still { display: grid; gap: 4px; padding: 4px; min-height: 0; border-radius: 8px; background: var(--muted); text-align: left; font-size: 12px; font-weight: 400; border: 2px solid transparent; }
  .still.on { border-color: var(--primary); }
  .still.flag { border-color: var(--warning-text); }
  .still .pic { padding: 0; min-height: 0; border: 0; background: none; cursor: pointer; }
  .still .cap { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
  .still .edit { padding: 2px 10px; min-height: 0; font-size: 12px; }
  .still img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 6px; display: block; }
  .visual.warn { background: var(--warning-surface); color: var(--warning-text); }
  .problems { margin: 6px 0 0 18px; padding: 0; }
  .small { font-size: 12px; color: var(--muted-foreground); }
  .check { display: flex; gap: 6px; align-items: center; font-size: 13px; margin-top: 6px; }
  .still.tall img { aspect-ratio: 9 / 16; object-fit: contain; background: #000; }
  .lightbox { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; }
  .backdrop { position: absolute; inset: 0; background: rgb(0 0 0 / 0.75); border: 0; border-radius: 0; cursor: zoom-out; }
  .sheet { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 12px; width: min(96vw, 1300px); max-height: 94vh; min-width: 0; }
  figure { margin: 0; display: grid; gap: 8px; align-content: center; }
  figure img { width: 100%; max-height: 80vh; object-fit: contain; border-radius: 8px; }
  figcaption { display: flex; gap: 8px; align-items: center; justify-content: center; color: white; }
  aside { background: var(--surface); border-radius: 10px; padding: 12px 14px; overflow: auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; align-content: start; min-width: 0; }
  aside textarea, aside select, aside input:not([type="checkbox"]) { width: 100%; min-width: 0; }
  .ahead { display: flex; justify-content: space-between; align-items: center; }
  .said { margin: 0; font-style: italic; }
  .row { display: flex; gap: 6px; }
  .end { justify-content: flex-end; }
  .label { font-weight: 600; font-size: 13px; margin-top: 6px; }
  .note { margin: 0; font-size: 13px; color: var(--success); }
  .hint { color: var(--muted-foreground); font-size: 13px; margin: 0; }
  @media (max-width: 900px) { .sheet { grid-template-columns: 1fr; overflow: auto; } }
</style>
