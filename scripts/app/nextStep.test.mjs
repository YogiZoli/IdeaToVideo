// The next step is always obvious (Phase 11 item 2, DECISIONS 203): which step a video is on, what
// Today's video says for each case, the playlist overview's words, the Playlist pages' guide line.
import test from "node:test";
import assert from "node:assert/strict";
import { stageOf, nextStepOf, pickNext, lessonLine, stepSentence, guideSteps, playlistsNext, lessonsOf, playlistLine, lastDay, STEPS } from "../../app/src/lib/nextStep.ts";
import { placeOf } from "../../app/src/lib/pages.ts";

const ok = { state: "approved" };
const pending = { state: "pending" };
const byYou = { at: "2026-12-07T10:00:00Z" };
const gates = (n, last = ok) => Object.fromEntries(["script", "voice", "scenes", "avatar", "review"].slice(0, n).map((g, i, a) => [g, i === a.length - 1 ? last : g === "avatar" ? { state: "skipped" } : ok]));

test("next step: a prepared lesson writes its script, then the user approves it by hand", () => {
  assert.equal(nextStepOf({ gates: {} }, false).id, "write");
  assert.equal(nextStepOf({ gates: { script: { state: "running" } } }, false).id, "write");
  assert.equal(nextStepOf({ gates: { script: { state: "failed" } } }, false).id, "write");
  assert.equal(nextStepOf({ gates: { script: pending } }, false).id, "approve");
  // a run approved the gate by itself: nobody read it yet
  assert.equal(nextStepOf({ gates: { script: ok } }, false).id, "approve");
  assert.equal(nextStepOf({ gates: { script: ok }, scriptApproved: byYou }, false).id, "voice");
  assert.equal(STEPS.write.tab, "script");
  assert.equal(STEPS.approve.tab, "script");
});

test("next step: voice, scenes, avatar only with HeyGen, preview, render, publish", () => {
  const v = (g, extra = {}) => ({ gates: g, scriptApproved: byYou, ...extra });
  assert.equal(nextStepOf(v({ script: ok, voice: pending }), false).id, "voice");
  assert.equal(nextStepOf(v({ script: ok, voice: ok }), false).id, "scenes");
  assert.equal(nextStepOf(v({ script: ok, voice: ok, scenes: ok }), false).id, "preview");
  assert.equal(nextStepOf(v({ script: ok, voice: ok, scenes: ok }), true).id, "avatar");
  assert.equal(nextStepOf(v(gates(5)), true).id, "render");
  assert.equal(nextStepOf(v(gates(5), { rendered: true }), false).id, "publish");
  assert.equal(nextStepOf(v(gates(5), { render: { state: "done" } }), false).id, "publish");
  // an ad hoc video is done once rendered; a lesson once uploaded
  assert.equal(nextStepOf(v(gates(5), { rendered: true }), false, false), null);
  assert.equal(nextStepOf(v(gates(5), { rendered: true, upload: { videoId: "x" } }), false), null);
  // a video that got past its script before this existed is not sent back to it
  assert.equal(nextStepOf({ gates: { script: ok, voice: ok } }, false).id, "scenes");
});

test("stage words: prepared, script written, script approved, rendered, uploaded", () => {
  assert.equal(stageOf({ gates: {} }), "prepared");
  assert.equal(stageOf({ gates: { script: pending } }), "script written");
  assert.equal(stageOf({ gates: { script: ok } }), "script written");
  assert.equal(stageOf({ gates: { script: ok }, scriptApproved: byYou }), "script approved");
  assert.equal(stageOf({ gates: gates(5), rendered: true }), "rendered");
  assert.equal(stageOf({ gates: gates(5), rendered: true, upload: {} }), "uploaded");
});

// the ZG C2C case: two playlists of 11 prepared lessons, nothing written (2026-11-07)
const ZG = ["Learn GoHighLevel: the basics", "GoHighLevel for coaches"].map((title, k) => ({
  slug: `zg-${k}`, title, total: 11, done: 0, uploaded: 0,
  videos: Array.from({ length: 11 }, (_, i) => ({ id: `l${i + 1}`, position: i + 1, title: `Lesson ${i + 1} of ${title}`, dir: `C:/P/ZG C2C/zg${k}-${i}`, gates: {}, rendered: false, upload: null, scriptApproved: null })),
}));
const summaries = (pls) => lessonsOf(pls).map((l) => ({ ...l, createdAt: "2026-11-07" }));

