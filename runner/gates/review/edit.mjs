// gates/review/edit.mjs: the Preview's Edit panel, without AI (first video fixes, DECISIONS 212).
// Zoltan, 2026-12-07: "Update the preview never calls an AI unless I typed an instruction. It
// rebuilds only the scenes I changed, fast." Each picture has an Edit: its words on screen, its
// scene type (filled by rule from the sentence, free) and the avatar on or off over it, then one
// Update. Only a typed wish goes to the AI (refill-scene, its price first).

import fs from "node:fs";
import path from "node:path";
import { ruleParams, toScene } from "../scenes/templates.mjs";
import { currentAvatar, avatarDir } from "../avatar/index.mjs";

const read = (projectDir, f) => JSON.parse(fs.readFileSync(path.join(projectDir, f), "utf8"));
const label = (id) => id.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** The sentences a scene covers. Pure. */
export function sentencesOf(sc, sentences) {
  const ids = sentences.map((s) => s.id);
  return sentences.slice(ids.indexOf(sc.from), ids.indexOf(sc.to ?? sc.from) + 1);
}

/** The words on screen a user may change: every variable that holds words. Pure. */
export function wordFields(sc) {
  return Object.entries(sc.vars ?? {})
    .filter(([, v]) => typeof v === "string" && /\p{L}/u.test(v) && !/^(https?:|data:|#|\.\/|\/)/.test(v) && v.length <= 240)
    .map(([id, value]) => ({ id, label: label(id), value }));
}

/**
 * The scene types of the style this scene can become without AI: a template of the preset is
 * offered as free when a rule can fill it from the scene's own sentences. Pure.
 */
export function typeChoices(sc, covered, templates) {
  if (!sc.template || sc.call) return [];
  return templates.filter((t) => t.id !== sc.template).map((t) => ({ template: t.id, label: t.label ?? label(t.id), free: !!ruleParams(t, covered) }));
}

/** The scene as another template of the style, filled by rule from its sentences. Pure. */
export function retype(sc, covered, templates, template) {
  const t = templates.find((x) => x.id === template);
  if (!t) throw new Error("That scene type is not in this style.");
  const params = ruleParams(t, covered);
  if (!params) throw new Error(`"${t.label ?? t.id}" needs words this sentence does not say. Type what you want under Ask the AI instead.`);
  const next = toScene(t, params, { from: sc.from, to: sc.to ?? sc.from });
  const kept = { ...sc };
  for (const k of ["component", "vars", "template", "params", "icon", "candidates", "why"]) delete kept[k];
  return { ...kept, ...next, override: true };
}

/** The scene with new words on screen; a template's own words follow, so a Short shows them too. Pure. */
export function withWords(sc, words, templates = []) {
  const vars = { ...(sc.vars ?? {}) };
  const params = { ...(sc.params ?? {}) };
  const t = templates.find((x) => x.id === sc.template);
  for (const [id, value] of Object.entries(words ?? {})) {
    if (!(id in vars) || typeof value !== "string" || !value.trim()) continue;
    vars[id] = value.trim().slice(0, 240);
    const spec = /^\$([A-Za-z0-9_]+)$/.exec(String(t?.draw?.vars?.[id] ?? ""));
    if (spec && spec[1] in params) params[spec[1]] = vars[id];
  }
  return { ...sc, vars, ...(sc.params ? { params } : {}) };
}

/** The avatar clips over a scene's time: [{ name, on }]. Pure. */
export function avatarOver(segments, start, duration) {
  if (start === null || duration === null) return [];
  return (segments ?? []).filter((s) => s.start < start + duration - 0.05 && s.start + s.duration > start + 0.05).map((s) => ({ name: s.name, on: !s.hidden }));
}

/** Everything the Edit panel shows for one scene, read from the project's files. `start` and
 * `duration`: the scene's time (the scene table's rows), for the avatar clips over it. */
export function editInfo(projectDir, index, templates = [], { start = null, duration = null } = {}) {
  const table = read(projectDir, "scenes.json");
  const sentences = read(projectDir, "sentences.json");
  const sc = table.scenes[index];
  if (!sc) throw new Error(`There is no scene ${index + 1}.`);
  const covered = sentencesOf(sc, sentences);
  return {
    index,
    said: covered.map((s) => s.text).join(" "),
    call: sc.call ?? null,
    template: sc.template ?? null,
    fields: sc.call ? [] : wordFields(sc),
    types: typeChoices(sc, covered, templates),
    avatar: avatarOver(currentAvatar(projectDir)?.segments, start, duration),
  };
}

/** Shows or hides avatar clips over the video; the clips stay on disk. */
export function showAvatar(projectDir, names, on) {
  const a = currentAvatar(projectDir);
  if (!a?.segments?.length) return 0;
  let n = 0;
  for (const s of a.segments) {
    if (!names.includes(s.name) || !s.hidden === on) continue;
    if (on) delete s.hidden;
    else s.hidden = true;
    n++;
  }
  if (n) fs.writeFileSync(path.join(avatarDir(projectDir), "avatar.json"), JSON.stringify(a, null, 2) + "\n");
  return n;
}

/** The rows of two scene tables that differ (0-based); null when the number of scenes changed. Pure. */
export function changedRows(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length) return null;
  return after.map((sc, i) => (JSON.stringify(sc) === JSON.stringify(before[i]) ? -1 : i)).filter((i) => i >= 0);
}
