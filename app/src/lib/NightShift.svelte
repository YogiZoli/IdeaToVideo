<script lang="ts">
  // Today, Night shift (DECISIONS 182, 217): every video whose script you approved is ticked, 16:9
  // and 9:16 alike; the others are greyed with the reason. The card says before Start how many run,
  // how long that takes (each video's own length), what waits for a script approval and what it can
  // cost. In the morning the same card lists what is ready, what waits for you, what failed and what
  // was skipped. The run itself is in night.svelte.ts, so it goes on whatever is on screen.
  import { ask } from "@tauri-apps/plugin-dialog";
  import type { AppState } from "./api";
  import type { TabId } from "./tabs";
  import { runner, errorText } from "./api";
  import { ONE_VIDEO } from "./edition";
  import ErrorBox from "./ErrorBox.svelte";
  import { night, startNight, stopNight, clearNight, goOnNight, loadNight } from "./night.svelte";
  import { counts, defaultPicks, formatWord, morningLine, nightPlan, planLines, skippedLine, STATUS_WORD, timeWord, workOf, type NightGroup, type NightItem } from "./night";

  let { app, openProject, openVideoAt }: { app: AppState; openProject: (dir: string) => void; openVideoAt?: (dir: string, tab: TabId) => void } = $props();
  const openAt = (dir: string, page?: NightItem["page"]) => (page && page !== "video" && openVideoAt ? openVideoAt(dir, page as TabId) : openProject(dir));

  let groups = $state<NightGroup[] | null>(null);
  let picked = $state<Record<string, boolean>>({});
  let error = $state("");

  async function load() {
    error = "";
    try {
      await loadNight(app);
      groups = (await runner<{ groups: NightGroup[] }>("night-candidates", { projectsDir: app.projectsDir })).groups;
      // every video whose script you approved is ticked; the others can never be
      picked = defaultPicks(groups);
    } catch (e) {
      error = errorText(e);
      groups = [];
    }
  }
  $effect(() => {
    if (app.identity?.id) load();
  });
  // the list comes back fresh when a shift ends
  let was = false;
  $effect(() => {
    const now = night.running;
    if (was && !now) load();
    was = now;
  });

  const plan = $derived(nightPlan(groups ?? [], picked));
  const chosen = $derived(plan.run);
  const ready = (g: NightGroup) => g.videos.filter((v) => v.approved);
  const allOf = (g: NightGroup) => ready(g).length > 0 && ready(g).every((v) => picked[v.dir]);
  function toggleGroup(g: NightGroup) {
    const on = !allOf(g);
    picked = { ...picked, ...Object.fromEntries(ready(g).map((v) => [v.dir, on])) };
  }
  const lengthOf = (seconds?: number) => (seconds ? timeWord(seconds) : "length not known");
  const shift = $derived(night.shift);
  const c = $derived(shift ? counts(shift) : null);
  const current = $derived(shift?.items.find((i) => i.status === "running") ?? null);

  async function start() {
    const videos = chosen.map((v) => ({ dir: v.dir, title: v.title, format: v.format, seconds: v.seconds }));
    const skipped = plan.unapproved.map((v) => ({ dir: v.dir, title: v.title, reason: v.reason ?? null }));
    const ok = await ask(
      `${planLines(plan).join("\n")}\n\nOne at a time, each to the finished MP4. Your AI key may also be used for the scene plans. It publishes nothing and sends nothing.\n\nKeep the app open and the computer plugged in, with the lid open. Go on?`,
      { title: "Start the night shift", kind: "info" },
    );
    if (!ok) return;
    picked = {};
    startNight(app, videos, skipped);
  }
  const skippedNow = $derived(shift ? [...shift.items.filter((i) => i.skipped), ...(shift.skipped ?? []).map((v) => ({ ...v, status: "waiting" as const, reason: v.reason ?? undefined, page: "script" as const, skipped: true }))] : []);
  const madeItems = $derived(shift ? shift.items.filter((i) => !i.skipped) : []);
  const buttonOf = (i: NightItem) => (i.status === "ready" ? "Watch" : i.page === "script" ? "Approve the script" : "Open");
</script>

