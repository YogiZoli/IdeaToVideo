// goal.test.mjs: the Identity's goal (DECISIONS 207). The file and its schema, the move of the
// old Settings fields, a video with its own goal, the end call, the description and the pinned
// comment for each kind (with and without a keyword, the affiliate line), comments.txt and the
// card, all from files, no network.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeGoal, saveGoal, loadGoal, clearGoal, migrateGoal, goalForVideo, videoGoal, goalCalls, goalData, descriptionLines, pinnedComment, replyLines, suggestions, AFFILIATE_LINE, GOAL_FILE } from "./goal/index.mjs";
import { validate, loadSchema } from "./schema/validate.mjs";
import { ctaPlan } from "./cta/profile.mjs";
import { buildData } from "./gates/script/index.mjs";
import { description, shortTexts } from "./gates/render/youtube.mjs";
import { createProject, loadProject, saveProject } from "./project.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv-goal-"));
const ZG = { kind: "lead-magnet", name: "the free GoHighLevel starter checklist", url: "https://zoltangero.com/ghl-checklist", gets: "The first ten things to set up in GoHighLevel, in order.", keyword: "CHECKLIST" };

test("the goal file: saved, read back, checked against identity-goal/1", () => {
  const dir = tmp();
  assert.equal(loadGoal(dir), null, "no file: no goal");
  const saved = saveGoal(dir, { ...ZG, keyword: "checklist" });
  assert.equal(saved.keyword, "CHECKLIST", "a keyword is one of the 15, in capitals");
  assert.ok(saved.updatedAt);
  const onDisk = JSON.parse(fs.readFileSync(path.join(dir, GOAL_FILE), "utf8"));
  assert.deepEqual(validate(onDisk, loadSchema("identity-goal")), []);
  assert.deepEqual(loadGoal(dir), onDisk);
  assert.ok(!fs.readdirSync(dir).some((f) => f.endsWith(".part")), "no half file left");
  clearGoal(dir);
  assert.equal(loadGoal(dir), null);
  fs.writeFileSync(path.join(dir, GOAL_FILE), "{ broken");
  assert.equal(loadGoal(dir), null, "a damaged file is no goal, never a crash");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the goal is checked: a kind, a link (but for subscribe), a known keyword", () => {
  assert.throws(() => normalizeGoal({ kind: "nope", url: "https://x.example" }), /Pick what the goal is/);
  assert.throws(() => normalizeGoal({ kind: "offer", name: "my course" }), /Add the link/);
  assert.throws(() => normalizeGoal({ kind: "offer", url: "x.example" }), /must start with https/);
  assert.throws(() => normalizeGoal({ ...ZG, keyword: "FREEBIE" }), /Unknown comment keyword/);
  const sub = normalizeGoal({ kind: "subscribe", gets: "A new GoHighLevel tutorial every week.", keyword: "GUIDE" });
  assert.equal(sub.url, null, "subscribe needs no link");
  assert.equal(sub.keyword, null, "subscribe has no comment keyword");
  assert.equal(normalizeGoal({ ...ZG, name: "  the   free   list " }).name, "the free list");
});

test("the old Settings fields move into goal.json once, then never fight it", () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "identity.json"), JSON.stringify({ schema: 1, channel: { landingUrl: "https://x.example/start", ctaText: "the free checklist", youtubeUrl: "https://www.youtube.com/@zg" } }));
  const first = migrateGoal(dir);
  assert.equal(first.moved, true);
  assert.deepEqual([first.goal.kind, first.goal.name, first.goal.url, first.goal.source], ["lead-magnet", "the free checklist", "https://x.example/start", "settings"]);
  assert.ok(fs.existsSync(path.join(dir, GOAL_FILE)));
  const again = migrateGoal(dir);
  assert.equal(again.moved, false, "only once");
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "goal-moved.json"), "utf8")).from, { landingUrl: "https://x.example/start", ctaText: "the free checklist" }, "what moved is kept");
  clearGoal(dir);
  assert.deepEqual(migrateGoal(dir), { goal: null, moved: false, legacy: true }, "a removed goal never comes back from the old fields");
  saveGoal(dir, ZG);
  const later = migrateGoal(dir, { landingUrl: "https://old.example", ctaText: "old" });
  assert.equal(later.goal.url, ZG.url, "the goal wins over old fields still in the settings");
  assert.equal(later.moved, false);
  const none = tmp();
  assert.deepEqual(migrateGoal(none, { landingUrl: "", ctaText: "" }), { goal: null, moved: false, legacy: false });
  assert.ok(!fs.existsSync(path.join(none, GOAL_FILE)), "nothing to move: no file");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(none, { recursive: true, force: true });
});

