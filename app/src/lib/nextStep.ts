// nextStep.ts: where a video and a playlist stand, in words, and the one step to take next
// (Phase 11 item 2, DECISIONS 203). Today's video, the playlist overview on ONE Video and the
// Playlist pages all read it, so they always name the same lesson and the same step. Pure
// functions, no Tauri imports, so the Node tests load it (scripts/app/nextStep.test.mjs).

import type { TabId } from "./tabs";

type Gates = Record<string, { state?: string } | undefined | null>;

/** What a video's files say: a ONE Video summary (list-projects) or a lesson of the board (playlist-guide). */
export type VideoFacts = {
  gates?: Gates | null;
  render?: { state?: string } | null;
  rendered?: boolean;
  upload?: unknown;
  scriptApproved?: { at?: string } | null;
};

/** A lesson's state in words, in the order they come (the playlist overview). */
export type Stage = "prepared" | "script written" | "script approved" | "rendered" | "uploaded";
export const STAGES: Stage[] = ["prepared", "script written", "script approved", "rendered", "uploaded"];

export type StepId = "write" | "approve" | "voice" | "scenes" | "avatar" | "preview" | "render" | "publish";
/** `say`: inside a sentence ("Next: write the script"); `button`: the one button; `tab`: where it opens. */
export type Step = { id: StepId; say: string; button: string; tab: TabId };

export const STEPS: Record<StepId, Step> = {
  write: { id: "write", say: "write the script", button: "Write the script", tab: "script" },
  approve: { id: "approve", say: "read and approve the script", button: "Approve the script", tab: "script" },
  voice: { id: "voice", say: "make the voice", button: "Make the voice", tab: "voice" },
  scenes: { id: "scenes", say: "plan the scenes", button: "Plan the scenes", tab: "scenes" },
  avatar: { id: "avatar", say: "add the avatar", button: "Add the avatar", tab: "avatar" },
  preview: { id: "preview", say: "check the preview", button: "Check the preview", tab: "preview" },
  render: { id: "render", say: "render the video", button: "Render the video", tab: "video" },
  publish: { id: "publish", say: "publish it on YouTube and tick Uploaded", button: "Publish it", tab: "video" },
};

const gate = (v: VideoFacts, g: string) => v.gates?.[g]?.state;
const isRendered = (v: VideoFacts) => v.rendered ?? v.render?.state === "done";
// a script is on disk once its gate waits for a look or is approved
const hasScript = (v: VideoFacts) => ["pending", "approved"].includes(gate(v, "script") ?? "");

export function stageOf(v: VideoFacts): Stage {
  if (v.upload) return "uploaded";
  if (isRendered(v)) return "rendered";
  if (v.scriptApproved) return "script approved";
  if (hasScript(v)) return "script written";
  return "prepared";
}

/**
 * The one step to take next, or null when nothing is left. A script nobody approved by hand comes
 * before the voice: a run that approved it by itself does not count (DECISIONS 203). A video that
 * got further before this existed is not sent back to its script. `publish`: an uploaded tick is the
 * last step (a playlist's lesson); an ad hoc video is done once it is rendered. The avatar counts
 * only with a HeyGen key, as on the tabs (tabs.ts).
 */
export function nextStepOf(v: VideoFacts, hasHeygen: boolean, publish = true): Step | null {
  const rendered = isRendered(v);
  if (!rendered) {
    if (!hasScript(v)) return STEPS.write;
    if (gate(v, "voice") !== "approved") return v.scriptApproved ? STEPS.voice : STEPS.approve;
    if (gate(v, "scenes") !== "approved") return STEPS.scenes;
    const avatar = gate(v, "avatar");
    if (hasHeygen && avatar !== "approved" && avatar !== "skipped") return STEPS.avatar;
    if (gate(v, "review") !== "approved") return STEPS.preview;
    return STEPS.render;
  }
  return publish && !v.upload ? STEPS.publish : null;
}

// ---- which video comes next --------------------------------------------------------------------

export type Lesson = { courseSlug: string; courseTitle?: string | null; playlistPosition?: number | null; playlistCount?: number | null };
export type Item = VideoFacts & { dir: string; title: string; createdAt?: string; queue?: { position: number } | null; series?: Lesson | null; recipe?: { engine?: string } | null };
export type NextPick<T extends Item> = { video: T; step: Step; others: number };

/**
 * Today's video (DECISIONS 173, 203): a queued video first, in its order; then a lesson of a
 * playlist, the playlist already started first, in playlist order; then the newest other video not
 * rendered. A rendered lesson waits for its Uploaded tick (playlists go up in order); an ad hoc video
 * is done once rendered. `others`: how many more have a step left.
 */
