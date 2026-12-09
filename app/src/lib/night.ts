// night.ts: what the Night shift's list says and how it goes through its videos (DECISIONS 182, 217).
// Pure, so the Node tests load it. The run in the window (night.svelte.ts) gives it the steps.

export type NightStatus = "queued" | "running" | "ready" | "waiting" | "failed";
export type NightPage = "research" | "script" | "voice" | "avatar" | "preview" | "video";
export type NightItem = { dir: string; title: string; status: NightStatus; reason?: string; page?: NightPage; skipped?: boolean; format?: string; seconds?: number };
/** A video left out because its script is not approved by you: never made, not even its script. */
export type NightSkip = { dir: string; title: string; reason?: string | null };
export type NightShift = { schema: "night-shift/1"; state: "running" | "stopped" | "done"; startedAt: string; finishedAt?: string | null; items: NightItem[]; skipped?: NightSkip[] };
export type NightVideo = {
  dir: string;
  title: string;
  status: string;
  position: number | null;
  engine: string;
  createdAt?: string;
  /** the script is approved by you (`scriptApproved`, DECISIONS 203) */
  approved?: boolean;
  reason?: string | null;
  format?: string;
  /** the video's length */
  seconds?: number;
  /** the work left on this computer, from its own measured timings */
  workSeconds?: number;
  /** ElevenLabs characters its voice will read */
  elevenChars?: number;
  /** its recipe has the avatar on: it waits for a yes in the morning */
  avatar?: boolean;
};
export type NightGroup = { key: string; title: string; videos: NightVideo[] };

export function newShift(videos: { dir: string; title: string; format?: string; seconds?: number }[], now = new Date().toISOString(), skipped: NightSkip[] = []): NightShift {
  return {
    schema: "night-shift/1",
    state: "running",
    startedAt: now,
    finishedAt: null,
    items: videos.map((v) => ({ dir: v.dir, title: v.title, status: "queued", ...(v.format ? { format: v.format } : {}), ...(v.seconds ? { seconds: v.seconds } : {}) })),
    skipped: skipped.map((v) => ({ dir: v.dir, title: v.title, reason: v.reason ?? null })),
  };
}

/** After a restart: what was running goes on from its last finished step. */
export const nextItem = (s: NightShift): NightItem | null => s.items.find((i) => i.status === "running") ?? s.items.find((i) => i.status === "queued") ?? null;

export function counts(s: NightShift) {
  const by = (st: NightStatus) => s.items.filter((i) => i.status === st && !i.skipped).length;
  const skipped = (s.skipped?.length ?? 0) + s.items.filter((i) => i.skipped).length;
  return { total: s.items.length, ready: by("ready"), waiting: by("waiting"), failed: by("failed"), left: by("queued") + by("running"), done: s.items.filter((i) => ["ready", "waiting", "failed"].includes(i.status)).length, skipped };
}

/** Why a video stopped before the finished video, in one sentence, and the step that opens. */
export const WAITS: Record<"brief" | "offline" | "avatar" | "script" | "changed", { reason: string; page: NightPage }> = {
  brief: { reason: "Its research brief is ready: read it, one click goes on.", page: "research" },
  offline: { reason: "No AI could write the script: write or paste it, then it goes on.", page: "script" },
  avatar: { reason: "Its avatar costs HeyGen credits, which the night shift never spends: say yes, or turn it off.", page: "avatar" },
  script: { reason: "Approve the script: nothing of this video is made at night until you have read it.", page: "script" },
  changed: { reason: "Its script changed after you approved it, so nothing was made: read it and approve it again.", page: "script" },
};

export const STATUS_WORD: Record<NightStatus, string> = { queued: "In line", running: "Making it", ready: "Ready", waiting: "Waits for you", failed: "Failed" };

export function morningLine(s: NightShift): string {
  const c = counts(s);
  const parts = [`${c.ready} ready to watch`];
  if (c.waiting) parts.push(`${c.waiting} waiting for you`);
  if (c.failed) parts.push(`${c.failed} failed`);
  if (c.left) parts.push(`${c.left} not made`);
  return `${parts.join(", ")}.`;
}

/** The one line for the videos the night left alone because their script is not approved (DECISIONS 217). */
export function skippedLine(s: NightShift): string {
  const n = counts(s).skipped;
  if (!n) return "";
  return n === 1 ? "1 video was skipped: its script is not approved yet." : `${n} videos were skipped: their script is not approved yet.`;
}

/**
 * A paid service out of quota or holding a hard rate limit (DECISIONS 206): its own sentence says so.
 * Such a video waits for you and the night goes on with the next one; nothing is tried again.
 */
const OUT = /quota|rate limit|limiting .* right now|says to slow down|no credit|too few credits|credit left|no balance|billing|plan and balance|spending limit/i;
export const outOfQuota = (message: string) => OUT.test(message);
export const quotaPage = (message: string): NightPage => (/elevenlabs|voice|text-to-speech|readings/i.test(message) ? "voice" : /heygen|avatar/i.test(message) ? "avatar" : "preview");
export function quotaWait(message: string): Partial<NightItem> {
  const m = message.trim();
  return { status: "waiting", reason: `${m}${/[.!?]$/.test(m) ? "" : "."} The night shift went on with the next video.`, page: quotaPage(m) };
}

