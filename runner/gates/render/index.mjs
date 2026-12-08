// gates/render: the render, once, locally (0 tokens). The engine's
// hyperframes renders the project's build/ folder into out/ under a new
// time-stamped name every time, so no render ever overwrites another.
// Progress comes from hyperframes' own output.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { runHyperframes, renderBrowser } from "../../tools.mjs";
import { percentOf } from "../../tools.mjs";

// hyperframes' own percent moves in coarse stages (20% after two seconds of
// setup, then 10% steps, frames end at 80%), so a bar fed with it said
// "Finishing now" at the start and then stood still for minutes (Zoltan,
// 2026-10-05). Every captured frame is printed ("Streaming frame 3817/3848"):
// that is the real progress. Setup 0-3%, frames 3-95%, assembling 96%.
// Only a frame line counts as frames: "Extracting video frames 1/5" counts the
// video files, which on 2026-12-07 pushed the bar to 95% in one second (DECISIONS 207).
export function renderPercent(line) {
  const f = /(?:streaming|capturing|encoding)\s+frame\s+(\d+)\s*\/\s*(\d+)/i.exec(line);
  if (f && Number(f[2]) > 0) return { percent: Math.min(95, Math.round(3 + (92 * Number(f[1])) / Number(f[2]))), frame: Number(f[1]), frames: Number(f[2]) };
  if (/assembl/i.test(line)) return { percent: 96 };
  if (/render complete/i.test(line)) return { percent: 100 };
  const pct = percentOf(line);
  // before the first frame only the setup stages count, kept small
  return pct === null ? null : { percent: Math.min(3, Math.round(pct / 10)) };
}

// ---- the render's real progress (DECISIONS 207) -----------------------------------------
// Off a terminal the engine prints one machine line per stage change and per frame batch:
//   @hf-progress {"code":"capture","done":812,"total":20572,"pct":27}
// The codes: compile, extract_video (done/total: video files), process_audio, start_browsers
// (browsers ready), capture (frames), encode (frames, disk capture only), assemble (seconds).

/** One engine line as { code, done, total }, or null. Text lines of older engines too. */
export function engineEvent(line) {
  const m = /^@hf-progress\s+(\{.*\})\s*$/.exec(String(line).trim());
  if (m) {
    try {
      const j = JSON.parse(m[1]);
      if (typeof j.code === "string") return { code: j.code, done: Number(j.done) || 0, total: Number(j.total) || 0 };
    } catch {
      return null;
    }
  }
  const f = /(streaming|capturing)\s+frame\s+(\d+)\s*\/\s*(\d+)/i.exec(line);
  if (f) return { code: "capture", done: Number(f[2]), total: Number(f[3]) };
  const e = /encoding\s+frame\s+(\d+)\s*\/\s*(\d+)/i.exec(line);
  if (e) return { code: "encode", done: Number(e[1]), total: Number(e[2]) };
  if (/assembling final video/i.test(line)) return { code: "assemble", done: 0, total: 0 };
  return null;
}

const STAGE = {
  compile: { at: 1, words: "Preparing the scenes" },
  extract_video: { at: 2, words: "Reading the video clips" },
  process_audio: { at: 3, words: "Mixing the sound" },
  start_browsers: { at: 4, words: "Starting the recorders" },
  capture: { at: 5, words: "Recording frames" },
  encode: { at: 95, words: "Writing the video file" },
  assemble: { at: 98, words: "Putting picture and sound together" },
};

/**
 * Turns engine events into what the bar shows: the stage in words, the frame, the frames,
 * frames per second, seconds left and a percent that only moves with real work.
 * `now` is passed in so the tests can drive the clock.
 */
export function renderMeter() {
  let stage = null;
  let frame = 0;
  let frames = 0;
  let firstAt = null;
  let firstFrame = 0;
  let percent = 0;
  const recent = [];
  return {
    take(ev, now = Date.now()) {
      if (!ev || !STAGE[ev.code]) return null;
      stage = ev.code;
      if (ev.code === "capture" && ev.total > 0) {
        frames = ev.total;
        frame = Math.min(ev.done, ev.total);
        if (firstAt === null) {
          firstAt = now;
          firstFrame = frame;
        }
        recent.push({ at: now, frame });
        while (recent.length > 2 && now - recent[0].at > 30000) recent.shift();
        percent = Math.max(percent, Math.min(95, 5 + Math.floor((90 * frame) / frames)));
      } else if (ev.code === "encode" && ev.total > 0) {
        percent = Math.max(percent, Math.min(98, 95 + Math.floor((3 * ev.done) / ev.total)));
      } else {
        percent = Math.max(percent, STAGE[ev.code].at);
      }
      return this.now(now);
    },
    /** frames per second over the last half minute, then over the whole capture */
    fps(now = Date.now()) {
      const a = recent[0];
      const b = recent[recent.length - 1];
      if (a && b && b.at - a.at >= 3000 && b.frame > a.frame) return ((b.frame - a.frame) * 1000) / (b.at - a.at);
      if (firstAt !== null && now - firstAt >= 3000 && frame > firstFrame) return ((frame - firstFrame) * 1000) / (now - firstAt);
      return null;
    },
    now(now = Date.now()) {
      const fps = stage === "capture" ? this.fps(now) : null;
      const out = { step: "render", stage, words: STAGE[stage]?.words ?? null, percent };
      if (frames) Object.assign(out, { frame, frames });
      if (fps) Object.assign(out, { fps: Math.round(fps * 10) / 10, leftSeconds: Math.round((frames - frame) / fps + 10) });
      return out;
    },
  };
}

