// The Preview's Update without AI (first video fixes, part 6, DECISIONS 212): Edit changes a
// scene's words, its type (filled by rule) and the avatar over it with no network call at all,
// the next build takes only the changed scenes again, the free check finds cut text, text off
// the picture and empty pictures, and the AI picture check stops at once when no AI answers.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { changedScenes, canReuse, builtState } from "./gates/review/index.mjs";
import { retype, withWords, wordFields, typeChoices, avatarOver, changedRows } from "./gates/review/edit.mjs";
import { textProblems, emptyPixels, sceneNumber } from "./gates/review/freecheck.mjs";
import { visualCheck } from "./gates/review/visual.mjs";
import { loadPreset, resolveTemplates } from "./presets/index.mjs";
import { registerPacks } from "./packs/index.mjs";

await registerPacks(null);
const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv-update-"));

// ---- Edit and Update through the runner, with every network call made to fail --------------

// a preload that turns every fetch into a failure and writes down that it was tried
function noNetwork(dir) {
  const marker = path.join(dir, "fetched.txt");
  const stub = path.join(dir, "no-network.mjs");
  fs.writeFileSync(stub, `import fs from "node:fs";\nglobalThis.fetch = async (url) => { fs.appendFileSync(${JSON.stringify(marker)}, String(url) + "\\n"); throw new Error("no network in this test"); };\n`);
  return { marker, stub };
}
function run(cmd, req, stub) {
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(stub).href, path.join(here, "main.mjs"), cmd], { input: JSON.stringify(req), encoding: "utf8", env: { ...process.env, STUDIO_API_KEY: "" } });
  const events = r.stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  return { status: r.status, events, data: events.at(-1)?.data, error: events.find((e) => e.event === "error")?.message };
}

const SENTENCES = [
  "GoHighLevel is the workhorse of a coaching business.",
  "Most coaches pay for five tools, but one platform does the same job.",
  "First you build the funnel, then you add the calendar, next the emails, finally the payments.",
  "Coaches lose 30% of their leads in the first week.",
  "Do you know where your leads go today?",
];

