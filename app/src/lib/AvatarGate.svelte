<script lang="ts">
  // Gate 5 in the runner, the Avatar tab in the app, optional: an avatar says
  // the opening and/or the closing, lip-synced to your own narration
  // (DECISIONS 47, 61). Pick a person and a look (LookPicker), see the cost
  // estimate and your balance, make the clips, approve; or go on without an
  // avatar. The list with its pictures is loaded in the background when the
  // ONE Video opens (avatars.ts), so the tab is ready. Autopilot never adds
  // an avatar: it costs HeyGen credits.
  import { convertFileSrc } from "@tauri-apps/api/core";
  import { ask } from "@tauri-apps/plugin-dialog";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import { onDestroy } from "svelte";
  import ErrorBox from "./ErrorBox.svelte";
  import Advanced from "./Advanced.svelte";
  import Progress from "./Progress.svelte";
  import Needs from "./Needs.svelte";
  import LayoutPicker from "./LayoutPicker.svelte";
  import EnginePicker from "./EnginePicker.svelte";
  import { chooseEngine, engineLabel, type AvatarEngine } from "./avatarEngines";
  import LookPicker, { type Group, type Look } from "./LookPicker.svelte";
  import type { AvatarLayout, AppState, Gate } from "./api";
  import { runner, onProgress, errorText } from "./api";
  import { running } from "./work.svelte";
  import { avatarLooks } from "./avatars";
  import type { TabId } from "./tabs";

  type Segment = { name: string; label: string; start: number; duration: number; file?: string; slot?: string; keyword?: string | null; scene?: { start: number; duration: number } };
  // a comment-call place a ready clip fills (the Identity's segments), and the clips that could fill it
  type CtaClip = { slot: string; keyword: string; segmentId: string | null; name: string | null; file: string; seconds: number; start: number | null };
  type LibClip = { id: string; keyword: string; name: string | null; seconds: number; source: string; file: string };
  type Plan = { segments: Segment[]; clips?: CtaClip[]; library?: LibClip[]; trimmable?: { name: string; label: string; from: number; to: number }[]; recipeLook?: { lookId: string; name: string | null; engine: AvatarEngine | null } | null; current: { lookId: string; engine?: AvatarEngine; format?: string; layout?: AvatarLayout; note?: string | null; segments: Segment[] } | null; estimate: { low: number; high: number }; estimates?: Record<string, { low: number; high: number; guess?: boolean }>; account: { kind?: string; remaining?: number | null; currency?: string | null; error?: string } | null };

  let { app, dir, gate, scenesApproved, look = "blue-professional", changed, goto }: { app: AppState; dir: string; gate?: Gate; scenesApproved: boolean; look?: string; changed: () => Promise<void>; goto: (t: TabId) => void } = $props();

  const hasKey = $derived(!!app.keys["heygen"]);
  const COMMANDS = ["make-avatar", "avatar-layout", "remove-avatar", "avatar-trim", "avatar-remove-clip", "cta-clip-set"];
  const job = $derived(running(dir, COMMANDS));
  let busy = $state(false);
  const locked = $derived(busy || !!job);

  let own = $state<Group[]>([]);
  let stock = $state<Look[]>([]);
  let plan = $state<Plan | null>(null);
  let lookId = $state("");
  // per video; starts from the clips already made, else the last used, else the Settings default (Avatar III when none)
  let engine = $state<AvatarEngine | undefined>();
  let which = $state<string[]>(["open", "close"]);
  let loading = $state(false);
  let step = $state("");
  let error = $state("");
  let preview = $state<string | null>(null);
  // per video; starts from the clips already made, else the Settings default
  let layout = $state<Partial<AvatarLayout>>({});
  let stamp = $state(Date.now());

  const current = $derived(plan?.current ?? null);
  const layoutChanged = $derived(!!current?.layout && (layout.style !== current.layout.style || layout.position !== current.layout.position || layout.size !== current.layout.size));
  const seconds = $derived((plan?.segments ?? []).filter((s) => which.includes(s.name)).reduce((n, s) => n + s.duration, 0));
  const scale = $derived(plan && plan.segments.length ? seconds / plan.segments.reduce((n, s) => n + s.duration, 0) : 1);
  const allLooks = $derived([...own.flatMap((g) => g.looks), ...stock]);
  const chosenLook = $derived(allLooks.find((l) => l.id === lookId) ?? null);
  const picked = $derived(chooseEngine(engine, chosenLook?.engines));
  const rate = $derived((plan?.estimates?.[picked.engine] ?? plan?.estimate ?? { low: 0, high: 0 }) as { low: number; high: number; guess?: boolean });
  const approved = $derived(gate?.state === "approved");
  const skipped = $derived(gate?.state === "skipped");

  // "Previously used" (per Identity, runner last-used): the look this brand
  // used last is chosen.
  async function start() {
    loading = true;
    error = "";
    try {
      ({ own, stock } = await avatarLooks());
      plan = await runner<Plan>("avatar-plan", { projectDir: dir, service: "heygen" });
      // the recipe's own look first; one made long ago in HeyGen that the list leaves out is shown as "Previously created" (DECISIONS 212)
      const rl = plan.recipeLook;
      if (rl && !allLooks.some((l) => l.id === rl.lookId)) own = [{ id: "previously-created", name: "Previously created", image: null, note: "Your recipe's avatar", looks: [{ id: rl.lookId, name: rl.name ?? "Your avatar", image: null }] }, ...own];
      let used: { lookId?: string; layout?: AvatarLayout; engine?: AvatarEngine } | undefined;
      try {
        used = (await runner<{ used: { avatar?: { lookId: string; layout?: AvatarLayout; engine?: AvatarEngine } } }>("last-used", {})).used.avatar;
      } catch {
        used = undefined;
      }
      const known = (id?: string | null) => !!id && allLooks.some((l) => l.id === id);
      lookId = plan.current?.lookId ?? plan.recipeLook?.lookId ?? (known(used?.lookId) ? used!.lookId! : null) ?? app.config?.avatar?.lookId ?? own.flatMap((g) => g.looks)[0]?.id ?? stock[0]?.id ?? "";
      const a = app.config?.avatar;
      engine = plan.current?.engine ?? plan.recipeLook?.engine ?? used?.engine ?? a?.engine;
      const made = new Set((plan.current?.segments ?? []).map((s) => s.name));
      const todo = plan.segments.map((s) => s.name).filter((n) => !made.has(n));
      which = todo.length ? todo : plan.segments.map((s) => s.name);
      layout = { ...(plan.current?.layout ?? used?.layout ?? { style: a?.style ?? "cutout", position: a?.position ?? "bottom-right", size: a?.size ?? "medium" }) };
    } catch (e) {
      error = errorText(e);
    } finally {
      loading = false;
    }
  }
  $effect(() => {
    if (scenesApproved && hasKey) start();
  });

  async function showPreview(l: Look) {
    if (!l.video) return;
    try {
      preview = convertFileSrc((await runner<{ file: string }>("avatar-preview", { url: l.video })).file);
    } catch (e) {
      error = errorText(e);
    }
  }

  const unlisten = onProgress((p) => {
    if (p.command !== "make-avatar") return;
    const s = p.progress;
    if (s.step === "upload") step = `Sending the ${String(s.segment).toLowerCase()} narration to HeyGen...`;
    if (s.step === "heygen") step = `HeyGen is making the ${String(s.segment).toLowerCase()} clip (${s.status ?? "waiting"})...`;
  });
  onDestroy(() => unlisten.then((f) => f()));

  let clips = $state<HTMLElement>();
  async function make() {
    const cost = plan ? `about $${(rate.low * scale).toFixed(2)} to $${(rate.high * scale).toFixed(2)} with ${engineLabel(picked.engine)}` : "a few dollars";
    const again = (current?.segments ?? []).filter((s) => which.includes(s.name)).length;
    if (!(await ask(`${again ? "The clips you chose are made again; the others stay. " : ""}Make ${Math.round(seconds)} seconds of avatar video on HeyGen? It costs ${cost} from your HeyGen API balance.`, { title: "Avatar", kind: "info" }))) return;
    busy = true;
    error = "";
    step = "Starting...";
    try {
      await runner("make-avatar", { projectDir: dir, service: "heygen", lookId, lookName: chosenLook?.name ?? null, which, look, layout: { ...layout }, engine: picked.engine, lookEngines: chosenLook?.engines ?? [] });
      plan = await runner<Plan>("avatar-plan", { projectDir: dir, service: "heygen" });
      stamp = Date.now();
      await changed();
      setTimeout(() => clips?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    } catch (e) {
      error = errorText(e);
      await changed();
    } finally {
      busy = false;
      step = "";
    }
  }

  // a new place, size or style for the clips already made: no HeyGen cost
  async function applyLayout() {
    busy = true;
    error = "";
    try {
      await runner("avatar-layout", { projectDir: dir, layout: { ...layout } });
      plan = await runner<Plan>("avatar-plan", { projectDir: dir, service: "heygen" });
      await changed();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  async function remove() {
    if (!(await ask("Remove the avatar clips from this video? Making them again costs HeyGen credits.", { title: "Remove the avatar", kind: "warning" }))) return;
    busy = true;
    try {
      await runner("remove-avatar", { projectDir: dir });
      plan = plan ? { ...plan, current: null } : plan;
      await changed();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  const reload = async () => {
    plan = await runner<Plan>("avatar-plan", { projectDir: dir, service: "heygen" });
    stamp = Date.now();
    await changed();
  };

  // a clip made over a whole scene, cut to the words here: free
  async function trim() {
    busy = true;
    error = "";
    try {
      await runner("avatar-trim", { projectDir: dir });
      await reload();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  async function removeClip(s: Segment) {
    if (!(await ask(`Remove the ${s.label.toLowerCase()} avatar clip? The other clips stay. Making it again costs HeyGen credits.`, { title: "Remove one clip", kind: "warning" }))) return;
    busy = true;
    error = "";
    try {
      await runner("avatar-remove-clip", { projectDir: dir, name: s.name });
      await reload();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  // another ready clip at a comment-call place, or none: the narration is joined again, free
  let pick = $state<Record<string, string>>({});
  const choices = (c: CtaClip) => [...(plan?.library ?? [])].sort((a, b) => Number(b.keyword === c.keyword) - Number(a.keyword === c.keyword));
  const srcName = (l: LibClip) => (l.source === "upload" ? "your recording" : "HeyGen clip");
  async function setClip(c: CtaClip, segmentId: string | null) {
    const l = plan?.library?.find((x) => x.id === segmentId);
    const q = segmentId ? `Use ${l?.name ?? l?.keyword} (${l ? srcName(l) : "clip"}, ${l?.seconds.toFixed(1)} s) for the ${c.slot} comment call?` : `Take the ${c.keyword} clip out of the video? Then there is no comment call at the ${c.slot}.`;
    if (!(await ask(`${q} The narration is joined again around it, free; the scenes stay. Build the preview again afterwards.`, { title: "Comment call", kind: "info" }))) return;
    busy = true;
    error = "";
    try {
      await runner("cta-clip-set", { projectDir: dir, slot: c.slot, segmentId });
      await reload();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  async function skip() {
    busy = true;
    error = "";
    try {
      await runner("skip-gate", { projectDir: dir, gate: "avatar" });
      await changed();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  async function approve() {
    busy = true;
    try {
      await runner("approve-gate", { projectDir: dir, gate: "avatar" });
      await changed();
    } catch (e) {
      error = errorText(e);
    } finally {
      busy = false;
    }
  }

  const money = (a: Plan["account"]) =>
    !a || a.error ? (a?.error ?? "") : a.remaining === null || a.remaining === undefined ? "" : a.currency === "usd" ? `Your HeyGen API balance: $${a.remaining.toFixed(2)}.` : `Your HeyGen credits: ${a.remaining}.`;
</script>

<section class="card">
  <h2>Avatar <span class="opt">optional</span></h2>
  <p class="hint lead">An avatar can say the opening, the comment calls and the closing, lip-synced to your narration and cut to the words. It costs HeyGen credits; you see the price first. Without it the video is complete.</p>

  {#if !scenesApproved}
    <Needs text="The avatar clips are cut to the scenes and their words. Approve the scenes first." tab="scenes" {goto} />
  {:else if !hasKey}
    <p class="hint">An avatar needs a HeyGen API key (Settings). Without it, go on: the video is complete without an avatar.</p>
    <div class="actionbar">
      <span class="say">{skipped ? "Without an avatar. Next: Preview." : "No HeyGen key: the video goes on without an avatar."}</span>
      <button type="button" class="primary" disabled={locked} onclick={() => (skipped ? goto("preview") : skip())}>{skipped ? "Go to Preview" : "Continue without an avatar"}</button>
    </div>
  {:else}
    {#if loading}<Progress command="avatar-looks" label="Loading your avatars and their pictures (faster next time)" reveal={false} />{/if}
    {#if job === "make-avatar"}<Progress command="make-avatar" project={dir} label={step || "HeyGen is making the avatar clips"} />{/if}
    {#if error}<ErrorBox message={error} context={{ step: "avatar", provider: "heygen" }} />{/if}

    {#if own.length || stock.length}
      <div class="grid">
        <div>
          <div class="row"><span class="label grow">Who says it</span><button type="button" class="link" onclick={() => openUrl("https://app.heygen.com/avatars")}>Make or change avatars in HeyGen</button></div>
          <LookPicker {own} {stock} bind:value={lookId} disabled={locked} preview={showPreview} />
          <!-- svelte-ignore a11y_media_has_caption -->
          {#if preview}<video controls autoplay src={preview}></video>{/if}
        </div>
        {#if plan}
          <div>
            <EnginePicker bind:engine supported={chosenLook?.engines ?? null} disabled={locked} />
            <span class="label">Where and how big</span>
            <LayoutPicker bind:style={layout.style} bind:position={layout.position} bind:size={layout.size} disabled={locked} cutoutNote={current && current.format !== "webm" ? "The clips you have now are not transparent: a cut-out needs new clips." : ""} />
            {#if layoutChanged}<button type="button" disabled={locked} onclick={applyLayout}>Use this place and size (no new clips, free)</button>{/if}
            <span class="label">When it speaks</span>
            <p class="hint">Each part is cut to the words said there, so the avatar never stands silent.</p>
            <div class="row wrap">
              {#each plan.segments as s}
                <label class="choice"><input type="checkbox" bind:group={which} value={s.name} disabled={locked} /> {s.label}: {s.duration.toFixed(1)} s{current?.segments.some((x) => x.name === s.name) ? " (made)" : ""}</label>
              {/each}
            </div>
            <p class="hint">For {Math.round(seconds)} s with {engineLabel(picked.engine)}: about ${(rate.low * scale).toFixed(2)} to ${(rate.high * scale).toFixed(2)}{rate.guess ? " (a guess: HeyGen has not published this price)" : ""}, depending on the avatar. {money(plan.account)}</p>
            {#if current?.note}<p class="hint">{current.note}</p>{/if}
          </div>
        {/if}
      </div>
    {/if}

    {#if plan?.trimmable?.length}
      <div class="notice">
        <span>{plan.trimmable.map((t) => `The ${t.label.toLowerCase()} clip is ${t.from.toFixed(1)} s, but the words there take ${t.to.toFixed(1)} s.`).join(" ")}</span>
        <button type="button" class="primary" disabled={locked} onclick={trim}>Cut to the words (free)</button>
      </div>
    {/if}

    {#if current}
      <div class="clips" bind:this={clips}>
        {#each current.segments as s}
          <!-- svelte-ignore a11y_media_has_caption -->
          <div>
            <div class="row"><span class="label grow">{s.label}, {s.duration.toFixed(1)} s</span><button type="button" class="link" disabled={locked} onclick={() => removeClip(s)}>Remove</button></div>
            <video controls src={convertFileSrc(`${dir}/${s.file}`) + `?t=${stamp}`}></video>
          </div>
        {/each}
      </div>
    {/if}

    {#if plan?.clips?.length}
      <span class="label">Comment calls with a ready clip</span>
      <p class="hint">These places play a clip of their own, made once for the Identity: a HeyGen clip or your own recording. Pick another one, or take it out.</p>
      <div class="clips">
        {#each plan.clips as c (c.slot)}
          <!-- svelte-ignore a11y_media_has_caption -->
          <div>
            <div class="row"><span class="label grow">Comment call {c.keyword} ({c.slot}), {c.seconds.toFixed(1)} s</span><button type="button" class="link" disabled={locked} onclick={() => setClip(c, null)}>Remove</button></div>
            <video controls src={convertFileSrc(`${dir}/${c.file}`) + `?t=${stamp}`}></video>
            {#if choices(c).length}
              <div class="row">
                <select bind:value={pick[c.slot]} disabled={locked} aria-label="Another clip for this place">
                  <option value={undefined}>Another clip...</option>
                  {#each choices(c) as l (l.id)}
                    <option value={l.id} disabled={l.id === c.segmentId}>{l.keyword}: {l.name ?? "clip"}, {srcName(l)}, {l.seconds.toFixed(1)} s{l.id === c.segmentId ? " (in the video)" : ""}</option>
                  {/each}
                </select>
                <button type="button" disabled={locked || !pick[c.slot]} onclick={() => setClip(c, pick[c.slot])}>Use it</button>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}

    <div class="actionbar">
      {#if approved}
        <span class="say"><b>Approved.</b> Next: Preview.</span>
      {:else if skipped && !current}
        <span class="say"><b>Without an avatar.</b> You can still add one. Next: Preview.</span>
      {:else if current}
        <span class="say">Watch the clips. Happy with them? Approve them.</span>
      {:else}
        <span class="say">Pick who says it, then make the clips. Or go on without an avatar.</span>
      {/if}
      {#if current || skipped || approved}
        <Advanced>
          {#if current}<button type="button" disabled={locked} onclick={remove}>Remove the avatar</button>{/if}
          <button type="button" disabled={locked || !lookId || !which.length || !plan} onclick={make}>{current ? "Make the clips again" : "Make the avatar clips"}</button>
        </Advanced>
      {:else}
        <!-- no default (DECISIONS 120): both ways side by side -->
        <button type="button" disabled={locked || !lookId || !which.length || !plan} onclick={make}>Make the avatar clips (HeyGen)</button>
        <button type="button" class="primary" disabled={locked} onclick={skip}>Continue without an avatar</button>
      {/if}
      {#if current && !approved}<button type="button" class="primary" disabled={locked} onclick={approve}>Approve and continue</button>{/if}
      {#if approved || (skipped && !current)}<button type="button" class="primary" onclick={() => goto("preview")}>Go to Preview</button>{/if}
    </div>
  {/if}
</section>

<style>
  h2 { margin: 0 0 4px; font-size: 17px; }
  .opt { font-size: 12px; font-weight: 400; color: var(--muted-foreground); }
  .lead { margin: 0 0 12px; }
  /* the picker on top, full width; place, size and timing under it */
  .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .row { display: flex; gap: 8px; align-items: center; }
  .wrap { flex-wrap: wrap; gap: 14px; margin-bottom: 6px; }
  .grow { flex: 1; }
  .choice { display: flex; gap: 6px; align-items: center; font-size: 14px; }
  .clips { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-top: 12px; scroll-margin-top: 10px; }
  .clips > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; align-content: start; min-width: 0; }
  .clips .row .label { min-width: 0; overflow-wrap: anywhere; }
  .clips .row button { flex: none; }
  .link { border: none; background: none; padding: 0; color: var(--primary); text-decoration: underline; cursor: pointer; font-size: 13px; font-family: inherit; min-height: 0; }
  video { width: 100%; max-height: 240px; border-radius: 8px; margin-top: 8px; background: #000; }
  .notice { display: flex; gap: 10px; align-items: center; justify-content: space-between; padding: 10px 12px; margin-top: 12px; border-radius: 8px; background: var(--muted); font-size: 14px; }
  select { flex: 1; min-width: 0; }
  .label { display: block; font-weight: 600; font-size: 14px; margin: 8px 0 4px; }
  .hint { color: var(--muted-foreground); font-size: 13px; }
</style>