<div class="wrap">
  <section class="card">
    <h2>Night shift</h2>
    <p class="hint">Make many videos while you sleep: pick them, press Start, and in the morning they are ready to watch.</p>
    {#if error}<ErrorBox message={error} context={{ step: "night-shift" }} />{/if}

    {#if shift}
      {#if night.running}
        <div class="now" role="status">
          <span><b>{c!.done + 1} of {c!.total}:</b> {current?.title ?? ""}{night.step ? `. ${night.step}...` : ""}</span>
          <button type="button" disabled={night.stopping} onclick={stopNight}>{night.stopping ? "Stopping..." : "Stop"}</button>
        </div>
      {:else}
        <p class="line"><b>{shift.state === "stopped" ? "Stopped" : "Last night"}:</b> {morningLine(shift)}</p>
      {/if}
      <ul class="items">
        {#each madeItems as i (i.dir)}
          <li>
            <span class="state {i.status}">{STATUS_WORD[i.status]}</span>
            <span class="what"><b>{i.title}</b>{#if i.format}<span class="hint">{formatWord(i.format)}{i.seconds ? `, ${timeWord(i.seconds)}` : ""}</span>{/if}{#if i.reason}<span class="hint">{i.reason}</span>{/if}</span>
            <button type="button" class="ghost" onclick={() => openAt(i.dir, i.page)}>{buttonOf(i)}</button>
          </li>
        {/each}
      </ul>
      {#if skippedNow.length}
        <details class="skipped" open={skippedNow.length <= 3}>
          <summary>{skippedLine(shift)}</summary>
          <ul class="items">
            {#each skippedNow as i (i.dir)}
              <li>
                <span class="state waiting">Waits for you</span>
                <span class="what"><b>{i.title}</b><span class="hint">{i.reason ?? "Approve the script."}</span></span>
                <button type="button" class="ghost" onclick={() => openAt(i.dir, "script")}>Approve the script</button>
              </li>
            {/each}
          </ul>
        </details>
      {/if}
      {#if !night.running}
        <div class="acts">
          {#if c!.left}<button type="button" class="primary" onclick={() => goOnNight(app)}>Go on with the rest</button>{/if}
          <button type="button" class="ghost" onclick={() => clearNight(app)}>Clear this list</button>
        </div>
      {/if}
    {/if}

    {#if !night.running}
      {#if groups === null}
        <p class="hint">Loading...</p>
      {:else if !groups.length}
        <p class="hint">Every {ONE_VIDEO} is finished. Make a week batch or a playlist first, then they show up here.</p>
      {:else}
        <p class="hint">Only a video whose script you approved yourself can run at night. The night shift never writes a script.</p>
        {#each groups as g (g.key)}
          <div class="group">
            <label class="ghead"><input type="checkbox" checked={allOf(g)} disabled={!ready(g).length} onchange={() => toggleGroup(g)} /> <b>{g.title}</b> <span class="hint">{g.videos.length} {g.videos.length === 1 ? "video" : "videos"}</span></label>
            <div class="vids">
              {#each g.videos as v (v.dir)}
                {#if v.approved}
                  <label><input type="checkbox" bind:checked={picked[v.dir]} /> <span class="t">{v.title}</span> <span class="hint">{formatWord(v.format)}, {lengthOf(v.seconds)}. About {timeWord(workOf(v))} to make{v.avatar ? ". The avatar waits for the morning" : ""}.</span></label>
                {:else}
                  <div class="off"><input type="checkbox" checked={false} disabled aria-label="Cannot be ticked. {v.reason ?? 'Its script is not approved by you yet.'}" /> <span class="t">{v.title}</span> <span class="hint">{formatWord(v.format)}, {lengthOf(v.seconds)}. {v.reason ?? "Its script is not approved by you yet."}</span> <button type="button" class="link" onclick={() => openAt(v.dir, "script")}>Approve the script</button></div>
                {/if}
              {/each}
            </div>
          </div>
        {/each}
        <div class="plan" role="status">
          {#each planLines(plan) as line}<p>{line}</p>{/each}
        </div>
        <div class="acts">
          <button type="button" class="primary" disabled={!chosen.length} onclick={start}>{chosen.length ? `Start the night shift: ${chosen.length} ${chosen.length === 1 ? "video" : "videos"}` : "Start the night shift"}</button>
        </div>
      {/if}
    {/if}
  </section>
</div>

<style>
  .wrap { padding: 0 24px 24px; max-width: 900px; margin: 0 auto; }
  h2 { margin: 0; font-size: 17px; }
  .hint { font-size: 13px; color: var(--muted-foreground); margin: 6px 0 0; }
  .now { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 12px; padding: 10px 12px; border-radius: 8px; background: var(--primary-surface); font-size: 14px; }
  .line { margin: 12px 0 0; font-size: 14px; }
  .items { list-style: none; margin: 10px 0 0; padding: 0; display: grid; }
  .items li { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid var(--border); }
  .state { justify-self: start; font-size: 12px; font-weight: 600; padding: 2px 10px; border-radius: 99px; background: var(--muted); color: var(--muted-foreground); }
  .state.ready { background: var(--success-surface); color: var(--success); }
  .state.waiting { background: var(--warning-surface); color: var(--warning-text); }
  .state.failed { background: var(--danger-surface); color: var(--danger-text); }
  .state.running { background: var(--primary-surface); color: var(--primary-surface-foreground); }
  .what { display: grid; gap: 2px; min-width: 0; }
  .what .hint { margin: 0; }
  .group { margin-top: 14px; }
  .ghead { display: flex; gap: 8px; align-items: center; font-size: 14px; }
  .ghead .hint { margin: 0; }
  .vids { display: grid; gap: 4px; margin: 6px 0 0 24px; }
  .vids label, .vids .off { display: flex; gap: 8px; align-items: center; font-size: 14px; min-width: 0; }
  .vids .hint { margin: 0; flex: 1 1 auto; min-width: 0; }
  .vids .t { flex: 0 1 auto; max-width: 45%; }
  .off { color: var(--muted-foreground); }
  .off .t { opacity: 0.7; }
  .link { background: none; border: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; flex: none; }
  .plan { margin-top: 14px; padding: 10px 12px; border-radius: 8px; background: var(--muted); font-size: 14px; display: grid; gap: 4px; }
  .plan p { margin: 0; }
  .skipped { margin-top: 12px; }
  .skipped summary { cursor: pointer; font-size: 14px; }
  .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .acts { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
</style>
