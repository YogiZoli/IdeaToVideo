// timings.mjs: how long each long step takes on this computer, so the UI can
// show an honest progress bar and time left (Zoltan, 2026-09-30: "progress %,
// how far in time to finish, even 'finishing now' matters, be accurate").
//
// Each step has a size unit (a minute of script, a sentence, a scene); the
// runner records seconds per unit after every run in <data>/timings.json and
// estimates the next run from the median of the last five. Before the first
// run the defaults below apply: measured on 2026-09-30 (Gemini 3.5 Flash,
// ElevenLabs, a 4-core laptop).

import fs from "node:fs";
import path from "node:path";
import { dataDir } from "./tools.mjs";

export const DEFAULTS = {
  script: { perUnit: 9, min: 8 }, // per minute of script (1 min: 9 s)
  research: { perUnit: 45, min: 20 }, // per brief; a guess until the first real run
  voice: { perUnit: 1.6, min: 5 }, // per sentence (11 sentences: 17 s)
  scenes: { perUnit: 2.6, min: 8 }, // per sentence (11 sentences: 28 s)
  refill: { perUnit: 6, min: 4 }, // per call
  build: { perUnit: 3.3, min: 20 }, // per scene (11 scenes: 36 s)
  music: { perUnit: 0.5, min: 20 }, // retired: counted per minute-long piece, said 20 s for an 8 minute video
  "music-length": { perUnit: 0.2, min: 20 }, // per second of video (8 min of music: 95 s, measured 2026-10-05)
  remix: { perUnit: 6, min: 5 }, // per music change (a new mix)
  avatar: { perUnit: 15, min: 90 }, // per second of avatar clips (HeyGen renders)
  render: { perUnit: 1.5, min: 20 }, // retired 2026-12-08: disk capture, setup counted per second (an 11 minute video said 38 minutes)
  // DECISIONS 207: streaming capture; the setup (about 45 s) is counted once, not per second of video
  "render-stream": { perUnit: 1.2, min: 20, fixed: 45 }, // per second of video, Standard (30 frames a second)
  "render-draft": { perUnit: 0.6, min: 20, fixed: 45 }, // per second of video, Draft (15 frames a second)
  "brand-preview": { perUnit: 3, min: 12 }, // per scene of the sample (5 scenes: 15 s, measured 2026-10-02)
  "motion-preview": { perUnit: 8, min: 30 }, // per scene of the sample, a draft render (6 scenes, 18 s of video)
  "broll-plan": { perUnit: 25, min: 15 }, // per plan (one AI call, a guess until measured)
  "broll-make": { perUnit: 45, min: 90 }, // per clip (HeyGen makes them side by side; a guess until the first real clip)
};
const KEEP = 5;

const file = (env) => path.join(dataDir(env), "timings.json");

function load(env) {
  try {
    return JSON.parse(fs.readFileSync(file(env), "utf8"));
  } catch {
    return {};
  }
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

// Expected seconds for a step of `units` size.
export function expectSeconds(step, units, { env = process.env } = {}) {
  const d = DEFAULTS[step];
  if (!d) throw new Error(`No timing for ${step}`);
  const seen = load(env)[step];
  const perUnit = Array.isArray(seen) && seen.length ? median(seen) : d.perUnit;
  return Math.round(Math.max(d.min, (d.fixed ?? 0) + perUnit * Math.max(1, units)));
}

/** Has this computer done this step before? */
export function wasMeasured(step, { env = process.env } = {}) {
  const seen = load(env)[step];
  return Array.isArray(seen) && seen.length > 0;
}

// After a successful run: remember seconds per unit (last KEEP runs).
export function recordTiming(step, seconds, units, { env = process.env } = {}) {
  if (!DEFAULTS[step] || !(seconds > 0) || !(units > 0)) return;
  const all = load(env);
  // a fixed part (the render's setup) is not spread over the units
  const per = Math.max(0.01, (seconds - (DEFAULTS[step].fixed ?? 0)) / units);
  all[step] = [...(all[step] ?? []), Math.round(per * 1000) / 1000].slice(-KEEP);
  try {
    fs.mkdirSync(path.dirname(file(env)), { recursive: true });
    fs.writeFileSync(file(env), JSON.stringify(all, null, 2) + "\n");
  } catch {
    // an estimate is a nice-to-have; never fail a step over it
  }
}

// Runs fn, tells the UI up front how long it should take, records the time.
export async function timed(step, units, emit, fn, { env = process.env } = {}) {
  const expect = expectSeconds(step, units, { env });
  // measured: this computer has done this step before, so the number is its own, not a guess
  // (DECISIONS 207: the bar shows a time left only when it rests on something real)
  emit({ event: "progress", step: "estimate", timing: step, expectSeconds: expect, measured: wasMeasured(step, { env }) });
  const t0 = Date.now();
  const r = await fn();
  recordTiming(step, (Date.now() - t0) / 1000, units, { env });
  return r;
}
