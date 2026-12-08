// gates/avatar: gate 5, optional. An avatar says the opening and/or the
// closing of the video, full screen, on the theme's background color, lip-
// synced to the video's own narration (DECISIONS 47, 61). The clips land in
// avatar/ with avatar.json; the assembler puts them over the first and the last
// scene, so the video is built again at gate 4 and rendered.
//
// A clip is cut from the narration exactly where its scene starts and ends
// (the scene table's timing), so it fits the video to the frame.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { sceneTimes, baseTheme } from "../build/assemble.mjs";
import { duration, bins } from "../../audio.mjs";
import * as heygen from "../../providers/avatar/heygen.mjs";
import { isShort } from "../../shorts/index.mjs";
import { patiently } from "../../providers/retry.mjs";
import { createHash } from "node:crypto";

export const SEGMENTS = { open: { label: "Opening", scene: "first" }, close: { label: "Closing", scene: "last" } };

// Where and how the avatar sits (Zoltan, 2026-10-01): a default in Settings,
// changeable per video. cutout = transparent background (HeyGen WebM), the
// person only; circle and card crop the face out of a normal clip, so they
// need no background removal and nothing is stretched; full = the whole frame.
// overlay = the channel recipe's rule (docs/BUILD_PLAN.md): the transparent clip
// laid over the frame 1:1, no mask, no resize, no new place.
export const STYLES = ["cutout", "circle", "card", "full", "overlay"];
export const POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
export const SIZES = ["small", "medium", "large"];
export const DEFAULT_LAYOUT = { style: "cutout", position: "bottom-right", size: "medium" };

export function normalizeLayout(l = {}) {
  return {
    style: STYLES.includes(l?.style) ? l.style : DEFAULT_LAYOUT.style,
    position: POSITIONS.includes(l?.position) ? l.position : DEFAULT_LAYOUT.position,
    size: SIZES.includes(l?.size) ? l.size : DEFAULT_LAYOUT.size,
  };
}

const r3 = (x) => Math.round(x * 1000) / 1000;
const read = (projectDir, f) => JSON.parse(fs.readFileSync(path.join(projectDir, f), "utf8"));
export const avatarDir = (projectDir) => path.join(projectDir, "avatar");
const avatarJson = (projectDir) => path.join(avatarDir(projectDir), "avatar.json");

export function currentAvatar(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(avatarJson(projectDir), "utf8"));
  } catch {
    return null;
  }
}

// The talk inside a scene's stretch (DECISIONS 212): from just before its first
// word to just after its last, never over a comment-call clip or the end
// screen that plays there. The first video's closing clip ran 41 s for 3 s of
// words: the rest was a silent moving head over the end clip and end screen.
// gaps: [{start, end}] where the narrator is not the one speaking.
export const SPEECH_PAD = { before: 0.15, after: 0.35 };
export function speechWindow(words, start, end, gaps = []) {
  let pieces = [{ a: start, b: end }];
  for (const g of gaps) {
    pieces = pieces.flatMap((p) => (g.end <= p.a || g.start >= p.b ? [p] : [{ a: p.a, b: g.start }, { a: g.end, b: p.b }].filter((x) => x.b - x.a > 0.05)));
  }
  let best = null;
  for (const p of pieces) {
    const said = (words ?? []).filter((w) => w.start >= p.a - 0.05 && w.start < p.b);
    if (said.length && (!best || said.length > best.said.length)) best = { p, said };
  }
  if (!best) return null;
  const a = Math.max(best.p.a, best.said[0].start - SPEECH_PAD.before);
  const b = Math.min(best.p.b, Math.max(...best.said.map((w) => w.end)) + SPEECH_PAD.after);
  return b - a > 0.3 ? { start: r3(a), duration: r3(b - a) } : null;
}

