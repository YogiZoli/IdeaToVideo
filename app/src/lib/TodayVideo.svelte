<script lang="ts">
  // Today's video, on top of Today (DECISIONS 173, 202): the one video to go on with, and the
  // step it is at. One line and one button. Nothing here starts a step. With no video waiting, a
  // fresh Identity is led to its recipe first, as nothing can be made without one; otherwise one
  // line says where the next video comes from. Phase 11 item 2 puts its next step here.
  import { ofThisApp } from "./split";
  import { onMount } from "svelte";
  import type { AppState, ProjectSummary } from "./api";
  import { runner } from "./api";
  import { nextVideo } from "./tabs";
  import { EDITOR } from "./pages";

  let { app, openProject, videos, goto = () => {}, label = "Today's video" }: { app: AppState; openProject: (dir: string) => void; videos: () => void; goto?: (id: string) => void; label?: string } = $props();

  let list = $state<ProjectSummary[] | null>(null);
  // null: not looked yet; RecCut has no recipe to set
  let hasRecipe = $state<boolean | null>(null);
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
  });
  const next = $derived(list ? nextVideo(list, !!app.keys["heygen"]) : null);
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
{:else if next}
  <div class="wrap">
    <section class="card today">
      <div class="text">
        <span class="label">{label}</span>
        <h1 title={next.video.title}>{next.video.title}</h1>
        <p class="hint">Next step: {next.step}.{#if next.others} <button type="button" class="link" onclick={videos}>{next.others} more not finished</button>{/if}</p>
      </div>
      <button type="button" class="primary big" onclick={() => openProject(next!.video.dir)}>Go on with it</button>
    </section>
  </div>
{:else if list && !EDITOR}
  <div class="wrap">
    <section class="card today quiet">
      <div class="text">
        <span class="label">{label}</span>
        <p class="hint">No video waits for you. Plan the next ones on <button type="button" class="link" onclick={() => goto("research")}>Playlist, Keyword Research</button>, or make a single video below.</p>
      </div>
    </section>
  </div>
{/if}

<style>
  .wrap { padding: 24px 24px 0; max-width: 900px; margin: 0 auto; }
  .today { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-width: 2px; }
  .today.quiet { border-width: 1px; }
  .text { display: grid; gap: 2px; min-width: 0; }
  .label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted-foreground); }
  h1 { margin: 0; font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .big { flex: none; font-size: 16px; padding: 10px 22px; }
  .hint { margin: 0; font-size: 13px; color: var(--muted-foreground); }
  .link { border: none; background: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: inherit; font-family: inherit; min-height: 0; }
</style>
