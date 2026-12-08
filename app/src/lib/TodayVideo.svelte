<script lang="ts">
  // Today's video, on top of Today (DECISIONS 173, 202, 203): the one video to go on with, which
  // playlist and lesson it is, and its next step (write the script, approve it, voice, scenes, render,
  // publish), with one button that opens the video on that step. With nothing to do: "Nothing
  // planned", a playlist recommended, one video now just as easy. A fresh Identity is led to its
  // recipe first, as nothing can be made without one. RecCut keeps its own line (tabs.ts nextVideo).
  import { ofThisApp } from "./split";
  import { onMount } from "svelte";
  import type { AppState, ProjectSummary } from "./api";
  import { runner, playlistGuide } from "./api";
  import { nextVideo, type TabId } from "./tabs";
  import { pickNext, lessonLine, stepSentence, stepButton, goalLine } from "./nextStep";
  import { EDITOR } from "./pages";

  let { app, openProject, openVideoAt = (d) => openProject(d), videos, goto = () => {}, label = "Today's video" }: { app: AppState; openProject: (dir: string) => void; openVideoAt?: (dir: string, tab: TabId) => void; videos: () => void; goto?: (id: string) => void; label?: string } = $props();

  let list = $state<ProjectSummary[] | null>(null);
  // null: not looked yet; RecCut has no recipe to set
  let hasRecipe = $state<boolean | null>(null);
  // is there keyword research to plan from? Then "Plan a playlist" opens the Planner, else Keyword Research
  let hasResearch = $state(false);
  // the Identity's goal (DECISIONS 207): undefined while it loads, null when there is none
  let goal = $state<unknown>(undefined);
  onMount(async () => {
    try {
      list = (await runner<{ projects: ProjectSummary[] }>("list-projects", { projectsDir: app.projectsDir })).projects.filter(ofThisApp);
    } catch {
      list = [];
    }
    if (EDITOR) return;
    try {
      hasRecipe = (await runner<{ saved: boolean }>("channel-state", { projectsDir: app.projectsDir, identity: app.identity })).saved;
    } catch {
      hasRecipe = null;
    }
    hasResearch = !!(await playlistGuide(app.projectsDir).catch(() => null))?.research;
    try {
      goal = (await runner<{ goal: unknown }>("goal-state", { channel: app.config?.channel ?? null })).goal ?? null;
    } catch {
      goal = undefined; // unknown: say nothing
    }
  });
  const goalNote = $derived(goalLine(goal, EDITOR));
  const heygen = $derived(!!app.keys["heygen"]);
  // RecCut: the step label of its tabs, as before
  const old = $derived(EDITOR && list ? nextVideo(list, heygen) : null);
  const pick = $derived(!EDITOR && list ? pickNext(list, heygen) : null);

  // "make one video now": the folded card below on Today, opened and in view
  function single() {
    const el = document.getElementById("sec-single");
    if (el instanceof HTMLDetailsElement) el.open = true;
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
    else goto("single");
  }
</script>

{#if hasRecipe === false}
  <div class="wrap">
    <section class="card today" id="sec-start">
      <div class="text">
        <span class="label">Start here</span>
        <h1>Set the recipe of {app.identity?.name}</h1>
        <p class="hint">The recipe says how every video of this Identity is made: style, voice, length. Set it once, then every video starts from it.</p>
      </div>
      <button type="button" class="primary big" onclick={() => goto("recipe")}>Set the recipe</button>
    </section>
  </div>
{:else if pick}
  <div class="wrap">
    <section class="card today">
      <div class="text">
        <span class="label">{label}{pick.video.series ? `: ${lessonLine(pick.video.series)}` : ""}</span>
        <h1 title={pick.video.title}>{pick.video.title}</h1>
        <p class="hint">Next step: {stepSentence(pick.step, pick.video.series)}. {#if pick.others}<button type="button" class="link" onclick={videos}>{pick.others} more {pick.others === 1 ? "video has" : "videos have"} a step left</button>{/if}</p>
      </div>
      <button type="button" class="primary big" onclick={() => openVideoAt(pick!.video.dir, pick!.step.tab)}>{stepButton(pick.step, pick.video.series)}</button>
    </section>
  </div>
{:else if old}
  <div class="wrap">
    <section class="card today">
      <div class="text">
        <span class="label">{label}</span>
        <h1 title={old.video.title}>{old.video.title}</h1>
        <p class="hint">Next step: {old.step}.{#if old.others} <button type="button" class="link" onclick={videos}>{old.others} more not finished</button>{/if}</p>
      </div>
      <button type="button" class="primary big" onclick={() => openProject(old!.video.dir)}>Go on with it</button>
    </section>
  </div>
{:else if list && !EDITOR}
  <div class="wrap">
    <section class="card today" id="sec-nothing">
      <div class="text">
        <span class="label">{label}</span>
        <h1>Nothing planned</h1>
        <p class="hint">Plan a playlist (recommended): the app then lines up one video a day. Or <button type="button" class="link" onclick={single}>make one video now</button>.</p>
      </div>
      <button type="button" class="primary big" onclick={() => goto(hasResearch ? "planner" : "research")}>Plan a playlist</button>
    </section>
  </div>
{/if}
{#if goalNote}
  <p class="wrap quiet" id="sec-goal-line"><button type="button" class="link" onclick={() => goto("goal")}>{goalNote}</button>: what every video asks the viewer to do, with its link.</p>
{/if}

<style>
  .wrap { padding: 24px 24px 0; max-width: 900px; margin: 0 auto; }
  .today { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-width: 2px; }
  .text { display: grid; gap: 2px; min-width: 0; }
  .label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted-foreground); }
  h1 { margin: 0; font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .big { flex: none; font-size: 16px; padding: 10px 22px; }
  .quiet { margin: 0 auto; padding-top: 10px; font-size: 13px; color: var(--muted-foreground); }
  .hint { margin: 0; font-size: 13px; color: var(--muted-foreground); }
  .link { border: none; background: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: inherit; font-family: inherit; min-height: 0; }
</style>