// The engine stores every frame as a picture when it cannot stream them into the video
// (2026-12-07: about 42.7 GB for 11 minutes, with 36.1 GB free). Read from its own message.
export function diskNeed(text) {
  const m = /may need ~?([\d.]+)\s*MB of temporary frame storage, but only ([\d.]+)\s*MB is free(?: at ([^\s]+))?/i.exec(String(text));
  return m ? { needMB: Number(m[1]), freeMB: Number(m[2]), where: m[3] ?? null } : null;
}

const gb = (mb) => `${(mb / 1024).toFixed(1)} GB`;

import { duration } from "../../audio.mjs";

// Local time, as the user reads the clock: video-20260930-1645.mp4
export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

// Where hyperframes writes the video while it renders. Since 0.8.181 it opens
// a temporary folder next to the output file, which on a long project path
// went past the Windows limit (ENAMETOOLONG, DECISIONS 126). hyperframes has
// no flag or variable for that folder, so the render goes to a short folder
// of its own (<tmp>/itv-r/<id>) and the finished MP4 is copied into out/.
export function renderTemp(env = process.env) {
  const root = env.ITV_RENDER_TMP || path.join(os.tmpdir(), "itv-r");
  // what a closed app or a stopped render left behind: only older ones, another
  // render may be running right now
  try {
    const old = Date.now() - 24 * 3600 * 1000;
    for (const name of fs.readdirSync(root)) {
      const p = path.join(root, name);
      if (fs.statSync(p).mtimeMs < old) fs.rmSync(p, { recursive: true, force: true });
    }
  } catch {
    // no such folder yet, or something still locked: the next render tries again
  }
  const dir = path.join(root, randomBytes(4).toString("hex"));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// The engine's switches for every render (DECISIONS 207): frames go straight into the video
// file (streaming capture), also with several recorders at once, so no 40 GB of pictures.
export const RENDER_ENV = { HF_CAPTURE_PARALLEL_STREAM: "true" };
// A draft has half the frames of the video (15 a second): about twice as fast, for checking.
export const DRAFT_FPS = 15;

export function renderArgs(out, quality, { oneWorker = false } = {}) {
  const args = ["render", "-o", out, "--quality", quality];
  if (quality === "draft") args.push("--fps", String(DRAFT_FPS));
  if (oneWorker) args.push("--workers", "1");
  return args;
}

export async function renderVideo(projectDir, { env = process.env, quality = "standard", onProgress = () => {}, signal, run = runHyperframes, browserFor = renderBrowser, measure = duration, clock = () => Date.now(), tickMs = 1000 } = {}) {
  const build = path.join(projectDir, "build");
  if (!fs.existsSync(path.join(build, "index.html"))) throw new Error("Nothing to render yet: build the video first.");
  // The bar shows the download in words only: its percent is the render's.
  const browser = await browserFor({ env, onProgress: (p) => onProgress({ step: "browser", message: p.message ?? "Downloading the render browser" }) });
  const outDir = path.join(projectDir, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `video-${stamp()}.mp4`);
  const tmp = renderTemp(env);
  const tmpFile = path.join(tmp, "video.mp4");
  const t0 = clock();
  const once = async (oneWorker) => {
    const meter = renderMeter();
    let lastSent = 0;
    let lastKey = "";
    return run(renderArgs(tmpFile, quality, { oneWorker }), {
      env,
      cwd: build,
      browser: browser.path,
      signal,
      extraEnv: RENDER_ENV,
      lowPriority: true,
      onLine: (line) => {
        const p = meter.take(engineEvent(line), clock());
        if (!p) return;
        // a new stage at once, frames at most once a second
        const key = `${p.stage}|${p.percent}`;
        if (key !== lastKey && (p.stage !== "capture" || clock() - lastSent >= tickMs || p.frame === p.frames)) {
          lastKey = key;
          lastSent = clock();
          onProgress(p);
        }
      },
    });
  };
  try {
    let r = await once(false);
    // the engine fell back to storing pictures on disk and the disk is too small: one
    // recorder always streams, so the render goes on that way, slower but it finishes
    if (r.code !== 0 && diskNeed(r.tail)) {
      onProgress({ step: "render", stage: "start_browsers", words: "Not enough room for the fast way, recording with one recorder", percent: 4 });
      r = await once(true);
    }
    fs.writeFileSync(path.join(build, "render.log"), r.tail + "\n");
    const room = diskNeed(r.tail);
    if (r.code !== 0 && room) throw new Error(`There is not enough free disk space for the render's working files: it needs about ${gb(room.needMB)} and ${gb(room.freeMB)} is free. Free up some space and press Render again; nothing is lost.`);
    if (r.code !== 0 || !fs.existsSync(tmpFile)) throw new Error(`The render failed: ${r.tail.split("\n").slice(-4).join(" ")}`);
    // copied under another name first: the app closed during the copy never leaves
    // half a video that looks finished (latestVideo reads only video-*.mp4)
    const part = `${file}.part`;
    fs.copyFileSync(tmpFile, part);
    fs.renameSync(part, file);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return { file, seconds: Math.round((await measure(file, env)) * 100) / 100, renderSeconds: Math.round((clock() - t0) / 1000) };
}