test("a video may set its own goal; without one it uses the Identity's", () => {
  const ident = tmp();
  saveGoal(ident, ZG);
  const { dir } = createProject({ projectsDir: tmp(), title: "Lesson 1", identity: "zg" });
  assert.equal(goalForVideo({ project: loadProject(dir), identityDir: ident }).from, "identity");
  const worksheet = { kind: "lead-magnet", name: "the lesson 1 worksheet", url: "https://zoltangero.com/l1", gets: "", keyword: null };
  saveProject(dir, videoGoal(loadProject(dir), worksheet));
  const own = goalForVideo({ project: loadProject(dir), identityDir: ident });
  assert.deepEqual([own.from, own.goal.name, own.goal.source], ["video", "the lesson 1 worksheet", "you"]);
  saveProject(dir, videoGoal(loadProject(dir), null));
  assert.equal(loadProject(dir).goal, undefined, "back to the Identity's");
  assert.equal(goalForVideo({ project: loadProject(dir), identityDir: ident }).goal.name, ZG.name);
  const old = goalForVideo({ project: loadProject(dir), identityDir: tmp(), brief: { cta: { text: "the brief's guide", landingUrl: "https://brief.example" } } });
  assert.deepEqual([old.from, old.goal.url], ["video", "https://brief.example"], "an imported brief's own link still counts");
  assert.deepEqual(goalForVideo({ project: loadProject(dir), identityDir: tmp() }), { goal: null, from: null }, "no goal: the video is still made");
});

test("the end call says the goal: its keyword and its name; other places only when they have no offer", () => {
  const plan = ctaPlan({ slots: { start: "GUIDE", middle: "COURSE", end: "TRIGGER" }, modes: {}, offers: { COURSE: "the GoHighLevel course" } });
  const calls = goalCalls(plan, ZG);
  const at = (slot) => calls.find((c) => c.slot === slot);
  assert.deepEqual([at("end").keyword, at("end").temperature, at("end").offer, at("end").mode], ["CHECKLIST", "cold", ZG.name, "narrator"]);
  assert.equal(at("start").offer, ZG.name, "GUIDE had no offer of its own");
  assert.equal(at("middle").offer, "the GoHighLevel course", "COURSE keeps its own");
  const noEnd = goalCalls(ctaPlan({ slots: { start: "GUIDE", middle: null, end: null }, modes: {}, offers: { GUIDE: "x" } }), ZG);
  assert.deepEqual(noEnd.map((c) => [c.slot, c.keyword]), [["start", "GUIDE"], ["end", "CHECKLIST"]], "a goal with a keyword gets its end call");
  const noKeyword = goalCalls(plan, { ...ZG, keyword: null });
  assert.equal(noKeyword.find((c) => c.slot === "end").keyword, "TRIGGER", "no keyword: the place keeps its own");
  assert.equal(noKeyword.find((c) => c.slot === "end").offer, ZG.name);
  assert.deepEqual(goalCalls(plan, normalizeGoal({ kind: "subscribe" })), plan, "subscribe changes no comment call");
  assert.deepEqual(goalCalls(plan, null), plan);
});

test("the script's data block names the goal, never its link", () => {
  const data = buildData({ topic: "t", goal: normalizeGoal(ZG), commentCalls: goalCalls(ctaPlan(null), normalizeGoal(ZG)) });
  assert.deepEqual(data.goal, { kind: "free lead magnet", name: ZG.name, gets: ZG.gets, keyword: "CHECKLIST" });
  assert.ok(!JSON.stringify(data).includes("zoltangero.com"), "the link never reaches the AI");
  assert.equal(data.commentCalls.find((c) => c.place === "end").offer, ZG.name);
  assert.equal(buildData({ topic: "t" }).goal, undefined);
});

