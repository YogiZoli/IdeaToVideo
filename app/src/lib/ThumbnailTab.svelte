<script lang="ts">
  // ThumbnailTab: on Publishing, Thumbnail (DECISIONS 131, 169), at any time,
  // before the video too: a thumbnail can come first. With my face or
  // no face; one button makes 3 variants with the chosen picture model, paid
  // with its own key (OpenRouter by default, DECISIONS 214; the price is asked
  // first), or drawn by code for free; each shows full size and at phone size; the words can be
  // changed for free; one is picked and goes into the Video Publishing Card,
  // so Send to Publishing carries it. Regenerate keeps the old pictures in
  // the video's thumbnail/older folder.
  import { onDestroy } from "svelte";
  import { ask } from "@tauri-apps/plugin-dialog";
  import { convertFileSrc } from "@tauri-apps/api/core";
  import ErrorBox from "./ErrorBox.svelte";
  import Progress from "./Progress.svelte";
  import PhotosPanel from "./PhotosPanel.svelte";
  import type { AppState } from "./api";
  import { runner, onProgress, errorText } from "./api";
  import { running } from "./work.svelte";
  import { log } from "./logger";
  import type { TabId } from "./tabs";

  type Variant = { slot: number; words: string; accent: number; picture: string; file: string; bytes: number; textRatio: number; accentRatio: number; withFace: boolean; model: string; test: boolean; fallback?: { from: string; label: string; why: string } | null };
  type State = {
    withFace: boolean;
    model: string;
    variants: Variant[];
    chosen: { slot: number; words: string; test?: boolean } | null;
    chosenFile: string | null;
    spentUsd: number;
    photos: { name: string; file: string }[];
    models: { id: string; label: string; usdPerImage: number; price: string; service: string | null; test: boolean; free?: boolean; default?: boolean }[];
    title: string;
    hasVideo: boolean;
    maxWords: number;
    errors?: { slot: number; message: string }[];
  };
  type Estimate = { usd: number; images: number; test?: boolean; text: string };

  let { app, dir, changed, goto, openPage }: { app: AppState; dir: string; changed: () => Promise<void>; goto: (id: TabId) => void; openPage?: (page: "connections") => void } = $props();

  const COMMANDS = ["thumbnail-make", "thumbnail-words"];
  const job = $derived(running(dir, COMMANDS));
  let st = $state<State | null>(null);
  let busy = $state(false);
  const locked = $derived(busy || !!job);
  let error = $state("");
  let note = $state("");
  // why the paid model stopped and what was made instead: stays on the page after the job
  let stopped = $state("");
  // the words came from the title because no AI answered
  let wordsNote = $state("");
  let step = $state("");
  let stamp = $state(Date.now());
  let withFace = $state(false);
  let model = $state("");
  let photoCount = $state(0);
  let drafts = $state<Record<number, string>>({});

  const chosen = $derived(st?.models.find((m) => m.id === model));
  const isTest = $derived(chosen?.test ?? false);
  // the maker without AI: no key, the thumbnail is drawn by code
  const isFree = $derived(chosen?.free ?? false);
  const noKeyNeeded = $derived(isTest || isFree);
  // the key that pays for the chosen model (DECISIONS 214)
  const service = $derived(chosen?.service ?? "openrouter");
  const SERVICE: Record<string, string> = { openrouter: "OpenRouter", kie: "Kie AI", gemini: "Gemini" };
  const hasKey = $derived(!!app.keys[service]);
  const keyFor = (id: string) => !!app.keys[st?.models.find((m) => m.id === id)?.service ?? ""];
  const usd = (n: number) => `$${n.toFixed(2)}`;

  async function load() {
    try {
      st = await runner<State>("thumbnail-state", { projectDir: dir });
      withFace = st.withFace && st.photos.length > 0;
      model ||= st.model;
      photoCount = st.photos.length;
      drafts = Object.fromEntries(st.variants.map((v) => [v.slot, v.words]));
    } catch (e) {
      error = errorText(e);
    }
  }
  $effect(() => {
    if (dir) load();
  });
  let hadJob = false;
  $effect(() => {
    if (job) hadJob = true;
    else if (hadJob && !busy) {
      hadJob = false;
      stamp = Date.now();
      load();
    }
  });

  const unlisten = onProgress((p) => {
    if (p.command !== "thumbnail-make") return;
    const s = p.progress;
    if (s.step === "ideas") step = "Writing the words and picture ideas...";
    if (s.step === "repairing") step = "Fixing the words (at most 4 per picture)...";
    if (s.step === "picture") step = s.maker === "code" || s.maker === "test" || noKeyNeeded ? `Drawing thumbnail ${s.n} of ${s.of} by code...` : `${s.maker ?? SERVICE[service]} is drawing picture ${s.n} of ${s.of}...`;
    if (s.step === "cutout") step = "Cutting your photo out of its background, on this computer...";
    if (s.step === "compose") step = `Putting the words on picture ${s.n} of ${s.of}...`;
    if (s.step === "retry") step = typeof s.message === "string" ? s.message : "The picture model is busy, trying again...";
    // the paid model stopped (no credit, no quota, it stays busy): said at once, the rest is drawn by code (DECISIONS 206, 214)
    if (s.step === "stopped" && typeof s.message === "string") {
      stopped = s.message;
      step = `${s.message} Drawing the rest by code, in your Brand's colours...`;
    }
  });
  onDestroy(() => unlisten.then((f) => f()));

  async function make(slots: number[] | null = null, use: string = model) {
    error = "";
    note = "";
    stopped = "";
    wordsNote = "";
    let e: Estimate;
    try {
      e = (await runner<{ estimate: Estimate }>("thumbnail-estimate", { projectDir: dir, withFace, model: use, ...(slots ? { slots } : {}) })).estimate;
    } catch (x) {
      error = errorText(x);
      return;
    }
    const n = e.images;
    const m = st?.models.find((x) => x.id === use);
    const label = m?.label ?? use;
    const kept = slots ? "The old picture is kept in the video's thumbnail/older folder." : st?.variants.length ? "The pictures you have now are kept in the video's thumbnail/older folder." : "";
    const what = e.test
      ? `Make ${n} test thumbnail${n === 1 ? "" : "s"}? They are free test patterns, made on this computer.`
      : m?.free
        ? `Make ${n} thumbnail${n === 1 ? "" : "s"} ${withFace ? "with your face" : "with no face"}, drawn by code in your Brand's colours? The pictures are free, made on this computer. ${kept}`
        : `Make ${n} thumbnail${n === 1 ? "" : "s"} ${withFace ? "with your face" : "with no face"}, with ${label}? It costs ${e.text}, paid from your ${SERVICE[m?.service ?? ""] ?? ""} account. ${kept}`;
    if (!(await ask(what, { title: "Thumbnails", kind: "info" }))) return;
    log("thumbnail_make", { images: n, usd: e.usd, face: withFace, model: use, test: !!e.test });
    busy = true;
    step = "Starting...";
    try {
      const svc = st?.models.find((x) => x.id === use)?.service ?? "openrouter";
      const r = await runner<State & { spent: number; note?: string | null; wordsNote?: string | null }>("thumbnail-make", { projectDir: dir, service: svc, withFace, model: use, ...(slots ? { slots } : {}) });
      st = r;
      drafts = Object.fromEntries(r.variants.map((v) => [v.slot, v.words]));
      stamp = Date.now();
      const failed = r.errors ?? [];
      stopped = r.note ?? "";
      wordsNote = r.wordsNote ?? "";
      note = `${n - failed.length} of ${n} made${e.test ? "" : `, about ${usd(r.spent)}`}.${failed.length ? ` Failed: ${failed.map((f) => `${f.slot} (${f.message})`).join("; ")}` : ""}`;
    } catch (x) {
      error = errorText(x);
      await load();
    } finally {
      busy = false;
      step = "";
    }
  }

  async function saveWords(v: Variant) {
    const words = (drafts[v.slot] ?? "").trim();
    if (!words || words === v.words) return;
    error = "";
    busy = true;
    step = "Putting the new words on the picture...";
    try {
      st = await runner<State>("thumbnail-words", { projectDir: dir, slot: v.slot, words });
      stamp = Date.now();
      log("thumbnail_words", { slot: v.slot });
      if (st.chosen?.slot === v.slot) note = "The words changed. Press Pick again to put this version in the publishing card.";
    } catch (x) {
      error = errorText(x);
    } finally {
      busy = false;
      step = "";
    }
  }

  async function pick(v: Variant) {
    error = "";
    try {
      const r = await runner<State & { cardFile: string | null }>("thumbnail-pick", { projectDir: dir, slot: v.slot });
      st = r;
      log("thumbnail_pick", { slot: v.slot, test: v.test });
      note = r.cardFile ? "Picked. It is in the publishing card now: Send to Publishing on the Your video tab sends it with the video's texts." : "Picked. It goes into the publishing card when the video is rendered.";
      await changed();
    } catch (x) {
      error = errorText(x);
    }
  }

  const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
