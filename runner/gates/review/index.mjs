// gates/review: gate 4. Builds the video from the approved scene table
// (assemble.mjs), runs lint + check (0 errors is the condition), and makes the
// contact sheet: one frame just before every scene ends (the landed state; a
// scene builds up over its whole length, so its middle can show half of it),
// tiled by ffmpeg into review/contact.png. The user approves the sheet, then
// renders. The sheet shows no motion; the UI says so.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { assemble } from "../build/assemble.mjs";
import { lintAndCheck, buildDir } from "../build/index.mjs";
import { runHyperframes, resolveBrowser, ffmpegPaths } from "../../tools.mjs";
import { freeCheck } from "./freecheck.mjs";
import { currentAvatar } from "../avatar/index.mjs";
import { changedRows } from "./edit.mjs";

export const COLUMNS = 5;
export const TILE_WIDTH = 384;

// The moment to capture for each scene: 0.2 s before it ends, never before its
// middle. A scene that holds under the next one's transition (Motion profile)
// ends, for this, where the next one starts.
export function landedTimes(mounts) {
  return mounts.map((m, i) => {
    const next = mounts[i + 1];
    const duration = next && next.start < m.start + m.duration ? next.start - m.start : m.duration;
    return Math.round((m.start + Math.max(duration - 0.2, duration / 2)) * 100) / 100;
  });
}