const SLOTS = ["start", "middle", "end"];
const SLOT_LABEL = { start: "start", middle: "middle", end: "end" };
const readOr = (projectDir, f, fallback) => {
  try {
    return read(projectDir, f);
  } catch {
    return fallback;
  }
};

// Where the avatar can speak, from the approved scene table: the opening, every
// comment call the narrator says (start, middle, end, as in cta.json), and the
// closing, each cut to its words. Beside them the call places a ready clip
// fills (the Identity's segments: HeyGen clips and own camera recordings), and
// the Identity's clips that could fill them instead.
export async function avatarPlan(projectDir, { env = process.env, identityDir = null, library = [] } = {}) {
  const scenes = read(projectDir, "scenes.json").scenes ?? [];
  const sentences = read(projectDir, "sentences.json");
  if (!scenes.length) throw new Error("There is no scene table yet.");
  const total = r3(await duration(path.join(projectDir, "audio", "vo_bgm.mp3"), env));
  const times = sceneTimes(scenes, sentences, total);
  const words = readOr(projectDir, "words.json", []);
  const voice = readOr(projectDir, "audio/voice.json", {});
  const gaps = [...(voice.inserts ?? []).map((x) => ({ start: x.start, end: x.end })), ...(voice.endScreen ? [{ start: voice.endScreen.start, end: voice.endScreen.start + voice.endScreen.seconds }] : [])];
  const last = scenes.length - 1;
  const places = [{ name: "open", label: SEGMENTS.open.label, scene: 0 }];
  scenes.forEach((sc, i) => {
    if (!sc.call || i === 0 || i === last) return;
    const slot = SLOTS.includes(sc.call.slot) ? sc.call.slot : "middle";
    places.push({ name: `call-${slot}`, label: `Comment call ${sc.call.keyword ?? ""} (${SLOT_LABEL[slot]})`.replace("  ", " "), scene: i, slot, keyword: sc.call.keyword ?? null });
  });
  if (last > 0) places.push({ name: "close", label: scenes[last].call ? `Closing, with the comment call ${scenes[last].call.keyword ?? ""}`.trim() : SEGMENTS.close.label, scene: last });
  const seen = new Set();
  const segments = [];
  for (const p of places) {
    if (seen.has(p.name)) continue;
    seen.add(p.name);
    const t = times[p.scene];
    const w = speechWindow(words, t.start, t.start + t.duration, gaps);
    if (w) segments.push({ ...p, ...w, scene: { start: t.start, duration: t.duration } });
  }
  // the call places a clip fills: what is in the video now, and what could be
  const script = readOr(projectDir, "script.json", {});
  const clips = (script.segmentCalls ?? []).map((c) => {
    const placed = (voice.inserts ?? []).find((x) => x.slot === c.slot);
    return { slot: c.slot, keyword: c.keyword, segmentId: c.segmentId ?? null, name: c.name ?? null, file: c.file, seconds: placed?.seconds ?? c.seconds, start: placed?.start ?? null };
  });
  const current = currentAvatar(projectDir);
  // clips made before the cut to the words: the free cut shortens them
  const trimmable = [];
  for (const s of current?.segments ?? []) {
    const w = segments.find((x) => x.name === s.name);
    if (w && current.voBytes === voBytesOr(projectDir) && s.duration - w.duration > 1 && w.start >= s.start - 0.05 && w.start + w.duration <= s.start + s.duration + 0.05) trimmable.push({ name: s.name, label: s.label, from: s.duration, to: w.duration });
  }
  return { segments, current, clips, library: identityDir ? library : [], trimmable };
}

const voBytesOr = (projectDir) => {
  try {
    return voBytes(projectDir);
  } catch {
    return null;
  }
};