test("description and pinned comment for each kind, with and without a keyword", () => {
  const lead = normalizeGoal(ZG);
  assert.deepEqual(descriptionLines(lead), ["The free GoHighLevel starter checklist: https://zoltangero.com/ghl-checklist"]);
  assert.equal(pinnedComment(lead), "Get the free GoHighLevel starter checklist: https://zoltangero.com/ghl-checklist\nThe first ten things to set up in GoHighLevel, in order. Or comment CHECKLIST and I'll send you the link.");
  const plain = normalizeGoal({ ...ZG, keyword: null, gets: "" });
  assert.equal(pinnedComment(plain), "Get the free GoHighLevel starter checklist: https://zoltangero.com/ghl-checklist", "one line without a keyword");
  const offer = normalizeGoal({ kind: "offer", name: "my GoHighLevel course", url: "https://x.example/course", gets: "Twelve lessons, from zero to your first client", keyword: "COURSE" });
  assert.match(pinnedComment(offer), /^Get my GoHighLevel course: https:\/\/x\.example\/course\nTwelve lessons, from zero to your first client\. Or comment COURSE/);
  assert.ok(!pinnedComment(offer).includes(AFFILIATE_LINE));
  const aff = normalizeGoal({ kind: "affiliate", name: "GoHighLevel's 30 day free trial", url: "https://x.example/trial", gets: "", keyword: null });
  assert.deepEqual(descriptionLines(aff), ["GoHighLevel's 30 day free trial: https://x.example/trial", "Affiliate link: I may earn a commission."]);
  assert.equal(pinnedComment(aff), "Check out GoHighLevel's 30 day free trial: https://x.example/trial\nAffiliate link: I may earn a commission.");
  const sub = normalizeGoal({ kind: "subscribe", gets: "A new GoHighLevel tutorial every week." });
  assert.deepEqual(descriptionLines(sub, { youtubeUrl: "https://www.youtube.com/@zg/" }), ["Subscribe for a new GoHighLevel tutorial every week: https://www.youtube.com/@zg?sub_confirmation=1"]);
  assert.equal(pinnedComment(sub), "Subscribe for more videos like this.\nA new GoHighLevel tutorial every week.");
  assert.equal(pinnedComment(null), null);
  for (const g of [lead, plain, offer, aff, sub]) assert.ok(pinnedComment(g).split("\n").length <= 3, "one or two lines, plus the affiliate line");
});

