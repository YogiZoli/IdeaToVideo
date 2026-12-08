<script lang="ts">
  // InstagramBlock: the Instagram part of a video's Publishing Card on the Your video tab (Phase 11
  // item 4, DECISIONS 214). A Short's MP4 is the Trial Reel: the caption, the comment keyword, the
  // DM text, the ManyChat Bot Fields, the cover and the checklist, each with Copy. A 16:9 video
  // gets one quiet line. Text only: nothing is posted to Instagram and nothing is sent to any
  // comment to DM tool. The rule made texts are there at once; the AI writes them once by itself
  // when a key is saved (runner instagram-make, chat() with a rule made fallback).
  import { revealItemInDir } from "@tauri-apps/plugin-opener";
  import type { AppState, Instagram, InstagramShort } from "./api";
  import { makeInstagram, errorText } from "./api";
  import { aiWithKey, llmFor } from "./llm";
  import { running } from "./work.svelte";
  import { log } from "./logger";
  import Progress from "./Progress.svelte";

  let { app, dir, file, instagram, openPage }: { app: AppState; dir: string; file: string; instagram: Instagram | null; openPage?: (page: string) => void } = $props();

  let made = $state<Instagram | null>(null);
  const ig = $derived(made ?? instagram);
  const short = $derived(ig && ig.format === "short" ? (ig as InstagramShort) : null);
  const ai = $derived(aiWithKey(llmFor(app.config, "texts"), app.keys));
  const busy = $derived(!!running(dir, ["instagram-make"]));
  let error = $state("");
  let copied = $state("");
  async function copy(what: string, text: string) {
    await navigator.clipboard.writeText(text);
    copied = what;
    setTimeout(() => (copied = ""), 2000);
    log("instagram_copied", { what });
  }
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  async function write() {
    if (!ai) return;
    error = "";
    try {
      made = (await makeInstagram(dir, file, ai)).instagram;
    } catch (e) {
      error = errorText(e);
    }
  }
  // once per video: the AI's words over the rule made ones, when a key is saved
  let asked = false;
  $effect(() => {
    if (!asked && short && short.written === "rules" && !short.aiTried && ai && !busy) {
      asked = true;
      write();
    }
  });
</script>

{#if ig && ig.format === "long"}
  <p class="quiet">{ig.note}</p>
{:else if short}
  <div class="block">
    <div class="bhead">
      <span class="label">Instagram Trial Reel</span>
      {#if ai}<button type="button" class="ghost" disabled={busy} onclick={write}>{short.written === "ai" ? "Write it again with AI" : "Write it with AI"}</button>{/if}
    </div>
    <p class="hint">The same MP4 is the Reel: nothing is rendered again. Nothing is posted by the app: copy each part into Instagram and into your comment to DM tool.</p>
    {#if busy}<Progress command="instagram-make" project={dir} label="Writing the Instagram caption" />{/if}
    {#if error}<p class="err">{error}</p>{/if}
    {#if short.note}<p class="hint">{short.note}</p>{/if}
    {#each short.warnings as w}<p class="warn">{w}</p>{/each}

    <div class="copyrow top"><span class="sub">Caption</span><button type="button" class="ghost" onclick={() => copy("caption", short.caption)}>{copied === "caption" ? "Copied" : "Copy"}</button></div>
    <pre>{short.caption}</pre>
    <p class="hint">{short.caption.length} of 2,200 characters. The first lines show above "more".</p>

    <div class="copyrow top">
      <span class="sub">Comment keyword</span>
      {#if short.keyword}<button type="button" class="ghost" onclick={() => copy("keyword", short.keyword!)}>{copied === "keyword" ? "Copied" : "Copy"}</button>{/if}
    </div>
    {#if short.keyword}
      <p class="kw"><b>{short.keyword}</b>{#if short.keywordSuggested} <span class="hint">A suggestion: your goal has no keyword. <button type="button" class="link" onclick={() => openPage?.("goal")}>Set it on Identity, Goal</button>.</span>{/if}</p>
    {:else if short.goal}
      <p class="hint">This goal asks for no keyword: the caption asks people to follow.</p>
    {:else}
      <p class="hint">No goal yet, so no keyword and no DM. <button type="button" class="link" onclick={() => openPage?.("goal")}>Set the goal on Identity, Goal</button>.</p>
    {/if}

    {#if short.dmText}
      <div class="copyrow top"><span class="sub">DM text (what your comment to DM tool sends)</span><button type="button" class="ghost" onclick={() => copy("dm", short.dmText!)}>{copied === "dm" ? "Copied" : "Copy"}</button></div>
      <pre>{short.dmText}</pre>
    {/if}

    {#if short.botFields.length}
      <div class="copyrow top"><span class="sub">ManyChat Bot Fields</span></div>
      <p class="hint">Plain values: they paste into GoHighLevel or any other tool too.</p>
      {#each short.botFields as f (f.field)}
        <div class="copyrow field"><code>{f.field}</code><span class="val">{f.value}</span><button type="button" class="ghost" onclick={() => copy(`bf-${f.field}`, f.value)}>{copied === `bf-${f.field}` ? "Copied" : "Copy"}</button></div>
      {/each}
    {/if}

    {#if short.cover}
      <div class="copyrow top"><span class="sub">Cover</span></div>
      <p class="tags">At {clock(short.cover.second)}, with the words: {short.cover.words}</p>
    {/if}

    <div class="copyrow top"><span class="sub">Post it as a Trial Reel</span></div>
    <ol>{#each short.checklist as c}<li>{c}</li>{/each}</ol>
    {#if short.textFile}<p class="hint">All of it is saved next to the video: <button type="button" class="link" onclick={() => revealItemInDir(short.textFile!)}>{short.textFile.split(/[\\/]/).pop()}</button></p>{/if}
  </div>
{/if}

<style>
  .block { margin-top: 14px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; display: grid; gap: 6px; }
  .bhead { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .label { font-weight: 600; font-size: 14px; }
  .sub { font-weight: 600; font-size: 13px; }
  .copyrow { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 2px 0; font-size: 14px; }
  .copyrow.top { margin-top: 6px; }
  .copyrow.field { border-bottom: 1px solid var(--border); }
  .copyrow button { min-height: 32px; }
  code { min-width: 90px; font-size: 13px; }
  .val { flex: 1; font-size: 13px; white-space: pre-wrap; word-break: break-word; max-height: 60px; overflow: auto; }
  pre { margin: 0; background: var(--muted); padding: 10px; border-radius: 8px; font-size: 13px; white-space: pre-wrap; max-height: 240px; overflow: auto; font-family: inherit; }
  .tags, .kw { margin: 0; font-size: 13px; }
  ol { margin: 0; padding-left: 20px; font-size: 13px; display: grid; gap: 4px; }
  .hint { color: var(--muted-foreground); font-size: 13px; margin: 0; }
  .quiet { color: var(--muted-foreground); font-size: 13px; margin: 14px 0 0; }
  .warn { margin: 0; padding: 8px 10px; border-radius: 8px; background: var(--warning-surface, var(--muted)); font-size: 13px; }
  .err { color: var(--danger, #b42318); font-weight: 600; margin: 0; }
  .link { background: none; border: none; padding: 0; color: var(--primary, #2563eb); text-decoration: underline; cursor: pointer; font: inherit; min-height: 0; }
</style>