// The free cut (DECISIONS 212): a clip made over a whole scene is cut to the
// words, here on this computer. The full clip stays beside it (<name>.full.<ext>).
export async function trimAvatarClips(projectDir, { env = process.env } = {}) {
  const a = currentAvatar(projectDir);
  if (!a?.segments?.length) throw new Error("There are no avatar clips yet.");
  const plan = await avatarPlan(projectDir, { env });
  const done = [];
  const segments = [];
  for (const s of a.segments) {
    const t = plan.trimmable.find((x) => x.name === s.name);
    const w = plan.segments.find((x) => x.name === s.name);
    if (!t || !w) {
      segments.push(s);
      continue;
    }
    const src = path.join(projectDir, s.file);
    const ext = path.extname(s.file);
    const full = path.join(avatarDir(projectDir), `${s.name}.full${ext}`);
    if (!fs.existsSync(full)) fs.copyFileSync(src, full);
    const offset = r3(w.start - s.start);
    const part = `${src}.part${ext}`;
    const webm = ext === ".webm";
    // only the end goes: a copy, exact enough at the end; a new start needs a new encode
    const args = offset < 0.05
      ? ["-i", full, "-t", String(w.duration), "-c", "copy", part]
      : [...(webm ? ["-c:v", "libvpx-vp9"] : []), "-i", full, "-ss", String(offset), "-t", String(w.duration), ...(webm ? ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "30", "-c:a", "libopus"] : ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac"]), part];
    await ffmpeg(args, env);
    fs.renameSync(part, src);
    segments.push({ ...s, start: w.start, duration: w.duration, trimmedFrom: s.trimmedFrom ?? s.duration });
    done.push({ name: s.name, from: s.duration, to: w.duration });
  }
  const record = { ...a, segments };
  fs.writeFileSync(avatarJson(projectDir), JSON.stringify(record, null, 2) + "\n");
  return { avatar: record, trimmed: done };
}

// One clip out of the video, the others stay (DECISIONS 212).
export function removeAvatarClip(projectDir, name) {
  const a = currentAvatar(projectDir);
  const s = a?.segments?.find((x) => x.name === name);
  if (!s) throw new Error("This avatar clip is already gone.");
  for (const f of fs.readdirSync(avatarDir(projectDir))) if (f.startsWith(`${name}.`)) fs.rmSync(path.join(avatarDir(projectDir), f), { force: true });
  const segments = a.segments.filter((x) => x.name !== name);
  if (!segments.length) {
    removeAvatar(projectDir);
    return null;
  }
  const record = { ...a, segments };
  fs.writeFileSync(avatarJson(projectDir), JSON.stringify(record, null, 2) + "\n");
  return record;
}

// The narration moved under the clips (a comment-call clip swapped or taken
// out, rejoinVoice): every avatar clip keeps its words, at their new time.
export function shiftAvatar(projectDir, shift) {
  const a = currentAvatar(projectDir);
  if (!a?.segments?.length) return null;
  const record = { ...a, voBytes: voBytes(projectDir), segments: a.segments.map((s) => ({ ...s, start: shift(s.start) })) };
  fs.writeFileSync(avatarJson(projectDir), JSON.stringify(record, null, 2) + "\n");
  return record;
}

function ffmpeg(args, env) {
  const { ffmpeg: bin } = bins(env);
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ["-hide_banner", "-loglevel", "error", "-y", ...args], { windowsHide: true });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${err.slice(-300)}`))));
  });
}

// The narration (no music) of one stretch, as an mp3 for upload.
export async function cutNarration(projectDir, { start, duration: seconds }, out, { env = process.env } = {}) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await ffmpeg(["-ss", String(start), "-t", String(seconds), "-i", path.join(projectDir, "audio", "vo.mp3"), "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", out], env);
  return out;
}

const voBytes = (projectDir) => fs.statSync(path.join(projectDir, "audio", "vo.mp3")).size;

const pendingFile = (projectDir) => path.join(avatarDir(projectDir), "pending.json");
function readPending(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(pendingFile(projectDir), "utf8"));
  } catch {
    return {};
  }
}
function writePending(projectDir, pending) {
  fs.mkdirSync(avatarDir(projectDir), { recursive: true });
  fs.writeFileSync(pendingFile(projectDir), JSON.stringify(pending, null, 2) + "\n");
}

// Gate 5: make the clips. `which` = ["open", "close"] or one of them.
export async function makeAvatar({ projectDir, apiKey, lookId, which = ["open", "close"], identityDir = null, look, layout: wanted, engine: wantedEngine, lookEngines, env = process.env, fetchImpl = fetch, sleep, onProgress = () => {} }) {
  const layout = normalizeLayout(wanted);
  const transparent = layout.style === "cutout" || layout.style === "overlay";
  let format = transparent ? "webm" : "mp4";
  const pick = heygen.chooseEngine(wantedEngine, lookEngines);
  // a Short's avatar is framed 9:16 by HeyGen when it is made, and composited 1:1 as it comes (DECISIONS 188)
  let aspect = "16:9";
  try {
    aspect = isShort(JSON.parse(fs.readFileSync(path.join(projectDir, "project.json"), "utf8"))) ? "9:16" : "16:9";
  } catch {
    aspect = "16:9";
  }
  const engine = pick.engine;
  let note = pick.note;
  if (!lookId) throw new Error("Choose an avatar first.");
  const plan = await avatarPlan(projectDir, { env });
  const chosen = plan.segments.filter((s) => which.includes(s.name));
  if (!chosen.length) throw new Error("Choose when the avatar speaks: the opening, a comment call or the closing.");
  const dir = avatarDir(projectDir);
  const background = baseTheme(look).bg;
  const retry = { label: "HeyGen", onRetry: (x) => onProgress({ step: "retry", ...x }), ...(sleep ? { sleep } : {}) };
  // Orders already placed (and paid) for exactly this clip: a run that failed
  // or was stopped while HeyGen worked picks them up instead of ordering
  // again (2026-10-06). avatar/pending.json, cleared when all clips are in.
  const pending = readPending(projectDir);
  const jobs = [];
  for (const [i, seg] of chosen.entries()) {
    onProgress({ step: "upload", segment: seg.label, n: i + 1, of: chosen.length });
    const audio = await cutNarration(projectDir, seg, path.join(dir, `${seg.name}.mp3`), { env });
    const key = createHash("sha256").update(JSON.stringify({ lookId, engine, audio: createHash("sha256").update(fs.readFileSync(audio)).digest("hex"), background, style: layout.style })).digest("hex").slice(0, 32);
    const before = pending[seg.name];
    if (before?.key === key && before.id) {
      if (before.note) note = before.note;
      if (before.format === "mp4" && format === "webm") layout.style = "card";
      jobs.push({ seg, id: before.id, format: before.format, reused: true });
      continue;
    }
    const assetId = await patiently(() => heygen.uploadAudio({ apiKey, file: audio, fetchImpl }), retry);
    const title = `IdeaToVideo ${path.basename(projectDir)} ${seg.name}`;
    let id;
    let fmt = format;
    try {
      id = await patiently(() => heygen.createVideo({ apiKey, avatarId: lookId, audioAssetId: assetId, background, title, format, full: layout.style === "full", engine, aspect, fetchImpl }), retry);
    } catch (e) {
      // the recipe's rule has no second way: a look without transparency is refused
      if (layout.style === "overlay" && heygen.noMatting(e)) throw new Error("This avatar look has no transparent output at HeyGen, and the channel's recipe needs it. Choose another look in the recipe.");
      // an older look without background removal: a card instead, said plainly
      if (format !== "webm" || !heygen.noMatting(e)) throw e;
      format = "mp4";
      fmt = "mp4";
      layout.style = "card";
      note = [note, "This look has no background removal at HeyGen, so it is shown as a card instead of a cut-out."].filter(Boolean).join(" ");
      id = await patiently(() => heygen.createVideo({ apiKey, avatarId: lookId, audioAssetId: assetId, background, title, format, engine, aspect, fetchImpl }), retry);
    }
    pending[seg.name] = { key, id, format: fmt, note, at: new Date().toISOString() };
    writePending(projectDir, pending);
    jobs.push({ seg, id, format: fmt });
  }
  const done = [];
  // only the clips asked for are made again; the others stay (DECISIONS 212)
  const names = new Set(chosen.map((s) => s.name));
  for (const f of fs.readdirSync(dir)) {
    const m = /^(.+?)(\.full)?\.(mp4|webm)$/.exec(f);
    if (m && names.has(m[1])) fs.rmSync(path.join(dir, f), { force: true });
  }
  for (const [i, { seg, id, format: fmt, reused }] of jobs.entries()) {
    const out = path.join(dir, `${seg.name}.${fmt}`);
    try {
      await heygen.waitAndDownload({ apiKey, id, out, fetchImpl, ...(sleep ? { sleep } : {}), onStatus: (status) => onProgress({ step: "heygen", segment: seg.label, status, n: i + 1, of: jobs.length, ...(reused ? { reused: true } : {}) }) });
    } catch (e) {
      // HeyGen gave up on this order: the next run orders it again
      if (/could not make the avatar clip/i.test(e.message)) {
        delete pending[seg.name];
        writePending(projectDir, pending);
      }
      throw e;
    }
    done.push({ name: seg.name, label: seg.label, start: seg.start, duration: seg.duration, file: `avatar/${seg.name}.${fmt}`, videoId: id, ...(reused ? { reused: true } : {}) });
  }
  const before = currentAvatar(projectDir);
  const kept = before && before.voBytes === voBytes(projectDir) ? (before.segments ?? []).filter((s) => !names.has(s.name) && fs.existsSync(path.join(projectDir, s.file))) : [];
  const order = plan.segments.map((s) => s.name);
  const segments = [...kept, ...done].sort((x, y) => order.indexOf(x.name) - order.indexOf(y.name));
  const formats = new Set(segments.map((x) => path.extname(x.file)));
  const record = { lookId, engine, background, format: formats.has(".mp4") ? "mp4" : "webm", layout, note, voBytes: voBytes(projectDir), segments, at: new Date().toISOString() };
  fs.writeFileSync(avatarJson(projectDir), JSON.stringify(record, null, 2) + "\n");
  fs.rmSync(pendingFile(projectDir), { force: true });
  return record;
}

// A new place or size, or another style, for the clips already made: no new
// HeyGen video, no cost. Only a cut-out needs clips with transparency.
export function setLayout(projectDir, wanted) {
  const a = currentAvatar(projectDir);
  if (!a) throw new Error("There are no avatar clips yet.");
  const layout = normalizeLayout(wanted);
  if (layout.style === "cutout" && a.format !== "webm") throw new Error("A cut-out needs clips with a transparent background. Make the clips again with Cut-out chosen.");
  const record = { ...a, layout };
  fs.writeFileSync(avatarJson(projectDir), JSON.stringify(record, null, 2) + "\n");
  return record;
}

export function removeAvatar(projectDir) {
  fs.rmSync(avatarDir(projectDir), { recursive: true, force: true });
}

// For the assembler: the clips, if they still belong to this narration.
export function avatarClips(projectDir) {
  const a = currentAvatar(projectDir);
  if (!a?.segments?.length) return [];
  if (a.voBytes !== voBytes(projectDir)) throw new Error("The avatar clips were made for an earlier voice. Make them again on the 4. Avatar tab, or remove them there.");
  for (const s of a.segments) if (!fs.existsSync(path.join(projectDir, s.file))) throw new Error(`The avatar clip ${s.file} is missing. Make it again on the 4. Avatar tab.`);
  // a clip hidden on the Preview's Edit stays on disk and out of the video (DECISIONS 212)
  return a.segments.filter((s) => !s.hidden).map((s) => ({ ...s, layout: normalizeLayout(a.layout ?? { style: "full" }) }));
}