test("the description: the goal on line one, an affiliate line, nothing else about sources; older cards as before", () => {
  const pub = { landingUrl: "https://old.example", commentCalls: [{ keyword: "CHECKLIST", gets: ZG.name }], chaptersText: "0:00 Intro" };
  const d = description("You learn the first ten steps.", pub, { goal: normalizeGoal(ZG) });
  assert.equal(d.split("\n")[0], "The free GoHighLevel starter checklist: https://zoltangero.com/ghl-checklist");
  assert.ok(!d.includes("old.example"), "one link, the goal's");
  assert.match(d, /CHECKLIST: the free GoHighLevel starter checklist/);
  const aff = description("S.", { commentCalls: [] }, { goal: normalizeGoal({ kind: "affiliate", name: "the trial", url: "https://x.example/t" }) });
  assert.equal(aff, "The trial: https://x.example/t\nAffiliate link: I may earn a commission.\n\nS.\n");
  assert.equal(description("S.", { landingUrl: "https://old.example", commentCalls: [] }), "S.\n\nhttps://old.example\n", "a card from before the goal");
  assert.equal(description("S.", { goal: { kind: "offer", name: "x", url: "https://card.example", gets: null, keyword: null, from: "identity" }, commentCalls: [] }).split("\n")[0], "X: https://card.example", "the card's goal when none is read now");
  const short = shortTexts({ title: "T", summary: "One. Two.", tags: ["ghl"] }, descriptionLines(normalizeGoal(ZG)));
  assert.match(short.description, /^One\. Two\.\n\nThe free GoHighLevel starter checklist: https:\/\/zoltangero\.com\/ghl-checklist\n\n#Shorts #ghl$/);
});

test("comments.txt and the card: the pinned comment, the goal's link for its keyword, valid card", async () => {
  const { writeExtras } = await import("./gates/render/export.mjs");
  const ident = tmp();
  saveGoal(ident, ZG);
  const { dir } = createProject({ projectsDir: tmp(), title: "Lesson 1", identity: "zg" });
  const sentences = [{ id: "s1", text: "Your setup is a mess.", start: 0, end: 2, dur: 2 }, { id: "s2", text: "Comment CHECKLIST below and I'll send you the free GoHighLevel starter checklist.", start: 2, end: 6, dur: 4 }];
  const script = { title: "T", open: { problem: "p", promise: "q", cta: null, credibility: null }, sections: [], ownershipCta: null, own: { recap: "r", cta: "Comment CHECKLIST below and I'll send you the free GoHighLevel starter checklist.", nextVideo: null }, commentCalls: [{ slot: "end", keyword: "CHECKLIST", temperature: "cold", gets: "a checklist", offer: ZG.name }, { slot: "start", keyword: "GUIDE", temperature: "cold", gets: "a free guide", offer: "the GoHighLevel glossary" }], publishing: { searchKeyword: null, landingUrl: ZG.url, nextVideo: null, playlist: null } };
  fs.writeFileSync(path.join(dir, "script.json"), JSON.stringify(script));
  fs.writeFileSync(path.join(dir, "sentences.json"), JSON.stringify(sentences));
  fs.writeFileSync(path.join(dir, "words.json"), JSON.stringify(sentences.map((s) => ({ text: s.text, start: s.start, end: s.end }))));
  fs.writeFileSync(path.join(dir, "script.md"), "# T\n\n## OPEN\n\nYour setup is a mess.\n\n## OWN\n\nComment CHECKLIST below and I'll send you the free GoHighLevel starter checklist.\n");
  fs.mkdirSync(path.join(dir, "out"));
  const r = writeExtras(dir, path.join(dir, "out", "video-1.mp4"), { language: "en", total: 6, project: { title: "Lesson 1" }, identityDir: ident });
  const card = JSON.parse(fs.readFileSync(r.cardFile, "utf8"));
  assert.deepEqual(validate(card, loadSchema("video-publishing-card")), []);
  assert.deepEqual(card.goal, { kind: "lead-magnet", name: ZG.name, url: ZG.url, gets: ZG.gets, keyword: "CHECKLIST", from: "identity" });
  assert.equal(card.landingUrl, ZG.url);
  assert.equal(card.pinnedComment, pinnedComment(normalizeGoal(ZG)));
  const text = fs.readFileSync(r.commentsFile, "utf8");
  assert.match(text, /^Pinned comment \(paste it under the video, then pin it\)\n\nGet the free GoHighLevel starter checklist: https:\/\/zoltangero\.com\/ghl-checklist\n/);
  assert.match(text, /Reply to CHECKLIST with: https:\/\/zoltangero\.com\/ghl-checklist/);
  assert.match(text, /Reply to GUIDE with the matching link\./, "a keyword with its own offer keeps its own reply");
  assert.ok(!/Landing page:/.test(text), "the goal's reply line replaces the old landing page line");
  // without a goal anywhere: the card says so and the old way stays
  const bare = writeExtras(dir, path.join(dir, "out", "video-1.mp4"), { language: "en", total: 6, project: { title: "Lesson 1" }, identityDir: tmp() });
  const plainCard = JSON.parse(fs.readFileSync(bare.cardFile, "utf8"));
  assert.equal(plainCard.goal, null);
  assert.equal(plainCard.pinnedComment, null);
  assert.equal(plainCard.landingUrl, ZG.url, "the script's own link");
  assert.deepEqual(validate(plainCard, loadSchema("video-publishing-card")), []);
  assert.deepEqual(replyLines(normalizeGoal({ ...ZG, kind: "affiliate" }), []), ["Reply to CHECKLIST with: https://zoltangero.com/ghl-checklist (Affiliate link: I may earn a commission.)"]);
});

test("the Goal page fills itself from what exists: the wizard's links, the old Settings, a comment call's offer", () => {
  const s = suggestions({ wizardAnswers: { gift: "https://zoltangero.com/ghl-checklist", course: "https://x.example/course", site: "not a link" }, channel: { landingUrl: "https://old.example", ctaText: "the old guide" }, cta: { offers: { CHECKLIST: "the free GoHighLevel starter checklist" } } });
  assert.deepEqual(s.map((x) => [x.goal.kind, x.goal.url, x.goal.source]), [
    ["lead-magnet", "https://zoltangero.com/ghl-checklist", "wizard"],
    ["offer", "https://x.example/course", "wizard"],
    ["lead-magnet", "https://old.example", "settings"],
    ["lead-magnet", "https://zoltangero.com/ghl-checklist", "cta"],
  ]);
  assert.equal(s[3].goal.name, "the free GoHighLevel starter checklist");
  assert.equal(s[3].goal.keyword, "CHECKLIST");
  assert.deepEqual(suggestions({}), [], "a fresh Identity: nothing to offer");
});