test("Today, the ZG C2C case: next is writing the script of lesson 1", () => {
  const pick = pickNext(summaries(ZG), false);
  assert.equal(pick.video.series.playlistPosition, 1);
  assert.equal(pick.step.id, "write");
  assert.equal(pick.others, 21);
  assert.equal(stepSentence(pick.step, pick.video.series), "write the script of lesson 1");
  assert.match(lessonLine(pick.video.series), /^Lesson 1 of 11, playlist /);
  const next = playlistsNext({ research: { keywords: 120, at: "2026-11-07" }, playlists: ZG }, false);
  assert.match(next.text, /^22 videos are ready under ONE Video, in 2 playlists\. Next: write the script of lesson 1, playlist /);
  assert.equal(next.step.tab, "script");
  assert.equal(next.dir, pick.video.dir);
});

test("Today: two playlists not started, the one made first comes first", () => {
  const pls = structuredClone(ZG);
  for (const v of pls[0].videos) v.createdAt = "2026-11-07T12:00:00Z";
  for (const v of pls[1].videos) v.createdAt = "2026-11-07T10:00:00Z";
  assert.equal(pickNext(lessonsOf(pls), false).video.series.courseSlug, "zg-1");
  assert.match(playlistsNext({ research: null, playlists: pls }, false).text, /lesson 1, playlist GoHighLevel for coaches\.$/);
});

test("Today: inside a playlist, lesson order; a rendered lesson waits for its upload", () => {
  const pls = structuredClone(ZG);
  pls[1].videos[0].gates = { script: ok };
  pls[1].videos[0].scriptApproved = byYou;
  let pick = pickNext(summaries(pls), false);
  assert.equal(pick.video.series.courseSlug, "zg-1");
  assert.equal(pick.step.id, "voice");
  Object.assign(pls[1].videos[0], { gates: gates(5), rendered: true });
  pick = pickNext(summaries(pls), false);
  assert.equal(pick.video.series.playlistPosition, 1);
  assert.equal(pick.step.id, "publish");
  assert.equal(stepSentence(pick.step, pick.video.series), STEPS.publish.say);
  pls[1].videos[0].upload = { videoId: "abcdefghijk" };
  pick = pickNext(summaries(pls), false);
  assert.equal(pick.video.series.courseSlug, "zg-1");
  assert.equal(pick.video.series.playlistPosition, 2);
  assert.equal(stageOf(pls[1].videos[0]), "uploaded");
  assert.equal(playlistLine(pls[1]), "11 lessons: 1 rendered, 0 uploaded");
});

test("Today: the playlist made or worked on most recently goes first, by day (the ZG C2C data of 2026-12-07)", () => {
  // an older playlist, worked on in October: two lessons rendered, never ticked Uploaded
  const old = { slug: "flywheel", title: "The YouTube Evergreen Flywheel", total: 4, videos: [1, 2, 3, 4].map((n) => ({
    id: `m${n}`, position: n, title: `Flywheel ${n}`, dir: `F/${n}`, createdAt: "2026-10-26T07:00:00Z",
    gates: n <= 2 ? { script: { state: "approved", at: "2026-10-28T07:34:08Z" }, voice: { state: "approved" }, scenes: { state: "approved" }, avatar: { state: "skipped" }, review: { state: "approved" } } : {},
    rendered: n <= 2, upload: null })) };
  const pls = [old, ...structuredClone(ZG)];
  for (const v of pls[1].videos) v.createdAt = "2026-11-07T09:12:00Z";
  for (const v of pls[2].videos) v.createdAt = "2026-11-07T09:20:00Z";
  let pick = pickNext(lessonsOf(pls), true);
  assert.equal(pick.video.series.courseSlug, pls[1].slug, "a new playlist goes before one untouched since October");
  assert.equal(stepSentence(pick.step, pick.video.series), "write the script of lesson 1");
  // a stopped try today on the second GoHighLevel playlist makes it the one of today
  pls[2].videos[0].gates = { script: { state: "failed", at: "2026-12-07T12:12:01Z" } };
  pick = pickNext(lessonsOf(pls), true);
  assert.equal(pick.video.series.courseSlug, pls[2].slug);
  assert.equal(pick.step.id, "write");
  // working on the old one today brings it back, at its first open lesson: publish lesson 1
  old.videos[3].gates = { script: { state: "pending", at: "2026-12-08T08:00:00Z" } };
  pick = pickNext(lessonsOf(pls), true);
  assert.equal(pick.video.series.courseSlug, "flywheel");
  assert.equal(pick.step.id, "publish");
  assert.equal(lastDay(old.videos[3]), "2026-12-08");
});

