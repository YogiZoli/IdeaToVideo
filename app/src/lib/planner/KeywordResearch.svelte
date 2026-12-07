<script lang="ts">
  // Playlist, Keyword Research (DECISIONS 175): the first step of a playlist. Topics in, one per
  // line, real search data out, from vidIQ with the user's own key. The result stays in the
  // Identity's folder, so the Playlist Planner on the next page reads it (runner/planner/index.mjs).
  // Asks first: it uses vidIQ credits. For one video the same data is on its Research tab (KeywordIdeas).
  // Phase 11 item 2 (DECISIONS 203): the "where am I" line on top, a first timer's explanation, the
  // Traffic Card's seeds with one button, the cost before pressing, and one next button at the end.
  import { onMount } from "svelte";
  import { ask } from "@tauri-apps/plugin-dialog";
  import type { AppState } from "../api";
  import { runner, errorText } from "../api";
  import { log } from "../logger";
  import ErrorBox from "../ErrorBox.svelte";
  import Progress from "../Progress.svelte";
  import PlaylistGuide from "./PlaylistGuide.svelte";
  import NextCard from "./NextCard.svelte";
  import { playlistGuide } from "../api";
  import type { Guide } from "../nextStep";

  let { app, goto }: { app: AppState; goto: (id: string) => void } = $props();

  // vidIQ's price of one research call, as its tool says (DECISIONS 183): about 5 credits
  const CREDITS_PER_SEED = 5;

  type Kw = { keyword: string; volume: number | null; competition: number | null; score: number | null; seed?: string };
  type Saved = { seeds: string[]; keywords: Kw[]; failed: string[]; creditsUsed: number | null; at: string | null };

  const hasKey = $derived(!!app.keys["vidiq"]);
  let seedsText = $state("");
  let saved = $state<Saved | null>(null);
  let busy = $state("");
  let error = $state("");
  let note = $state("");
  // the Traffic Card's seeds (the YouTube Channel wizard's searches and keywords), when there is a card
  let cardSeeds = $state<string[]>([]);
  let hasCard = $state<boolean | null>(null);
  let guide = $state<Guide | null>(null);

  onMount(async () => {
    try {
      const r = await runner<{ card: unknown | null; seeds: string[]; research: Saved | null }>("planner-start", { answers: {}, channel: app.config?.channel ?? {}, language: app.config?.channel.contentLanguage ?? "en" });
      saved = r.research;
      hasCard = !!r.card;
      cardSeeds = r.card ? r.seeds.slice(0, 20) : [];
      // what was searched last, else the Traffic Card's keywords
      seedsText = (r.research?.seeds?.length ? r.research.seeds : r.seeds).join("\n");
    } catch (e) {
      error = errorText(e);
    }
    guide = await playlistGuide(app.projectsDir).catch(() => null);
  });

  const seeds = $derived(seedsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 20));

  async function research() {
    error = "";
    note = "";
    busy = "Checking your vidIQ credits...";
    try {
      const { credits } = await runner<{ credits: number | null }>("planner-balance", { service: "vidiq" });
      busy = "";
      const ok = await ask(`vidIQ keyword research for ${seeds.length} ${seeds.length === 1 ? "topic" : "topics"}: ${seeds.length} ${seeds.length === 1 ? "call" : "calls"}. It uses vidIQ credits from your plan${credits === null ? "" : `; you have ${credits} now`}. No AI tokens. Go on?`, { title: "Keyword research", kind: "info" });
      if (!ok) return;
      busy = "vidIQ is researching the keywords...";
      const r = await runner<{ keywords: Kw[]; failed: string[]; creditsUsed: number | null }>("planner-research", { service: "vidiq", seeds });
      saved = { seeds, keywords: r.keywords, failed: r.failed, creditsUsed: r.creditsUsed, at: new Date().toISOString() };
      note = `${r.keywords.length} keywords found${r.creditsUsed === null ? "" : `, ${r.creditsUsed} vidIQ credits used`}.${r.failed.length ? ` No data for: ${r.failed.map((f) => f.split(":")[0]).join(", ")}.` : ""}`;
      if (guide) guide = { ...guide, research: { keywords: r.keywords.length, at: saved.at } };
      log("planner_research", { seeds: seeds.length, keywords: r.keywords.length, credits: r.creditsUsed });
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = "";
    }
  }
</script>

<PlaylistGuide {guide} page="research" {goto} />