// The page without the camera: each scene out of its wrapper, the camera
// tweens gone. Everything else, the timing included, stays as built.
export function withoutCamera(html) {
  return html
    .replace(/<div id="cam-\d+" class="itv-cam"[^>]*>\s*(<div id="scene-[\s\S]*?<\/div>)\s*<\/div>/g, "$1")
    .replace(/^[ \t]*tl\.fromTo\("#cam-[^\n]*\n/gm, "");
}

// Runs `fn` while build/index.html is the page without the camera, then puts
// the built page back. The camera wrappers (Motion profile) keep the engine's
// snapshot and check from laying out the scenes inside them: the stills came
// out empty, and the check measured every scene as 0 px tall, so the nodes of
// constellation-hub all landed on one line and "overlapped" (Zoltan's tests,
// 2026-10-05 and 2026-10-06; the render was fine both times). The camera only
// moves a few pixels, so the page without it is the one to look at.
export async function withoutCameraPage(out, fn) {
  const index = path.join(out, "index.html");
  const html = fs.readFileSync(index, "utf8");
  const still = withoutCamera(html);
  if (still !== html) fs.writeFileSync(index, still);
  try {
    return await fn(html);
  } finally {
    if (still !== html) fs.writeFileSync(index, html);
  }
}

// The scenes as the built index.html mounts them.
export function mountsOf(html) {
  return [...html.matchAll(/id="scene-(\d+)"[^>]*data-start="([\d.]+)" data-duration="([\d.]+)"/g)].map((m) => ({ n: Number(m[1]), start: Number(m[2]), duration: Number(m[3]) }));
}

export function tileFilter(count, columns = COLUMNS, width = TILE_WIDTH) {
  const cols = Math.min(columns, Math.max(1, count));
  const rows = Math.max(1, Math.ceil(count / cols));
  return `scale=${width}:-1,tile=${cols}x${rows}:padding=6:margin=6:color=0x808080`;
}

const byNumber = (a, b) => a.localeCompare(b, "en", { numeric: true });

export function ffmpeg(args, env) {
  const bin = ffmpegPaths(env)?.ffmpeg;
  if (!bin) return Promise.reject(new Error("The bundled ffmpeg is missing. Reinstall the app."));
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ["-hide_banner", "-loglevel", "error", "-y", ...args], { windowsHide: true });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${err.slice(-400)}`))));
  });
}

// `only`: the scenes (0-based) built again since the last sheet; only their stills are taken
// again, the others stay (first video fixes, DECISIONS 212). The caller checks that the scene
// times did not move (canReuse).
export async function contactSheet(projectDir, { env = process.env, onProgress = () => {}, only = null } = {}) {
  const html = fs.readFileSync(path.join(buildDir(projectDir), "index.html"), "utf8");
  const mounts = mountsOf(html);
  if (!mounts.length) throw new Error("The build has no scenes.");
  const browser = resolveBrowser(env);
  if (!browser) throw new Error("The render browser is not downloaded yet. Use Download now on the Projects page.");
  const review = path.join(projectDir, "review");
  const shots = path.join(review, "snapshots");
  const times = landedTimes(mounts);
  const part = Array.isArray(only) && only.length ? [...new Set(only)].filter((i) => i >= 0 && i < mounts.length).sort((a, b) => a - b) : null;
  const target = part ? path.join(review, "snapshots-new") : shots;
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  onProgress({ step: "snapshots", frames: part ? part.length : mounts.length });
  // The stills are taken without the camera wrappers (withoutCameraPage).
  const r = await withoutCameraPage(buildDir(projectDir), () =>
    runHyperframes(["snapshot", "-o", target, "--at", (part ? part.map((i) => times[i]) : times).join(","), "--no-end", "--describe", "false"], { env, cwd: buildDir(projectDir), browser: browser.path }),
  );
  fs.writeFileSync(path.join(review, "snapshot.log"), r.tail + "\n");
  if (r.code !== 0) throw new Error(`The snapshots failed: ${r.tail.split("\n").slice(-4).join(" ")}`);
  if (part) {
    const fresh = fs.readdirSync(target).filter((f) => f.endsWith(".png")).sort(byNumber);
    if (fresh.length !== part.length) throw new Error(`The snapshots made ${fresh.length} pictures instead of ${part.length}.`);
    const old = fs.readdirSync(shots).filter((f) => /^frame-\d+-at-/.test(f));
    part.forEach((i, k) => {
      const name = old.find((f) => Number(/^frame-(\d+)-/.exec(f)[1]) === i) ?? fresh[k].replace(/^frame-\d+/, `frame-${String(i).padStart(2, "0")}`);
      fs.rmSync(path.join(shots, name), { force: true });
      fs.renameSync(path.join(target, fresh[k]), path.join(shots, name));
    });
    fs.rmSync(target, { recursive: true, force: true });
  }
  const pngs = fs.readdirSync(shots).filter((f) => /^frame-\d+-at-.*\.png$/.test(f)).sort(byNumber);
  if (!pngs.length) throw new Error("The snapshots made no pictures.");
  onProgress({ step: "sheet" });
  const list = path.join(shots, "list.txt");
  fs.writeFileSync(list, pngs.map((f) => `file '${path.join(shots, f).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  const sheet = path.join(review, "contact.png");
  await ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-vf", tileFilter(pngs.length), "-frames:v", "1", sheet], env);
  return { sheet, frames: pngs.length, stills: stillsOf(projectDir), ...(part ? { only: part } : {}) };
}

/**
 * Whether only the changed scenes need new stills: the last build's stills are all there and
 * every scene still lands at the same moment (an edit of a scene's words or type never moves
 * the timing; a new voice or a new plan does). Pure.
 */
export function canReuse(stills, times) {
  return stills.length > 0 && stills.length === times.length && stills.every((s, i) => Math.abs(s.at - times[i]) < 0.02);
}

// The stills of the last build, in scene order, for the UI: one per scene,
// with the moment it shows ("frame-03-at-12.9s.png" -> scene 4 at 12.9 s).
export function stillsOf(projectDir) {
  const shots = path.join(projectDir, "review", "snapshots");
  if (!fs.existsSync(shots)) return [];
  return fs
    .readdirSync(shots)
    .filter((f) => /^frame-\d+-at-[\d.]+s\.png$/.test(f))
    .sort(byNumber)
    .map((f, i) => ({ scene: i + 1, at: Number(/-at-([\d.]+)s\.png$/.exec(f)[1]), file: path.join(shots, f) }));
}

// What a preview was built from (review/built.json), so the next build knows which scenes changed
// (first video fixes, DECISIONS 212): the scene rows, the rest of the table, the look, the voice
// and the avatar clips.
export const BUILT = "built.json";
// The look as far as the picture goes: the footage library's record of which video used a clip
// (with the time it was written) changes on every build, so it never counts as a new look.
function lookKey(look) {
  if (typeof look !== "object" || !look) return JSON.stringify({ id: look ?? null });
  const { iconsRecent, ...rest } = look;
  if (rest.footage?.clips) rest.footage = { ...rest.footage, clips: rest.footage.clips.map(({ used, ...clip }) => clip) };
  return JSON.stringify(rest);
}
export function builtState(projectDir, look) {
  const { scenes = [], ...rest } = JSON.parse(fs.readFileSync(path.join(projectDir, "scenes.json"), "utf8"));
  const a = currentAvatar(projectDir);
  const voice = path.join(projectDir, "audio", "vo_bgm.mp3");
  return {
    scenes,
    rest: JSON.stringify(rest),
    look: lookKey(look),
    voice: fs.existsSync(voice) ? fs.statSync(voice).size : 0,
    layout: JSON.stringify(a?.layout ?? null),
    avatar: (a?.segments ?? []).map((g) => ({ name: g.name, file: g.file, start: g.start, duration: g.duration, hidden: !!g.hidden })),
  };
}
export function readBuilt(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir, "review", BUILT), "utf8"));
  } catch {
    return null;
  }
}