test("Today: a queued video first, an ad hoc one last, newest first; nothing open says nothing", () => {
  const adhoc = (title, createdAt, extra = {}) => ({ dir: title, title, createdAt, gates: {}, ...extra });
  assert.equal(pickNext([], false), null);
  // an ad hoc video rendered is done: nothing planned
  assert.equal(pickNext([adhoc("old", "2026-10-01", { gates: gates(5), render: { state: "done" } })], false), null);
  const list = [adhoc("a", "2026-12-01"), adhoc("b", "2026-12-05"), ...summaries(ZG).slice(0, 2)];
  assert.equal(pickNext(list, false).video.series.playlistPosition, 1);
  assert.equal(pickNext([adhoc("a", "2026-12-01"), adhoc("b", "2026-12-05")], false).video.title, "b");
  const queued = adhoc("q", "2026-12-06", { queue: { position: 1 } });
  assert.equal(pickNext([...list, queued], false).video.title, "q");
  assert.equal(lessonLine(null), "");
  assert.equal(stepSentence(STEPS.write, null), "write the script");
});

test("the guide over the Playlist pages: the page is highlighted, done steps by word", () => {
  const fresh = guideSteps({ research: null, playlists: [] }, "research");
  assert.deepEqual(fresh.map((s) => s.label), ["Find what people search", "Plan the playlist", "Videos ready", "Make today's video"]);
  assert.deepEqual(fresh.map((s) => s.done), [false, false, false, false]);
  assert.equal(fresh.find((s) => s.here).n, 1);
  const zg = guideSteps({ research: { keywords: 120, at: null }, playlists: ZG }, "planner");
  assert.deepEqual(zg.map((s) => s.done), [true, true, true, false]);
  assert.equal(zg.find((s) => s.here).n, 2);
  assert.equal(guideSteps(null, "courses").find((s) => s.here).n, 2);
  // every step's link lands on a real place (pages.ts, DECISIONS 202)
  assert.deepEqual(zg.map((s) => placeOf(s.link, false)), [{ menu: "playlist", page: "research" }, { menu: "playlist", page: "planner" }, { menu: "videos" }, { menu: "home" }]);
  assert.equal(playlistsNext({ research: null, playlists: [] }, false), null);
});

test("one playlist: its name is said; all done: plan the next one", () => {
  const one = [structuredClone(ZG[0])];
  assert.match(playlistsNext({ research: null, playlists: one }, false).text, /^11 videos are ready under ONE Video, in playlist Learn GoHighLevel: the basics\. Next: write the script of lesson 1\.$/);
  for (const v of one[0].videos) Object.assign(v, { gates: gates(5), rendered: true, upload: { videoId: "abcdefghijk" } });
  assert.match(playlistsNext({ research: null, playlists: one }, false).text, /Plan the next playlist/);
});

test("Today: an Identity with no goal gets one quiet line, never a block (DECISIONS 207)", async () => {
  const { goalLine, GOAL_LINE } = await import("../../app/src/lib/nextStep.ts");
  assert.equal(goalLine(null), GOAL_LINE);
  assert.equal(goalLine(undefined), null, "nothing while it loads");
  assert.equal(goalLine({ kind: "subscribe" }), null, "a goal: no line");
  assert.equal(goalLine(null, true), null, "RecCut has no goal");
  assert.deepEqual(placeOf("goal", false), { menu: "identity", page: "goal" });
  const fs = await import("node:fs");
  const today = fs.readFileSync(new URL("../../app/src/lib/TodayVideo.svelte", import.meta.url), "utf8");
  assert.match(today, /goalLine\(goal/);
  assert.match(today, /goto\("goal"\)/);
  assert.doesNotMatch(today, /goalLine[^\n]*disabled/, "the line disables nothing");
});
