// night.test.mjs: the Night shift's files and its list (DECISIONS 182).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { nightCandidates, loadShift, saveShift, clearShift, prepareForNight, NIGHT_FILE } from "./channels/night.mjs";
import { createProject, loadProject, saveProject } from "./project.mjs";
import { saveRecipe, defaultRecipe } from "./channels/recipe.mjs";
import { newShift, nextItem, counts, morningLine, skippedLine, WAITS, runShift, outOfQuota, nightPlan, defaultPicks, planLines, workOf, NIGHT_SECONDS } from "../app/src/lib/night.ts";
import { setGate } from "./project.mjs";

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv \u00e9jszaka "));

test("night shift: the videos left, a playlist in its order first, a finished one left out", () => {
  const root = folder();
  const make = (title, more = {}) => {
    const { dir } = createProject({ projectsDir: root, title, language: "en", identity: "x" });
    saveProject(dir, { ...loadProject(dir), ...more });
    return dir;
  };
  make("Lone video");
  make("Lesson two", { series: { courseSlug: "bread", courseTitle: "Bread", lessonId: "b", playlistPosition: 2 } });
  make("Lesson one", { series: { courseSlug: "bread", courseTitle: "Bread", lessonId: "a", playlistPosition: 1 } });
  make("Queued", { queue: { batch: "2026-11-05T10:00", position: 1, of: 7 } });
  const done = make("Finished");
  const p = loadProject(done);
  saveProject(done, { ...p, render: { state: "done" }, gates: { ...p.gates, review: { state: "approved" } } });
  fs.writeFileSync(path.join(root, NIGHT_FILE), "{}");
  const { groups } = nightCandidates(root);
  assert.deepEqual(groups.map((g) => g.title), ["Playlist: Bread", "Week batch 2026-11-05", "Other videos"]);
  assert.deepEqual(groups[0].videos.map((v) => v.title), ["Lesson one", "Lesson two"]);
  assert.deepEqual(groups[2].videos.map((v) => v.title), ["Lone video"]);
  fs.rmSync(root, { recursive: true, force: true });
});

test("night shift: its file comes back, a damaged one is no shift, and it can be cleared", () => {
  const root = folder();
  assert.equal(loadShift(root), null);
  const s = newShift([{ dir: "a", title: "A" }], "2026-11-05T22:00:00.000Z");
  saveShift(root, s);
  assert.deepEqual(loadShift(root), s);
  fs.writeFileSync(path.join(root, NIGHT_FILE), "{ broken");
  assert.equal(loadShift(root), null);
  clearShift(root);
  assert.ok(!fs.existsSync(path.join(root, NIGHT_FILE)));
  fs.rmSync(root, { recursive: true, force: true });
});

test("night shift: a lesson with no recipe takes its Identity's, a video with one keeps it", () => {
  const root = folder();
  const identity = folder();
  saveRecipe(identity, defaultRecipe({}), { language: "en" });
  const { dir } = createProject({ projectsDir: root, title: "Lesson", language: "en", identity: "x" });
  saveProject(dir, { ...loadProject(dir), scriptApproved: { at: "2026-12-09T20:00:00Z" } });
  assert.ok(!loadProject(dir).recipe);
  const { recipe } = prepareForNight(dir, identity);
  assert.equal(recipe.engine, "script");
  assert.equal(loadProject(dir).recipe.engine, "script");
  const marked = { ...loadProject(dir).recipe, targetLengthMin: 99 };
  saveProject(dir, { ...loadProject(dir), recipe: marked });
  assert.equal(prepareForNight(dir, identity).recipe.targetLengthMin, 99);
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(identity, { recursive: true, force: true });
});

test("night shift: after a restart the video at work goes first, and the morning line counts them", () => {
  const s = newShift([{ dir: "a", title: "A" }, { dir: "b", title: "B" }, { dir: "c", title: "C" }, { dir: "d", title: "D" }]);
  assert.equal(nextItem(s).dir, "a");
  s.items[0].status = "ready";
  s.items[2].status = "running";
  assert.equal(nextItem(s).dir, "c", "the one cut off, before the next in line");
  s.items[1].status = "failed";
  s.items[2].status = "waiting";
  assert.equal(nextItem(s).dir, "d");
  assert.deepEqual(counts(s), { total: 4, ready: 1, waiting: 1, failed: 1, left: 1, done: 3, skipped: 0 });
  assert.equal(morningLine(s), "1 ready to watch, 1 waiting for you, 1 failed, 1 not made.");
  s.items[3].status = "ready";
  assert.equal(nextItem(s), null);
  for (const w of Object.values(WAITS)) assert.ok(w.reason.endsWith("."));
});

