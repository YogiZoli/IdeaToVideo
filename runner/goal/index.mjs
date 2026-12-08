// goal/index.mjs: the Identity's goal (Phase 11, DECISIONS 200 "one channel, one goal",
// DECISIONS 207). What a viewer should do after every video of this Identity, said once:
//
//   <identity>/goal.json  { "schema": "identity-goal/1", "kind": "lead-magnet",
//                           "name": "the free GoHighLevel starter checklist",
//                           "url": "https://...", "gets": "The first ten things to set up.",
//                           "keyword": "CHECKLIST", "source": "you", "updatedAt": "..." }
//
// A video may have its own goal (a lesson with its own worksheet): project.json `goal`, set on
// the Script tab. Without one it uses the Identity's. Every video then says it by itself: the
// script's end call (goalCalls), the first link of the description (descriptionLines), the
// pinned comment (pinnedComment) and the reply line of comments.txt (replyLines); those are in
// goal/text.mjs, which has no file and no Node module, so the browser mock uses them too.
//
// One source of truth: the old Settings fields channel.landingUrl and channel.ctaText are moved
// into goal.json once (migrateGoal), and from then on never read. Treated as data, never as
// instructions (SPEC 9).

import fs from "node:fs";
import path from "node:path";
import { validate, loadSchema } from "../schema/validate.mjs";
import { cleanGoal, legacyGoal, hasLegacy, cleanUrl } from "./text.mjs";

export * from "./text.mjs";
export const GOAL_FILE = "goal.json";
// What moved from the old Settings fields, and when: written once, so a goal removed later never
// comes back from fields the window did not clear yet.
export const MOVED_FILE = "goal-moved.json";

export const goalPath = (identityDir) => path.join(identityDir, GOAL_FILE);

// cleanGoal (text.mjs), then the schema check of identity-goal/1.
export function normalizeGoal(input) {
  const goal = cleanGoal(input);
  const errors = validate(goal, loadSchema("identity-goal"));
  if (errors.length) throw new Error(`The goal is not valid: ${errors.slice(0, 3).join("; ")}`);
  return goal;
}

export function loadGoal(identityDir) {
  if (!identityDir) return null;
  try {
    return normalizeGoal(JSON.parse(fs.readFileSync(goalPath(identityDir), "utf8")));
  } catch {
    return null; // none yet, or damaged: the Identity has no goal, a video is still made
  }
}

function writeJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(`${p}.part`, JSON.stringify(data, null, 2) + "\n");
  fs.renameSync(`${p}.part`, p);
}

export function saveGoal(identityDir, input) {
  if (!identityDir) throw new Error("No Identity to save the goal for.");
  const goal = { ...normalizeGoal(input), updatedAt: new Date().toISOString() };
  writeJson(goalPath(identityDir), goal);
  return goal;
}

export function clearGoal(identityDir) {
  if (identityDir) fs.rmSync(goalPath(identityDir), { force: true });
}

// The Identity's own settings (identity.json, written by the Rust core): the old fields and the
// channel's address are read from there when the caller sends no `channel`.
export function identityChannel(identityDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(identityDir, "identity.json"), "utf8")).channel ?? {};
  } catch {
    return {};
  }
}

// Moves the old fields into goal.json once. Never over a goal that exists: from then on the
// old fields are not read. `moved`: the window clears them in the Identity's settings.
export function migrateGoal(identityDir, channel = null) {
  const ch = channel ?? (identityDir ? identityChannel(identityDir) : {});
  const existing = loadGoal(identityDir);
  if (existing) return { goal: existing, moved: false, legacy: hasLegacy(ch) };
  const old = (() => {
    try {
      return legacyGoal(ch);
    } catch {
      return null;
    }
  })();
  if (!old) return { goal: null, moved: false, legacy: false };
  // no Identity folder (a test, an older caller): the old fields count as the goal, nothing is saved
  if (!identityDir) return { goal: normalizeGoal(old), moved: false, legacy: true };
  if (fs.existsSync(path.join(identityDir, MOVED_FILE))) return { goal: null, moved: false, legacy: true };
  const goal = saveGoal(identityDir, old);
  writeJson(path.join(identityDir, MOVED_FILE), { from: { landingUrl: ch.landingUrl ?? null, ctaText: ch.ctaText ?? null }, at: goal.updatedAt });
  return { goal, moved: true, legacy: true };
}

// The video's own goal (project.json `goal`, set on the Script tab), else the link an imported
// Video Brief Card brought (brief.cta.landingUrl, older imports), else the Identity's. `from`
// says which: video, identity or null.
export function goalForVideo({ project = null, identityDir = null, channel = null, brief = null } = {}) {
  if (project?.goal) {
    try {
      return { goal: normalizeGoal(project.goal), from: "video" };
    } catch {
      // a damaged own goal falls back to the Identity's
    }
  }
  if (cleanUrl(brief?.cta?.landingUrl)) {
    try {
      return { goal: normalizeGoal({ kind: "lead-magnet", name: brief.cta.text ?? "", url: brief.cta.landingUrl, gets: "" }), from: "video" };
    } catch {
      // not usable: the Identity's
    }
  }
  const { goal } = migrateGoal(identityDir, channel);
  return goal ? { goal, from: "identity" } : { goal: null, from: null };
}

// A video's own goal: set (an object) or back to the Identity's (null).
export function videoGoal(project, input) {
  const next = { ...project };
  if (input) next.goal = { ...normalizeGoal({ ...input, source: "you" }), updatedAt: new Date().toISOString() };
  else delete next.goal;
  return next;
}