export type ShiftSteps = {
  /** one video, all the way to the finished MP4; what the morning list says of it */
  make: (item: NightItem) => Promise<Partial<NightItem>>;
  save: () => Promise<unknown>;
  stopping: () => boolean;
  stop: () => void;
  stoppedByUser: (e: unknown) => boolean;
  text: (e: unknown) => string;
  /** after a video that did not finish: the run mark comes off */
  after?: (item: NightItem) => Promise<unknown>;
  log?: (event: string, data: Record<string, unknown>) => void;
  now?: () => string;
};

/**
 * The shift: one video at a time. One video failing never stops the others; a service out of quota
 * makes that video wait for you, the next one goes on. A stop leaves the video in line.
 */
export async function runShift(s: NightShift, d: ShiftSteps) {
  for (let item = nextItem(s); item && !d.stopping(); item = nextItem(s)) {
    item.status = "running";
    await d.save();
    d.log?.("night_video", { title: item.title });
    try {
      Object.assign(item, await d.make(item));
    } catch (e) {
      if (d.stoppedByUser(e) || d.stopping()) {
        item.status = "queued";
        d.stop();
      } else {
        const text = d.text(e);
        if (outOfQuota(text)) {
          Object.assign(item, quotaWait(text));
          d.log?.("night_video_quota", { title: item.title, error: text });
        } else {
          item.status = "failed";
          item.reason = text;
          d.log?.("night_video_failed", { title: item.title, error: text });
        }
      }
      if (d.after) await d.after(item).catch(() => {});
    }
    await d.save().catch(() => {});
  }
  s.state = d.stopping() ? "stopped" : "done";
  s.finishedAt = d.now?.() ?? new Date().toISOString();
  await d.save().catch(() => {});
}

// What the card says before Start (DECISIONS 217).

/** "Short 9:16" or "16:9". */
export const formatWord = (format?: string) => (format === "short" ? "Short 9:16" : "16:9");

/** "45 s", "8 min", "1 h 20 min". */
export function timeWord(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 90) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

/** A night is about this long: past it, the card says the last ones may still be in line. */
export const NIGHT_SECONDS = 8 * 3600;
/** Each video also starts, loads and saves: counted once per video. */
export const PER_VIDEO_SECONDS = 60;

export const workOf = (v: NightVideo) => (v.workSeconds ?? (v.seconds ?? 60) * 2) + PER_VIDEO_SECONDS;

/** What the night will do with the ticked videos: how many, how long, what it can cost, what waits. */
export function nightPlan(groups: NightGroup[], picked: Record<string, boolean>) {
  const all = groups.flatMap((g) => g.videos);
  const run = all.filter((v) => v.approved && picked[v.dir]);
  const unapproved = all.filter((v) => !v.approved);
  const seconds = run.reduce((t, v) => t + workOf(v), 0);
  // how many fit in one night, in their order
  let t = 0;
  let fit = 0;
  for (const v of run) {
    t += workOf(v);
    if (t <= NIGHT_SECONDS) fit++;
  }
  return {
    run,
    unapproved,
    seconds,
    fit,
    overNight: seconds > NIGHT_SECONDS,
    elevenChars: run.reduce((n, v) => n + (v.elevenChars ?? 0), 0),
    avatars: run.filter((v) => v.avatar).length,
    long: run.filter((v) => v.format !== "short").length,
    shorts: run.filter((v) => v.format === "short").length,
  };
}

/** Every video with an approved script is ticked; the rest can never be (DECISIONS 217). */
export const defaultPicks = (groups: NightGroup[]): Record<string, boolean> => Object.fromEntries(groups.flatMap((g) => g.videos).filter((v) => v.approved).map((v) => [v.dir, true]));

/** The sentences the card shows over Start, in order. */
export function planLines(p: ReturnType<typeof nightPlan>): string[] {
  const n = p.run.length;
  const lines: string[] = [];
  const kinds = [p.long ? `${p.long} in 16:9` : "", p.shorts ? `${p.shorts} ${p.shorts === 1 ? "Short" : "Shorts"} in 9:16` : ""].filter(Boolean).join(", ");
  lines.push(n ? `${n} ${n === 1 ? "video" : "videos"} will run${kinds ? ` (${kinds})` : ""}, about ${timeWord(p.seconds)} in all.` : "No video is ticked.");
  if (p.overNight) lines.push(`That is more than one night: about ${p.fit} of them fit in 8 hours, the rest may still be in line in the morning.`);
  const u = p.unapproved.length;
  if (u) lines.push(`${u} ${u === 1 ? "video waits" : "videos wait"} for you to approve the script. The night shift never writes a script.`);
  lines.push(p.elevenChars ? `Paid: about ${p.elevenChars.toLocaleString("en-US")} ElevenLabs credits for the voice (one per character).` : "Paid: nothing for the voice.");
  if (p.avatars) lines.push(`${p.avatars} ${p.avatars === 1 ? "video has" : "videos have"} an avatar: it waits for your yes in the morning. HeyGen and paid clips never run at night.`);
  return lines;
}
