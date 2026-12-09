// channels/night.mjs: the Night shift's files (DECISIONS 182). The videos of one Identity that can
// still be made, grouped as they belong together, and the shift itself in one file, so a restart
// goes on and the morning list is there. The steps run in the window (app/src/lib/night.svelte.ts),
// through the same commands as always.

import fs from "node:fs";
import path from "node:path";
import { loadProject, saveProject, writeJson, appendLog, readBrief } from "../project.mjs";
import { loadRecipe, recipeFor, defaultRecipe } from "./recipe.mjs";
import { formatOf } from "../shorts/index.mjs";
import { expectSeconds } from "../timings.mjs";

export const NIGHT_FILE = "night-shift.json";

const WORDS_PER_MINUTE = 150; // as the script gate counts a script's length

/** The words of a script, without its Markdown headings and marks: what is read aloud. */
export function spokenText(markdown) {
  return String(markdown ?? "")
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n")
    .replace(/[*_`>|[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const sentencesOf = (text) => Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length);

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/**
 * What one video asks of the night (DECISIONS 217): its script approved by you or not, its format,
 * its length in seconds, the seconds still to work on this computer (the steps left, from this
 * computer's own measured timings, runner/timings.mjs), and the ElevenLabs characters its voice
 * will read. A lesson with no recipe yet is counted with its Identity's, as night-prepare gives it.
 */
export function nightNeeds(dir, p, identityRecipe = null, { env = process.env } = {}) {
  const recipe = p.recipe ?? identityRecipe ?? defaultRecipe({});
  const format = formatOf(p.recipe ?? identityRecipe ?? recipe);
  const md = fs.existsSync(path.join(dir, "script.md")) ? fs.readFileSync(path.join(dir, "script.md"), "utf8") : "";
  const text = spokenText(md);
  const words = text ? text.split(" ").length : 0;
  const voice = readJsonFile(path.join(dir, "audio", "voice.json"));
  const brief = readBrief(dir);
  const targetMin = p.series ? (brief?.targetLengthMin ?? recipe.targetLengthMin) : recipe.targetLengthMin;
  const seconds = Math.round(voice?.seconds > 0 ? voice.seconds : words ? (words / WORDS_PER_MINUTE) * 60 : (Number(targetMin) || 1) * 60);
  const sentences = text ? sentencesOf(text) : Math.max(1, Math.round(seconds / 4));
  const gate = (g) => p.gates?.[g]?.state;
  const done = (g) => gate(g) === "approved" || gate(g) === "skipped";
  let work = 0;
  if (!done("voice") && gate("voice") !== "pending") work += expectSeconds("voice", sentences, { env });
  if (!done("scenes")) work += expectSeconds("scenes", sentences, { env });
  if (!done("review") && gate("review") !== "pending") work += expectSeconds("build", sentences, { env });
  if (p.render?.state !== "done") work += expectSeconds("render-stream", seconds, { env });
  const voiceLeft = !done("voice") && gate("voice") !== "pending";
  const elevenChars = voiceLeft && recipe.voice?.provider === "elevenlabs" ? text.length : 0;
  const avatar = !!(recipe.avatar?.on && !recipe.freeOnly && !done("avatar"));
  const approved = !!p.scriptApproved;
  const reason = approved ? null : md.trim() ? "Its script is not approved by you yet." : "It has no script yet.";
  return { approved, reason, format, seconds, workSeconds: Math.round(work), elevenChars, avatar };
}

/** Every video not finished yet, by playlist or week batch, in their order. */
export function nightCandidates(projectsDir, identityDir = null, { env = process.env } = {}) {
  if (!projectsDir || !fs.existsSync(projectsDir)) return { groups: [] };
  let identityRecipe = null;
  try {
    // as night-prepare will give it: the Identity's recipe, its script side
    identityRecipe = identityDir ? recipeFor(loadRecipe(identityDir) ?? defaultRecipe({}), "script") : null;
  } catch {
    identityRecipe = null; // a damaged recipe: counted with the default one
  }
  const groups = new Map();
  for (const name of fs.readdirSync(projectsDir)) {
    const dir = path.join(projectsDir, name);
    let p;
    try {
      if (!fs.statSync(dir).isDirectory()) continue;
      p = loadProject(dir);
    } catch {
      continue; // not a project folder
    }
    if (p.render?.state === "done" && p.gates?.review?.state === "approved") continue;
    // recordings are edited in RecCut, never at night (DECISIONS 184)
    if (p.recipe?.engine === "recorded") continue;
    const key = p.series ? `playlist:${p.series.courseSlug}` : p.queue ? `batch:${p.queue.batch}` : "other";
    const title = p.series ? `Playlist: ${p.series.courseTitle ?? p.series.courseSlug}` : p.queue ? `Week batch ${String(p.queue.batch).slice(0, 10)}` : "Other videos";
    if (!groups.has(key)) groups.set(key, { key, title, videos: [] });
    groups.get(key).videos.push({ dir, title: p.title, status: p.status, position: p.series?.playlistPosition ?? p.queue?.position ?? null, createdAt: p.createdAt ?? "", engine: p.recipe?.engine ?? "script", ...nightNeeds(dir, p, identityRecipe, { env }) });
  }
  // the playlist order and the date, never a format first (DECISIONS 217)
  const order = (g) => (g.key === "other" ? 2 : g.key.startsWith("playlist:") ? 0 : 1);
  const list = [...groups.values()].sort((a, b) => order(a) - order(b) || a.title.localeCompare(b.title));
  for (const g of list) g.videos.sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9) || String(a.createdAt).localeCompare(String(b.createdAt)));
  return { groups: list };
}

export function loadShift(projectsDir) {
  if (!projectsDir) return null;
  try {
    const s = JSON.parse(fs.readFileSync(path.join(projectsDir, NIGHT_FILE), "utf8"));
    return Array.isArray(s?.items) ? s : null;
  } catch {
    return null; // none yet, or a damaged file: no shift to go on with
  }
}

export function saveShift(projectsDir, shift) {
  if (!projectsDir) throw new Error("There is no videos folder for the night shift.");
  fs.mkdirSync(projectsDir, { recursive: true });
  writeJson(path.join(projectsDir, NIGHT_FILE), shift);
  return shift;
}

export function clearShift(projectsDir) {
  if (projectsDir) fs.rmSync(path.join(projectsDir, NIGHT_FILE), { force: true });
  return {};
}

/**
 * A video the Night shift can run, checked again right before it runs (DECISIONS 217): only a script
 * you approved yourself (`scriptApproved`, DECISIONS 203). Saving the script since then cleared it,
 * so such a video is left as it is: nothing is written, not even a recipe. A lesson imported from a
 * playlist has no recipe yet, so it gets its Identity's now. A video that has one keeps it.
 */
export function prepareForNight(projectDir, identityDir) {
  const p = loadProject(projectDir);
  if (!p.scriptApproved) return { approved: false, recipe: p.recipe ?? null };
  if (p.recipe) return { approved: true, recipe: p.recipe };
  const recipe = recipeFor(loadRecipe(identityDir) ?? defaultRecipe({}), "script", { language: p.language });
  saveProject(projectDir, { ...p, recipe });
  appendLog(projectDir, "night shift: took the Identity's recipe");
  return { approved: true, recipe };
}