test("Edit and Update: new words and a new scene type, no AI and no network call", () => {
  const dir = tmp();
  const { stub, marker } = noNetwork(dir);
  const { dir: pdir } = run("create-project", { projectsDir: dir, title: "What Is GoHighLevel?" }, stub).data;
  const project = JSON.parse(fs.readFileSync(path.join(pdir, "project.json"), "utf8"));
  fs.writeFileSync(path.join(pdir, "project.json"), JSON.stringify({ ...project, recipe: { preset: "explainer-3d" } }, null, 2));
  fs.writeFileSync(path.join(pdir, "script.md"), `# What Is GoHighLevel?\n\n${SENTENCES.join("\n\n")}\n`);
  fs.writeFileSync(path.join(pdir, "sentences.json"), JSON.stringify(SENTENCES.map((text, i) => ({ id: `S${i + 1}`, text, start: i * 5, end: i * 5 + 4.6 }))));
  const plan = run("simple-template-scenes", { projectDir: pdir }, stub);
  assert.equal(plan.status, 0, plan.error);
  const before = JSON.parse(fs.readFileSync(path.join(pdir, "scenes.json"), "utf8")).scenes;
  const index = before.findIndex((sc) => sc.template && !sc.call);
  assert.ok(index >= 0, "a template scene to edit");

  const info = run("scene-edit-info", { projectDir: pdir, index }, stub);
  assert.equal(info.status, 0, info.error);
  assert.ok(info.data.fields.length > 0, "its words on screen are offered");
  assert.ok(info.data.types.some((t) => t.free), "at least one other type a rule can fill");

  const field = info.data.fields[0];
  const type = info.data.types.find((t) => t.free).template;
  const edited = run("edit-scene", { projectDir: pdir, index, words: { [field.id]: "Five tools become one" } }, stub);
  assert.equal(edited.status, 0, edited.error);
  assert.equal(edited.data.changed, true);
  const afterWords = JSON.parse(fs.readFileSync(path.join(pdir, "scenes.json"), "utf8")).scenes;
  assert.equal(afterWords[index].vars[field.id], "Five tools become one");
  assert.deepEqual(changedRows(before, afterWords), [index], "only the edited scene differs");

  const retyped = run("edit-scene", { projectDir: pdir, index, template: type }, stub);
  assert.equal(retyped.status, 0, retyped.error);
  assert.equal(JSON.parse(fs.readFileSync(path.join(pdir, "scenes.json"), "utf8")).scenes[index].template, type);
  assert.match(fs.readFileSync(path.join(pdir, "log.txt"), "utf8"), /edited without AI/);
  assert.equal(fs.existsSync(marker), false, `no network call: ${fs.existsSync(marker) ? fs.readFileSync(marker, "utf8") : ""}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---- the pieces -----------------------------------------------------------------------------

test("a type the sentence cannot fill is refused in plain words, not sent to an AI", () => {
  const templates = resolveTemplates(loadPreset("explainer-3d"));
  const sc = { from: "S1", component: "x", template: "statement", vars: { line1: "a" } };
  const covered = [{ id: "S1", text: "Hello there." }];
  const choices = typeChoices(sc, covered, templates);
  const locked = choices.find((c) => !c.free);
  if (locked) assert.throws(() => retype(sc, covered, templates, locked.template), /needs words this sentence does not say/);
  assert.throws(() => retype(sc, covered, templates, "no-such-type"), /not in this style/);
  assert.deepEqual(typeChoices({ ...sc, call: { keyword: "GO" } }, covered, templates), [], "a comment call keeps its card");
});

test("new words keep a template's own words in step", () => {
  const templates = resolveTemplates(loadPreset("explainer-3d"));
  const t = templates.find((x) => Object.values(x.draw.vars ?? {}).some((v) => /^\$\w+$/.test(String(v))));
  const [id, spec] = Object.entries(t.draw.vars).find(([, v]) => /^\$\w+$/.test(String(v)));
  const param = String(spec).slice(1);
  const sc = { from: "S1", component: t.draw.component, template: t.id, vars: { [id]: "old" }, params: { [param]: "old" } };
  const next = withWords(sc, { [id]: "  new words  ", unknown: "x" }, templates);
  assert.equal(next.vars[id], "new words");
  assert.equal(next.params[param], "new words");
  assert.equal(next.vars.unknown, undefined, "only the scene's own fields change");
  assert.deepEqual(wordFields({ vars: { a: "Words here", b: 3, c: "https://x.y/z.png", d: "" } }).map((f) => f.id), ["a"]);
});

test("only the changed scenes are built again; anything else builds the whole preview", () => {
  const scenes = [{ from: "S1", vars: { a: 1 } }, { from: "S2", vars: { a: 2 } }, { from: "S3", vars: { a: 3 } }];
  const base = { scenes, rest: "{}", look: "{}", voice: 100, layout: "null", avatar: [{ name: "open", file: "a.webm", start: 0, duration: 4 }] };
  const mounts = [{ n: 1, start: 0, duration: 4 }, { n: 2, start: 4, duration: 4 }, { n: 3, start: 8, duration: 4 }];
  const edited = { ...base, scenes: scenes.map((sc, i) => (i === 1 ? { ...sc, vars: { a: 9 } } : sc)) };
  assert.deepEqual(changedScenes(base, edited, mounts), [1]);
  assert.equal(changedScenes(base, base, mounts), null, "nothing changed: Build again builds it whole");
  assert.equal(changedScenes(null, edited, mounts), null, "no record of the last build");
  assert.equal(changedScenes(base, { ...edited, voice: 101 }, mounts), null, "a new voice");
  assert.equal(changedScenes(base, { ...edited, look: '{"x":1}' }, mounts), null, "another look");
  assert.equal(changedScenes(base, { ...edited, scenes: scenes.slice(0, 2) }, mounts), null, "a new plan");
  const hidden = { ...base, avatar: [{ ...base.avatar[0], hidden: true }] };
  assert.deepEqual(changedScenes(base, hidden, mounts), [0], "the avatar turned off: the scene under it");
  assert.equal(canReuse([{ at: 3.8 }, { at: 7.8 }], [3.8, 7.8]), true);
  assert.equal(canReuse([{ at: 3.8 }, { at: 7.8 }], [3.8, 8.4]), false, "the timing moved");
  assert.deepEqual(avatarOver([{ name: "open", start: 0, duration: 4.5 }, { name: "close", start: 20, duration: 4, hidden: true }], 4, 4), [{ name: "open", on: true }]);
});

test("a build that only writes down which video used a footage clip is not a new look", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "itv-built-"));
  fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify({ scenes: [{ from: "S1" }] }));
  const clip = { id: "c1", file: "c1.mp4", used: [{ project: "p", start: 0, end: 2, at: "2026-12-08T08:00:00.000Z" }] };
  const look = (used, theme = "a") => ({ theme, footage: { dir: "x", clips: [{ ...clip, used }] }, iconsRecent: ["i"] });
  const before = builtState(dir, look(clip.used));
  const after = builtState(dir, look([{ ...clip.used[0], at: "2026-12-08T09:00:00.000Z" }]));
  assert.equal(after.look, before.look, "the time a clip was used changed only");
  assert.notEqual(builtState(dir, look(clip.used, "b")).look, before.look, "a real change of look still counts");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the free check: cut text, text off the picture, an empty picture", () => {
  const report = {
    layout: {
      findings: [
        { code: "clipped_text", selector: "#scene-4 > div", text: "The workhorse archetype", overflow: { bottom: 9 }, rect: { left: 300, top: 340, right: 1600, bottom: 460 } },
        { code: "clipped_text", selector: "#scene-5 > div", text: "TWO LINES", overflow: { bottom: 16 }, rect: { left: 300, top: 470, right: 1600, bottom: 610 } },
        { code: "clipped_text", selector: "#scene-5 > p", text: "again", overflow: { right: 40 }, rect: { left: 300, top: 600, right: 1600, bottom: 650 } },
        { code: "text_box", sourceFile: "compositions/components/scene-7-zg--statement.html", text: "Runs off", rect: { left: 1500, top: 100, right: 2100, bottom: 200 } },
      ],
    },
  };
  assert.deepEqual(textProblems(report), [
    { scene: 5, kind: "cut", problem: 'text is cut off: "TWO LINES"' },
    { scene: 7, kind: "off", problem: 'text runs off the picture: "Runs off"' },
  ]);
  assert.equal(sceneNumber({ selector: "#scene-12 .x" }), 12);
  const flat = Buffer.alloc(96 * 54, 30);
  assert.equal(emptyPixels(flat), true, "one flat colour is an empty picture");
  const line = Buffer.from(flat);
  for (let x = 20; x < 76; x++) for (let y = 25; y < 29; y++) line[y * 96 + x] = 240;
  assert.equal(emptyPixels(line), false, "a calm background with one line of text is not empty");
});

test("the AI picture check stops at once when no AI answers, and keeps the pictures as built", async () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify({ scenes: [{ from: "S1", component: "x", vars: {} }] }));
  fs.writeFileSync(path.join(dir, "sentences.json"), JSON.stringify([{ id: "S1", text: "Hello." }]));
  let calls = 0;
  const chatImpl = async () => {
    calls++;
    const e = new Error("no credit");
    e.offline = true;
    throw e;
  };
  // two stand-in frames a scene: the check needs no render browser to be tested
  const shoot = async (_project, indexes, out) => {
    fs.mkdirSync(out, { recursive: true });
    return indexes.map((i) => [0, 1].map((k) => {
      const f = path.join(out, `f-${i}-${k}.jpg`);
      fs.writeFileSync(f, Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
      return f;
    }));
  };
  const r = await visualCheck({ projectDir: dir, llm: { provider: "gemini" }, chatImpl, shoot, rebuild: async () => assert.fail("nothing is rebuilt") });
  assert.equal(calls, 1, "one try, then it stops");
  assert.match(r.stopped, /no AI answered/);
  assert.equal(r.checked, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "scenes.json"), "utf8")).scenes[0].component, "x", "the scenes stay as built");
  // and a check that runs out of time stops the same way, without waiting
  const slow = await visualCheck({ projectDir: dir, llm: { provider: "gemini" }, chatImpl: () => new Promise(() => {}), shoot, seconds: 6, rebuild: async () => {} });
  assert.match(slow.stopped, /did not answer|time limit/);
  fs.rmSync(dir, { recursive: true, force: true });
});