test("the night shift never spends HeyGen credits, never publishes, and approves the avatar with nothing", () => {
  const src = fs.readFileSync(new URL("../app/src/lib/night.svelte.ts", import.meta.url), "utf8");
  assert.match(src, /approveAvatar: async \(\) => "wait"/);
  for (const never of ["make-avatar", "card-send", "broll-auto-order", "publish"]) assert.ok(!src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n").includes(`"${never}`), never);
});

// DECISIONS 217: the Night shift with the "script approved" gate, any format.

const approvedAt = { at: "2026-12-09T20:00:00.000Z" };
/** A video with a script of `words` words, approved by you or not, long form or a Short. */
function video(root, title, { words = 150, approved = true, format = "long", more = {} } = {}) {
  const { dir } = createProject({ projectsDir: root, title, language: "en", identity: "x" });
  const sentence = "This is one sentence of the script with ten words. ";
  fs.writeFileSync(path.join(dir, "script.md"), `# ${title}\n\n${sentence.repeat(Math.round(words / 10))}`);
  let p = setGate(loadProject(dir), "script", { state: "approved", mode: "custom" });
  if (approved) p = { ...p, scriptApproved: approvedAt };
  const next = { ...p, recipe: { ...defaultRecipe({}), format, ...(format === "short" ? { shortSeconds: 60 } : {}) }, ...more };
  if (next.recipe === undefined) delete next.recipe;
  saveProject(dir, next);
  return dir;
}

test("night gate: an approved script is ready, a script not approved or missing is greyed with its reason", () => {
  const root = folder();
  const yes = video(root, "Approved");
  const no = video(root, "Not approved", { approved: false });
  const { dir: none } = createProject({ projectsDir: root, title: "No script", language: "en", identity: "x" });
  const vids = Object.fromEntries(nightCandidates(root).groups.flatMap((g) => g.videos).map((v) => [v.dir, v]));
  assert.equal(vids[yes].approved, true);
  assert.equal(vids[yes].reason, null);
  assert.equal(vids[no].approved, false);
  assert.equal(vids[no].reason, "Its script is not approved by you yet.");
  assert.equal(vids[none].reason, "It has no script yet.");
  // only the approved one is ticked by default, and only it runs
  const groups = nightCandidates(root).groups;
  assert.deepEqual(Object.keys(defaultPicks(groups)), [yes]);
  const plan = nightPlan(groups, { [yes]: true, [no]: true, [none]: true });
  assert.deepEqual(plan.run.map((v) => v.dir), [yes], "a video not approved never runs, even if a tick reached it");
  assert.equal(plan.unapproved.length, 2);
  fs.rmSync(root, { recursive: true, force: true });
});

test("night gate: checked again right before the run; a script saved again since then is not made", () => {
  const root = folder();
  const identity = folder();
  saveRecipe(identity, defaultRecipe({}), { language: "en" });
  const dir = video(root, "Edited later", { more: { recipe: undefined } });
  assert.equal(nightCandidates(root).groups[0].videos[0].approved, true, "approved when picked");
  // the Script tab saves the script again: setGate clears scriptApproved (DECISIONS 203)
  saveProject(dir, setGate(loadProject(dir), "script", { state: "pending", mode: "custom" }));
  const before = fs.readFileSync(path.join(dir, "project.json"), "utf8");
  const r = prepareForNight(dir, identity);
  assert.equal(r.approved, false);
  assert.equal(fs.readFileSync(path.join(dir, "project.json"), "utf8"), before, "nothing is written, not even a recipe");
  // not approved at all: the same
  const never = video(root, "Never approved", { approved: false });
  assert.equal(prepareForNight(never, identity).approved, false);
  assert.equal(prepareForNight(video(root, "Fine"), identity).approved, true);
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(identity, { recursive: true, force: true });
});

test("night shift: a 16:9 lesson and a 9:16 Short, both approved, are both ticked, in playlist order, with format and length", () => {
  const root = folder();
  const lesson = video(root, "Lesson one", { words: 1500, more: { series: { courseSlug: "ghl", courseTitle: "GHL", lessonId: "a", playlistPosition: 1 } } });
  const short = video(root, "A Short", { words: 140, format: "short", more: { series: { courseSlug: "ghl", courseTitle: "GHL", lessonId: "b", playlistPosition: 2 } } });
  const groups = nightCandidates(root).groups;
  assert.deepEqual(groups[0].videos.map((v) => v.dir), [lesson, short], "the playlist order, no format first");
  const [l, s] = groups[0].videos;
  assert.equal(l.format, "long");
  assert.equal(s.format, "short");
  assert.equal(l.seconds, 600, "1500 words at 150 a minute");
  assert.equal(s.seconds, 56);
  const picks = defaultPicks(groups);
  assert.deepEqual(picks, { [lesson]: true, [short]: true });
  const plan = nightPlan(groups, picks);
  assert.equal(plan.long, 1);
  assert.equal(plan.shorts, 1);
  assert.match(planLines(plan)[0], /^2 videos will run \(1 in 16:9, 1 Short in 9:16\), about /);
  fs.rmSync(root, { recursive: true, force: true });
});

test("night shift: the time counts each video's own length, so two long lessons say more than one night", () => {
  const root = folder();
  const env = { ...process.env, ITV_DATA_DIR: folder(), APPDATA: folder(), LOCALAPPDATA: folder(), XDG_DATA_HOME: folder(), HOME: folder() };
  const shortDir = video(root, "Short", { words: 140, format: "short" });
  const longDir = video(root, "Long", { words: 3000 });
  const vids = Object.fromEntries(nightCandidates(root, null, { env }).groups.flatMap((g) => g.videos).map((v) => [v.dir, v]));
  assert.ok(vids[longDir].workSeconds > 5 * vids[shortDir].workSeconds, `a 20 minute lesson takes far longer than a Short (${vids[longDir].workSeconds} s, ${vids[shortDir].workSeconds} s)`);
  // a voice already made is not counted again, a render already done neither
  const p = loadProject(longDir);
  saveProject(longDir, { ...p, gates: { ...p.gates, voice: { state: "approved" }, scenes: { state: "approved" } } });
  fs.mkdirSync(path.join(longDir, "audio"), { recursive: true });
  fs.writeFileSync(path.join(longDir, "audio", "voice.json"), JSON.stringify({ seconds: 1250 }));
  const again = nightCandidates(root, null, { env }).groups.flatMap((g) => g.videos).find((v) => v.dir === longDir);
  assert.equal(again.seconds, 1250, "the real length, once the voice is made");
  assert.ok(again.workSeconds < vids[longDir].workSeconds + 1250 * 2);
  // two long lessons of the same estimate: the sum, and the card says it does not fit
  const big = { dir: "a", title: "A", status: "", position: 1, engine: "script", approved: true, format: "long", seconds: 1800, workSeconds: 5 * 3600 };
  const plan = nightPlan([{ key: "x", title: "X", videos: [big, { ...big, dir: "b" }] }], { a: true, b: true });
  assert.equal(plan.seconds, workOf(big) * 2);
  assert.ok(plan.seconds > NIGHT_SECONDS);
  assert.equal(plan.fit, 1);
  assert.ok(planLines(plan).some((l) => /more than one night: about 1 of them fit in 8 hours/.test(l)));
  fs.rmSync(root, { recursive: true, force: true });
});

test("night shift: the card names the ElevenLabs credits and the avatar that waits", () => {
  const root = folder();
  const eleven = { ...defaultRecipe({}), voice: { provider: "elevenlabs", voice: "my-clone" }, avatar: { on: true, lookId: "look" } };
  const dir = video(root, "Paid voice", { words: 100 });
  saveProject(dir, { ...loadProject(dir), recipe: eleven });
  const v = nightCandidates(root).groups[0].videos[0];
  assert.ok(v.elevenChars > 400, "one credit a character of what is read");
  assert.equal(v.avatar, true);
  const lines = planLines(nightPlan(nightCandidates(root).groups, { [dir]: true }));
  assert.ok(lines.some((l) => /ElevenLabs credits for the voice/.test(l)));
  assert.ok(lines.some((l) => /avatar: it waits for your yes in the morning\. HeyGen and paid clips never run at night\./.test(l)));
  fs.rmSync(root, { recursive: true, force: true });
});

/** The shift's loop with steps that only say what happened, as the window gives them. */
function steps(results, { stopAt = null } = {}) {
  let stopping = false;
  const made = [];
  return {
    made,
    d: {
      make: async (item) => {
        made.push(item.dir);
        if (stopAt === item.dir) {
          stopping = true;
          throw new Error("Stopped by you.");
        }
        const r = results[item.dir];
        if (r instanceof Error) throw r;
        return r ?? { status: "ready", page: "video" };
      },
      save: async () => {},
      stopping: () => stopping,
      stop: () => {
        stopping = true;
      },
      stoppedByUser: (e) => /^Stopped by you/.test(e.message),
      text: (e) => e.message,
      now: () => "2026-12-10T06:00:00.000Z",
    },
  };
}

test("night shift: a 16:9 and a 9:16 video both run; a quota answer waits for you and the next one goes on", async () => {
  const quota = "ElevenLabs quota reached (quota_exceeded). Check your ElevenLabs plan; what was read is kept.";
  const s = newShift([{ dir: "long", title: "Lesson", format: "long", seconds: 600 }, { dir: "quota", title: "Short one", format: "short", seconds: 60 }, { dir: "short", title: "Short two", format: "short", seconds: 45 }, { dir: "broken", title: "Broken" }], "2026-12-09T22:00:00.000Z", [{ dir: "x", title: "Not approved", reason: "Its script is not approved by you yet." }]);
  const { d, made } = steps({ quota: new Error(quota), broken: new Error("The video engine stopped.") });
  await runShift(s, d);
  assert.deepEqual(made, ["long", "quota", "short", "broken"], "every video was tried, in order");
  const by = Object.fromEntries(s.items.map((i) => [i.dir, i]));
  assert.equal(by.long.status, "ready");
  assert.equal(by.short.status, "ready");
  assert.equal(by.quota.status, "waiting");
  assert.equal(by.quota.page, "voice");
  assert.equal(by.quota.reason, `${quota} The night shift went on with the next video.`);
  assert.equal(by.broken.status, "failed");
  assert.equal(s.state, "done");
  assert.equal(morningLine(s), "2 ready to watch, 1 waiting for you, 1 failed.");
  assert.equal(skippedLine(s), "1 video was skipped: its script is not approved yet.");
  for (const m of [quota, "Kie AI says the account has too few credits.", "Gemini is limiting voice calls right now. Wait a minute and try again.", "DeepSeek says the account has no credit left.", "HeyGen: check your HeyGen API plan and balance at app.heygen.com."]) assert.ok(outOfQuota(m), m);
  for (const m of ["The video engine stopped.", "There is not enough disk space."]) assert.ok(!outOfQuota(m), m);
});

test("night shift: a script changed before its run waits, counted with the skipped ones, never made", async () => {
  const s = newShift([{ dir: "a", title: "A" }, { dir: "b", title: "B" }], "2026-12-09T22:00:00.000Z", [{ dir: "c", title: "C" }, { dir: "d", title: "D" }]);
  const { d } = steps({ a: { status: "waiting", skipped: true, ...WAITS.changed } });
  await runShift(s, d);
  assert.equal(s.items[0].page, "script");
  assert.equal(morningLine(s), "1 ready to watch.");
  assert.equal(skippedLine(s), "3 videos were skipped: their script is not approved yet.");
  assert.deepEqual(counts(s).skipped, 3);
});

test("night shift: stopped in the middle, it goes on after a restart from the video it was making", async () => {
  const s = newShift([{ dir: "a", title: "A" }, { dir: "b", title: "B" }, { dir: "c", title: "C" }], "2026-12-09T22:00:00.000Z");
  const first = steps({}, { stopAt: "b" });
  await runShift(s, first.d);
  assert.equal(s.state, "stopped");
  assert.deepEqual(s.items.map((i) => i.status), ["ready", "queued", "queued"]);
  // the shift's file as a restart reads it: the video cut off is first, then the rest
  const saved = JSON.parse(JSON.stringify(s));
  saved.state = "running";
  saved.items[1].status = "running";
  const second = steps({});
  await runShift(saved, second.d);
  assert.deepEqual(second.made, ["b", "c"], "the finished one is not made again");
  assert.equal(saved.state, "done");
  assert.equal(morningLine(saved), "3 ready to watch.");
});

test("the night run never writes or approves a script, and a paid voice out of quota waits at night", () => {
  const run = fs.readFileSync(new URL("../app/src/lib/videoRun.ts", import.meta.url), "utf8");
  const nightSrc = fs.readFileSync(new URL("../app/src/lib/night.svelte.ts", import.meta.url), "utf8");
  assert.match(nightSrc, /night: true/);
  assert.match(nightSrc, /"night-prepare"[\s\S]*if \(!prep\.approved\) return \{ status: "waiting", skipped: true, \.\.\.WAITS\.changed \}/);
  // the guard comes before the first runner call of the run
  const body = run.slice(run.indexOf("export async function runRecipeVideo"));
  assert.ok(body.indexOf('if (c.night && !(approved("script") && data().project.scriptApproved)) return "script"') < body.indexOf('runner("autopilot-mark", { projectDir: c.dir, on: true })'));
  assert.match(run, /waitOnQuota: true/);
  const main = fs.readFileSync(new URL("./main.mjs", import.meta.url), "utf8");
  assert.match(main, /if \(waitOnQuota && \(e\?\.quota \|\| e\?\.rate\)\) throw e;/);
});
