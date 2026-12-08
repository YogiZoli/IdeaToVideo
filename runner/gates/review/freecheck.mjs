// gates/review/freecheck.mjs: the free picture check, run after every preview build (first
// video fixes, DECISIONS 212). No AI and no key: the engine's own layout report says where text
// is cut off or runs off the picture, and each still is looked at for an empty picture. The AI
// picture check (visual.mjs) is optional, off by default, and runs only when asked.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { ffmpegPaths } from "../../tools.mjs";
import { buildDir } from "../build/index.mjs";

export const REPORT = "free-check.json";
// text cut by fewer pixels than this is a descender touching its box, not cut text
export const CUT_PX = 12;
// text further than this outside the picture runs off it
export const OFF_PX = 8;

/** The scene (1-based, as on the stills) a finding of the engine's check belongs to, else null. */
export function sceneNumber(finding) {
  const m = /#scene-(\d+)\b/.exec(String(finding?.selector ?? "")) ?? /(?:^|\/)scene-(\d+)-/.exec(String(finding?.sourceFile ?? "").replace(/\\/g, "/"));
  return m ? Number(m[1]) : null;
}

const quote = (t) => {
  const s = String(t ?? "").replace(/\s+/g, " ").trim();
  return s ? `: "${s.length > 50 ? `${s.slice(0, 50)}...` : s}"` : "";
};

/**
 * Cut and off-picture text from a `hyperframes check --json` report: [{ scene, kind, problem }],
 * one per scene and kind. Pure.
 */
export function textProblems(report, { width = 1920, height = 1080 } = {}) {
  const out = [];
  const seen = new Set();
  const add = (scene, kind, problem) => {
    if (seen.has(`${scene}/${kind}`)) return;
    seen.add(`${scene}/${kind}`);
    out.push({ scene, kind, problem });
  };
  for (const f of report?.layout?.findings ?? []) {
    const scene = sceneNumber(f);
    if (!scene) continue;
    const r = f.rect ?? null;
    const off = r && (r.left < -OFF_PX || r.top < -OFF_PX || r.right > width + OFF_PX || r.bottom > height + OFF_PX);
    if (off && String(f.text ?? "").trim()) {
      add(scene, "off", `text runs off the picture${quote(f.text)}`);
      continue;
    }
    if (f.code === "clipped_text") {
      const by = Math.max(0, ...Object.values(f.overflow ?? {}).map(Number).filter(Number.isFinite));
      if (by >= CUT_PX) add(scene, "cut", `text is cut off${quote(f.text)}`);
    }
  }
  return out.sort((a, b) => a.scene - b.scene);
}

/**
 * Whether a small grey picture (one byte a pixel) is empty: nearly every pixel within a few
 * levels of the most common one. A calm background with one line of text is not empty. Pure.
 */
export function emptyPixels(gray) {
  if (!gray?.length) return true;
  const counts = new Array(256).fill(0);
  for (const p of gray) counts[p]++;
  const common = counts.indexOf(Math.max(...counts));
  let differ = 0;
  for (const p of gray) if (Math.abs(p - common) > 24) differ++;
  return differ < gray.length * 0.004;
}

// The still as 96 x 54 grey pixels, through the bundled ffmpeg.
function grayPixels(file, env) {
  const bin = ffmpegPaths(env)?.ffmpeg;
  if (!bin) return Promise.reject(new Error("The bundled ffmpeg is missing. Reinstall the app."));
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ["-hide_banner", "-loglevel", "error", "-i", file, "-vf", "scale=96:54,format=gray", "-frames:v", "1", "-f", "rawvideo", "-"], { windowsHide: true });
    const parts = [];
    let err = "";
    const timer = setTimeout(() => child.kill(), 20000);
    child.stdout.on("data", (d) => parts.push(d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(Buffer.concat(parts));
      else reject(new Error(`ffmpeg failed: ${err.slice(-300)}`));
    });
  });
}

export function readFreeCheck(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir, "review", REPORT), "utf8"));
  } catch {
    return null;
  }
}

/**
 * The free check of the last build. `only`: the scenes (0-based) that were built again; the
 * other scenes keep what the last check found. Reads build/check.log (lintAndCheck writes it)
 * and the stills. Writes review/free-check.json: { at, checked, problems: [{ scene, kind, problem }] }.
 */
export async function freeCheck(projectDir, { stills, only = null, env = process.env } = {}) {
  const out = buildDir(projectDir);
  const html = fs.existsSync(path.join(out, "index.html")) ? fs.readFileSync(path.join(out, "index.html"), "utf8") : "";
  const width = Number(/data-width="(\d+)"/.exec(html)?.[1]) || 1920;
  const height = Number(/data-height="(\d+)"/.exec(html)?.[1]) || 1080;
  let report = null;
  try {
    report = JSON.parse(fs.readFileSync(path.join(out, "check.log"), "utf8")).report ?? null;
  } catch {
    report = null;
  }
  const mine = only ? new Set(only.map((i) => i + 1)) : null;
  const problems = textProblems(report, { width, height }).filter((p) => !mine || mine.has(p.scene));
  for (const s of stills ?? []) {
    if (mine && !mine.has(s.scene)) continue;
    try {
      if (emptyPixels(await grayPixels(s.file, env))) problems.push({ scene: s.scene, kind: "empty", problem: "the picture is empty" });
    } catch {
      // a still that cannot be read is not a problem of the scene
    }
  }
  const before = mine ? (readFreeCheck(projectDir)?.problems ?? []).filter((p) => !mine.has(p.scene)) : [];
  const all = [...before, ...problems].sort((a, b) => a.scene - b.scene);
  const result = { at: new Date().toISOString(), checked: (stills ?? []).length, problems: all };
  fs.mkdirSync(path.join(projectDir, "review"), { recursive: true });
  fs.writeFileSync(path.join(projectDir, "review", REPORT), JSON.stringify(result, null, 2) + "\n");
  return result;
}