/**
 * The scenes (0-based) to build again, or null for the whole preview: only the scene rows
 * changed, or an avatar clip was turned on or off (the scenes under it). Anything else (the
 * look, the voice, the footage, a new plan, the avatar clips themselves) builds it whole. Pure.
 */
export function changedScenes(prev, now, mounts) {
  if (!prev || prev.rest !== now.rest || prev.look !== now.look || prev.voice !== now.voice || prev.layout !== now.layout) return null;
  const rows = changedRows(prev.scenes, now.scenes);
  if (rows === null) return null;
  const same = (g, h) => g.name === h.name && g.file === h.file && g.start === h.start && g.duration === h.duration;
  if (prev.avatar.length !== now.avatar.length || prev.avatar.some((g, k) => !same(g, now.avatar[k]))) return null;
  const toggled = now.avatar.filter((g, k) => g.hidden !== prev.avatar[k].hidden);
  for (const g of toggled) mounts.forEach((m, i) => { if (m.start < g.start + g.duration - 0.05 && m.start + m.duration > g.start + 0.05) rows.push(i); });
  const all = [...new Set(rows)].sort((x, y) => x - y);
  return all.length ? all : null;
}

// Gate 4: build, check, sheet, and the free check (cut text, text off the picture, an empty
// picture). After edits on the Preview only the changed scenes are checked and photographed
// again when the timing did not move, which takes seconds instead of a minute (first video
// fixes, DECISIONS 212). The page itself is always written whole: that is fast.
export async function buildAndReview(projectDir, { env = process.env, language, title, look, onProgress = () => {} } = {}) {
  onProgress({ step: "build" });
  const now = builtState(projectDir, look);
  const built = await assemble(projectDir, { env, language, title, look });
  const mounts = mountsOf(fs.readFileSync(path.join(buildDir(projectDir), "index.html"), "utf8"));
  const times = landedTimes(mounts);
  const changed = changedScenes(readBuilt(projectDir), now, mounts);
  const part = changed && canReuse(stillsOf(projectDir), times) && fs.existsSync(path.join(projectDir, "review", "contact.png")) ? changed.filter((i) => i < times.length) : null;
  // a failed build must not leave the old record behind: the next one would trust stills it has not made
  fs.rmSync(path.join(projectDir, "review", BUILT), { force: true });
  await lintAndCheck(projectDir, { env, onProgress, at: part ? part.map((i) => times[i]) : null });
  const sheet = await contactSheet(projectDir, { env, onProgress, only: part });
  onProgress({ step: "free-check" });
  const free = await freeCheck(projectDir, { stills: sheet.stills, only: part, env });
  fs.writeFileSync(path.join(projectDir, "review", BUILT), JSON.stringify(now) + "\n");
  return { scenes: built.scenes, seconds: built.seconds, notes: built.notes ?? [], transitions: (built.transitions ?? []).map((t) => t.type), icons: built.icons ?? [], ...sheet, rebuilt: part ? part.length : built.scenes, free };
}