</script>

<section class="card">
  {#if st}
    <p class="hint">Three thumbnails for "{st.title || "this video"}". The picture model draws the picture; the app puts at most {st.maxWords} words on it in your Design font and colours, with strong contrast, so it reads at phone size.</p>
    {#if job}<Progress command={job} project={dir} label={step || "Making the thumbnails"} />{:else if busy && step}<p class="hint">{step}</p>{/if}

    <div class="opts">
      <fieldset>
        <legend>Face</legend>
        <label class="radio"><input type="radio" name="face" value={true} bind:group={withFace} disabled={locked || photoCount === 0} /> With my face</label>
        <label class="radio"><input type="radio" name="face" value={false} bind:group={withFace} disabled={locked} /> No face</label>
      </fieldset>
      <label class="model">
        <span>Picture model</span>
        <select bind:value={model} disabled={locked}>
          {#each st.models as m (m.id)}<option value={m.id}>{m.label}{m.default ? " (recommended)" : ""}</option>{/each}
        </select>
        {#if chosen}<span class="price">{chosen.price === "free" ? "Free, made on this computer." : `Price: ${chosen.price}.`}</span>{/if}
      </label>
    </div>
    {#if photoCount === 0}
      <p class="hint">"With my face" needs a photo of you, added once for this Identity:</p>
    {/if}
    {#if photoCount === 0 || withFace}
      <PhotosPanel compact changed={(n) => { photoCount = n; if (!n) withFace = false; }} />
    {/if}
    {#if !noKeyNeeded && !hasKey}
      <p class="warn">This picture model is paid from your {SERVICE[service]} account, and no {SERVICE[service]} key is saved. <button type="button" class="link" onclick={() => openPage?.("connections")}>Add it in Settings, Connections</button>, or pick "{st.models.find((m) => m.free)?.label}".{service === "gemini" ? " Gemini picture models also need billing turned on for the key in Google AI Studio." : ""}</p>
    {/if}

    <div class="bar">
      <button type="button" class="primary" disabled={locked || !st.title || (!noKeyNeeded && !hasKey) || (withFace && photoCount === 0)} onclick={() => make(null)}>{st.variants.length ? "Regenerate all 3" : "Make 3 thumbnails"}</button>
      {#if st.spentUsd > 0}<span class="hint">Spent on this video's thumbnails: about {usd(st.spentUsd)}</span>{/if}
    </div>
    {#if !st.title}<p class="warn">The video has no YouTube title yet. <button type="button" class="link" onclick={() => goto("script")}>Choose one on the Script tab</button>.</p>{/if}
    {#if stopped && !busy}<p class="warn">{stopped}</p>{/if}
    {#if wordsNote && !busy}<p class="hint">{wordsNote}</p>{/if}
    {#if note}<p class="saved">{note}</p>{/if}
    {#if error}<ErrorBox message={error} context={{ step: "thumbnail" }} />{/if}

    {#if st.variants.length}
      <ul class="variants">
        {#each st.variants as v (v.slot)}
          {@const picked = st.chosen?.slot === v.slot}
          <li class:picked>
            <div class="pic">
              <img class="full" src={convertFileSrc(v.file) + `?t=${stamp}`} alt={`Thumbnail ${v.slot}: ${v.words}`} />
              {#if v.fallback}
                <!-- said on the picture itself: the paid model failed, this one was drawn by code (DECISIONS 214) -->
                <div class="made-free">
                  <p><strong>Made free, drawn by code.</strong> {v.fallback.label} did not make it: {v.fallback.why}</p>
                  <button type="button" disabled={locked || !keyFor(v.fallback.from) || (withFace && photoCount === 0)} onclick={() => make([v.slot], v.fallback?.from)}>Try {v.fallback.label} again</button>
                </div>
              {/if}
            </div>
            <div class="side">
              <div class="phone">
                <span class="label">At phone size</span>
                <img class="small" src={convertFileSrc(v.file) + `?t=${stamp}`} alt="" />
              </div>
              <label class="words">
                <span>Words on the image ({wordCount(drafts[v.slot] ?? "")} of {st.maxWords})</span>
                <input bind:value={drafts[v.slot]} maxlength="28" disabled={locked} onkeydown={(e) => e.key === "Enter" && saveWords(v)} />
              </label>
              {#if (drafts[v.slot] ?? "").trim() !== v.words}
                <button type="button" disabled={locked || wordCount(drafts[v.slot] ?? "") > st.maxWords || !(drafts[v.slot] ?? "").trim()} onclick={() => saveWords(v)}>Use these words (free)</button>
              {/if}
              {#if v.test}<p class="hint">Test picture, not for a real video.</p>{/if}
              <div class="acts">
                <button type="button" class:primary={!picked} disabled={locked} onclick={() => pick(v)}>{picked ? "Picked, pick again" : "Pick this one"}</button>
                <button type="button" class="ghost" disabled={locked || (!noKeyNeeded && !hasKey) || (withFace && photoCount === 0)} onclick={() => make([v.slot])}>Regenerate</button>
              </div>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
    {#if st.chosen}
      <p class="hint">Picked: "{st.chosen.words}". <button type="button" class="link" onclick={() => goto("video")}>Open this video</button></p>
    {/if}
  {:else if error}
    <ErrorBox message={error} context={{ step: "thumbnail" }} />
  {:else}
    <p class="hint">Loading...</p>
  {/if}
</section>

<style>
  .warn { margin: 8px 0; padding: 8px 12px; border-radius: 8px; background: var(--warning-surface); color: var(--warning-text); font-size: 14px; }
  .opts { display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-end; margin: 8px 0; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; gap: 14px; align-items: center; }
  legend { font-weight: 600; margin-bottom: 4px; }
  .model { display: grid; gap: 4px; }
  .model span { font-weight: 600; }
  .model .price { font-weight: 400; font-size: 13px; color: var(--muted-foreground); }
  .pic { display: grid; gap: 8px; align-content: start; }
  .made-free { padding: 8px 12px; border-radius: 8px; background: var(--warning-surface); color: var(--warning-text); font-size: 14px; display: grid; gap: 6px; justify-items: start; }
  .made-free p { margin: 0; }
  .bar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin: 10px 0; }
  .variants { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 14px; }
  .variants li { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 14px; padding: 10px; border: 2px solid var(--border); border-radius: 12px; }
  .variants li.picked { border-color: var(--primary); }
  .full { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 8px; }
  .side { display: grid; gap: 10px; align-content: start; }
  .phone { display: grid; gap: 4px; }
  .label, .words span { font-size: 12px; color: var(--muted-foreground); }
  /* the size of a thumbnail in YouTube's phone list */
  .small { width: 168px; height: 94px; object-fit: cover; border-radius: 4px; }
  .words { display: grid; gap: 4px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; }
  @media (max-width: 860px) {
    .variants li { grid-template-columns: 1fr; }
  }
</style>