<details class="card how" open={saved === null}>
  <summary><b>New to this? How Keyword Research works</b></summary>
  <p><b>A seed</b> is a few words someone types into YouTube search, like "sourdough for beginners". vidIQ looks up each seed and brings back the real searches around it.</p>
  <p><b>Good seeds</b> come from the Traffic Card of the YouTube Channel wizard (Identity, YouTube Channel), from the words your viewers use, and from the questions they ask you.</p>
  <p><b>How many:</b> 5 to 10 seeds is a good start, 20 at most.</p>
  <p><b>What it costs:</b> one vidIQ call per seed, about {CREDITS_PER_SEED} credits each. Before anything is spent, you see how many credits you have and say yes. No AI tokens.</p>
  <p><b>Reading the result:</b> <i>Monthly searches</i> is how often people search it in a month: more means more people can find you. <i>Competition</i> is how many videos already go after it, 0 to 100: lower is easier to win. <i>Score</i> is vidIQ's mix of both, 0 to 100: higher is better, start with those.</p>
</details>

<section class="card">
  <p class="hint">Write one seed per line, at most 20. The result stays here for {app.identity?.name}, and the Playlist Planner builds its plan from it.</p>
  {#if cardSeeds.length}
    <div class="acts"><button type="button" disabled={!!busy} onclick={() => (seedsText = cardSeeds.join("\n"))}>Use the seeds of my Traffic Card ({cardSeeds.length})</button></div>
  {:else if hasCard === false}
    <p class="hint">Good seeds are ready once you have a Traffic Card: <button type="button" class="link" onclick={() => goto("channel")}>make it on Identity, YouTube Channel</button>. Or type your own.</p>
  {/if}
  <textarea rows="5" bind:value={seedsText} aria-label="Seeds to research" placeholder="sourdough for beginners" spellcheck="false"></textarea>
  {#if !hasKey}<p class="hint">This needs your vidIQ key. <button type="button" class="link" onclick={() => goto("connections")}>Add it in Settings, Connections</button></p>{/if}
  {#if seeds.length}<p class="hint">{seeds.length} {seeds.length === 1 ? "seed" : "seeds"}: {seeds.length} vidIQ {seeds.length === 1 ? "call" : "calls"}, about {seeds.length * CREDITS_PER_SEED} credits. You see your credits before anything is spent.</p>{/if}
  <div class="acts"><button type="button" class:primary={!saved} disabled={!!busy || !hasKey || !seeds.length} onclick={research}>{saved ? `Research again with ${seeds.length}` : `Research ${seeds.length} with vidIQ`}</button></div>
  {#if busy}<p class="hint">{busy}</p>{/if}
  {#if busy.startsWith("vidIQ")}<Progress command="planner-research" label="vidIQ is researching the keywords" reveal={false} />{/if}
  {#if note}<p class="good">{note}</p>{/if}
  {#if error}<ErrorBox message={error} context={{ step: "keyword-research" }} />{/if}
</section>

{#if saved}
  <section class="card">
    <div class="head">
      <h2>{saved.keywords.length} keywords{saved.at ? `, ${new Date(saved.at).toLocaleDateString()}` : ""}</h2>
    </div>
    <div class="box">
      <table>
        <thead><tr><th>Keyword</th><th>Monthly searches</th><th>Competition</th><th>Score</th></tr></thead>
        <tbody>
          {#each saved.keywords as k (k.keyword)}
            <tr>
              <td>{k.keyword}</td>
              <td>{k.volume?.toLocaleString("en-US") ?? ""}</td>
              <td>{k.competition ?? ""}</td>
              <td>{k.score ?? ""}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="hint">More monthly searches: more people can find you. Lower competition: easier to win. Higher score: better, start there.</p>
  </section>
  <NextCard text={`${saved.keywords.length} keywords saved for ${app.identity?.name}. Next: plan a playlist from them.`} button="Plan a playlist" go={() => goto("planner")} />
{/if}

<style>
  textarea { width: 100%; box-sizing: border-box; margin-top: 8px; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 8px; }
  h2 { margin: 0; font-size: 17px; }
  .acts { display: flex; gap: 6px; margin: 8px 0; flex-wrap: wrap; }
  .box { max-height: 420px; overflow: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 6px; }
  th { text-align: left; color: var(--muted-foreground); font-weight: 600; padding: 4px; border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--surface); }
  td { padding: 4px; border-bottom: 1px solid var(--border); }
  .hint { color: var(--muted-foreground); font-size: 13px; margin: 4px 0; }
  .good { color: var(--success); font-size: 13px; margin: 4px 0; }
  .how p { margin: 6px 0; font-size: 14px; }
  .how summary { cursor: pointer; }
  .link { border: none; background: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: inherit; font-family: inherit; min-height: 0; }
</style>