export function pickNext<T extends Item>(list: T[], hasHeygen: boolean): NextPick<T> | null {
  const steps = new Map(list.map((v) => [v, nextStepOf(v, hasHeygen, !!v.series)]));
  const open = list.filter((v) => steps.get(v));
  if (!open.length) return null;
  // a playlist is started once any lesson of it got past "prepared"
  const started = new Set(list.filter((v) => v.series && stageOf(v) !== "prepared").map((v) => v.series!.courseSlug));
  const rank = (v: T): (number | string)[] =>
    // two playlists not started yet: the one made first, then by name
    v.queue ? [0, v.queue.position, ""] : v.series ? [1, started.has(v.series.courseSlug) ? 0 : 1, v.series.playlistPosition ?? 999, String(v.createdAt ?? ""), v.series.courseTitle ?? v.series.courseSlug] : [2, 0, 0, ""];
  const cmp = (a: T, b: T) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < Math.max(ra.length, rb.length); i++) {
      const x = ra[i] ?? "", y = rb[i] ?? "";
      if (x === y) continue;
      return typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    }
    // two ad hoc videos: the newest first
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  };
  const [video] = [...open].sort(cmp);
  return { video, step: steps.get(video)!, others: open.length - 1 };
}

/** "lesson 1 of 11, playlist Learn GoHighLevel" or "" for an ad hoc video. */
export function lessonLine(s: Lesson | null | undefined): string {
  if (!s) return "";
  const pos = s.playlistPosition ? `Lesson ${s.playlistPosition}${s.playlistCount ? ` of ${s.playlistCount}` : ""}` : "A lesson";
  return `${pos}, playlist ${s.courseTitle || s.courseSlug}`;
}

/** "write the script of lesson 1" / "write the script". */
export function stepSentence(step: Step, s: Lesson | null | undefined): string {
  if (!s?.playlistPosition || step.id === "publish") return step.say;
  return `${step.say} of lesson ${s.playlistPosition}`;
}

/** The button: "Write the script of lesson 1" / "Write the script". */
export function stepButton(step: Step, s: Lesson | null | undefined): string {
  if (!s?.playlistPosition || step.id === "publish") return step.button;
  return `${step.button} of lesson ${s.playlistPosition}`;
}

// ---- the playlist overview and the Playlist pages ------------------------------------------------

/** A lesson as the board gives it (playlist-guide, runner/course/board.mjs). */
export type BoardVideo = { id: string; position: number; title: string; dir: string | null; createdAt?: string | null; gates?: Gates | null; rendered?: boolean; done?: boolean; upload?: unknown; scriptApproved?: { at?: string } | null };
export type BoardPlaylist = { slug: string; title: string; total: number; done: number; uploaded: number; videos: BoardVideo[] };
export type Guide = { research: { keywords: number; at: string | null } | null; playlists: BoardPlaylist[] };

/** The board's lessons as items for pickNext. A lesson with no ONE Video is left out. */
export function lessonsOf(playlists: BoardPlaylist[]): (Item & { lesson: BoardVideo })[] {
  return playlists.flatMap((p) =>
    p.videos.filter((v) => v.dir).map((v) => ({ ...v, dir: v.dir!, createdAt: v.createdAt ?? undefined, lesson: v, series: { courseSlug: p.slug, courseTitle: p.title, playlistPosition: v.position, playlistCount: p.total } })),
  );
}

/** One playlist in words: "11 lessons: 0 rendered, 0 uploaded". */
export function playlistLine(p: BoardPlaylist): string {
  const rendered = p.videos.filter((v) => v.rendered).length;
  return `${p.total} ${p.total === 1 ? "lesson" : "lessons"}: ${rendered} rendered, ${p.uploaded} uploaded`;
}

/** The "where am I" line over the Playlist pages (DECISIONS 204). */
export type GuidePage = "research" | "planner" | "courses";
export type GuideStep = { n: number; label: string; link: string; done: boolean; here: boolean };
export function guideSteps(g: Guide | null, page: GuidePage): GuideStep[] {
  const made = !!g?.playlists.some((p) => p.videos.some((v) => v.dir));
  const here = page === "research" ? 1 : 2;
  return [
    { n: 1, label: "Find what people search", link: "research", done: !!g?.research },
    // Create Playlist File is the other way to do step 2: a playlist file made elsewhere
    { n: 2, label: "Plan the playlist", link: "planner", done: !!g?.playlists.length },
    { n: 3, label: "Videos ready", link: "videos", done: made },
    { n: 4, label: "Make today's video", link: "home", done: false },
  ].map((s) => ({ ...s, here: s.n === here }));
}

/**
 * The sentence and the one button the Planner and Create Playlist File end with once videos exist.
 * `slug`: only that playlist (the one just made). `dir` is "" when every lesson is done.
 */
export function playlistsNext(g: Guide | null, hasHeygen: boolean, slug = ""): { text: string; dir: string; step: Step; button: string } | null {
  const playlists = (g?.playlists ?? []).filter((p) => !slug || p.slug === slug);
  if (!playlists.length) return null;
  const pick = pickNext(lessonsOf(playlists), hasHeygen);
  const count = playlists.reduce((n, p) => n + p.videos.filter((v) => v.dir).length, 0);
  const lists = playlists.length === 1 ? `playlist ${playlists[0].title}` : `${playlists.length} playlists`;
  if (!pick) return { text: `Every video of ${lists} is rendered and uploaded. Plan the next playlist above.`, dir: "", step: STEPS.write, button: "" };
  const where = playlists.length === 1 ? "" : `, playlist ${pick.video.series!.courseTitle}`;
  return { text: `${count} ${count === 1 ? "video is" : "videos are"} ready under ONE Video, in ${lists}. Next: ${stepSentence(pick.step, pick.video.series)}${where}.`, dir: pick.video.dir, step: pick.step, button: stepButton(pick.step, pick.video.series) };
}
