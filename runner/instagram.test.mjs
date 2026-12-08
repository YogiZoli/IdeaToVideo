// instagram.test.mjs: the Instagram Trial Reel texts of a Short (DECISIONS 214). The caption with
// and without a goal keyword, the affiliate line first in the caption and in the DM, the four
// Bot Fields, at most 5 hashtags, the caption length limit, the rule made texts with no AI and
// with a failing AI, the AI's words in the code's shape, a 16:9 video with only the quiet line,
// the warnings, the files next to the card, the Identity's settings and the Import & Export row.
// Files only, no network.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { composeInstagram, ruleParts, keywordFor, cleanHashtags, warningsOf, dmTextOf, instagramText, cleanSettings, contextOf, instagramView, makeInstagram, writeRuleInstagram, loadSettings, saveSettings, settingsView, jsonFile, textFile, CAPTION_MAX, HASHTAGS_MAX, FOLD, LONG_LINE, YOUTUBE_AI_LINE, CREATOR_LINE } from "./instagram/index.mjs";
import { AFFILIATE_LINE, saveGoal } from "./goal/index.mjs";
import { createProject, loadProject, saveProject } from "./project.mjs";
import { EXPORTS } from "../app/src/lib/transferList.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv-ig-"));
const ZG = { kind: "lead-magnet", name: "the free GoHighLevel starter checklist", url: "https://zoltangero.com/ghl-checklist", gets: "The first ten things to set up in GoHighLevel, in order.", keyword: "CHECKLIST" };
const AFF = { kind: "affiliate", name: "GoHighLevel's 30 day trial", url: "https://example.com/ghl-trial", gets: "Try it free for 30 days.", keyword: "START" };
const PARTS = ruleParts({ title: "GoHighLevel in 30 seconds", summary: "What GoHighLevel does for a small business. Who it is for. Where to start.", tags: ["gohighlevel", "crm", "small business", "marketing automation", "ghl", "funnels", "extra"], firstSentence: "You pay for five tools that GoHighLevel replaces." });

test("the caption: hook, short lines, the call with the goal's keyword, at most 5 hashtags", () => {
  const ig = composeInstagram(PARTS, { goal: ZG, firstSentence: { start: 0, end: 2.4 } });
  assert.equal(ig.keyword, "CHECKLIST");
  assert.equal(ig.keywordSuggested, false);
  assert.ok(ig.caption.startsWith("You pay for five tools"), "the hook comes first");
  assert.match(ig.caption, /Comment CHECKLIST and I'll send you the free GoHighLevel starter checklist\./);
  assert.ok(ig.hashtags.length <= HASHTAGS_MAX);
  assert.equal(ig.caption.match(/#\S+/g).length, ig.hashtags.length);
  assert.ok(!ig.caption.includes("https://"), "no link in the caption: the DM brings it");
  assert.equal(ig.aboveFold, ig.caption.slice(0, FOLD));
});

test("a goal without a keyword: one short word, said to be a suggestion", () => {
  const ig = composeInstagram(PARTS, { goal: { ...ZG, keyword: null } });
  assert.equal(ig.keyword, "GUIDE");
  assert.equal(ig.keywordSuggested, true);
  assert.match(ig.caption, /Comment GUIDE and I'll send you/);
  assert.match(instagramText({ ...ig, file: "video-1.mp4" }), /a suggestion/);
  assert.equal(keywordFor({ ...ZG, keyword: null }, { endKeyword: "trigger" }).keyword, "TRIGGER", "the script's end call first");
  assert.equal(keywordFor({ kind: "subscribe" }).keyword, null);
  assert.equal(keywordFor(null).keyword, null);
});

test("no goal: no keyword, no DM, no Bot Fields, the caption asks to follow", () => {
  const ig = composeInstagram(PARTS, { goal: null });
  assert.equal(ig.keyword, null);
  assert.equal(ig.dmText, null);
  assert.deepEqual(ig.botFields, []);
  assert.match(ig.caption, /Follow for more\./);
  assert.match(ig.checklist.at(-1), /Identity, Goal/);
});

test("an affiliate goal: the affiliate line first in the caption, and in the DM", () => {
  const ig = composeInstagram(PARTS, { goal: AFF });
  assert.ok(ig.caption.startsWith(AFFILIATE_LINE), "above Instagram's more cut");
  assert.ok(ig.aboveFold.includes(AFFILIATE_LINE));
  assert.ok(ig.dmText.includes(AFFILIATE_LINE));
  assert.ok(ig.dmText.includes(AFF.url));
  const hu = composeInstagram(PARTS, { goal: AFF, language: "hu" });
  assert.ok(hu.caption.startsWith("Affiliate link: jutalékot kaphatok utána."), "in the content language");
  assert.ok(!hu.caption.includes(AFFILIATE_LINE));
  assert.match(hu.caption, /Írd be kommentbe: START/);
  const km = composeInstagram({ ...PARTS, affiliateLine: "TRANSLATED LINE" }, { goal: AFF, language: "km" });
  assert.ok(km.caption.startsWith("TRANSLATED LINE"), "a language not in the table: the AI's translation");
  assert.ok(!composeInstagram(PARTS, { goal: ZG }).caption.includes(AFFILIATE_LINE));
});

test("the ManyChat Bot Fields: keyword, link, dm_text, offer_name, plain values", () => {
  const ig = composeInstagram(PARTS, { goal: ZG });
  assert.deepEqual(ig.botFields.map((f) => f.field), ["keyword", "link", "dm_text", "offer_name"]);
  const v = Object.fromEntries(ig.botFields.map((f) => [f.field, f.value]));
  assert.equal(v.keyword, "CHECKLIST");
  assert.equal(v.link, ZG.url);
  assert.equal(v.dm_text, ig.dmText);
  assert.equal(v.offer_name, ZG.name);
  assert.ok(ig.dmText.includes(ZG.url) && ig.dmText.includes(ZG.gets));
  for (const f of ig.botFields) assert.ok(!/[<>{}]/.test(f.value), "no template syntax: pastes anywhere");
  assert.equal(dmTextOf({ kind: "subscribe" }), null);
});

test("hashtags: one word each, no duplicates, at most 5", () => {
  const h = cleanHashtags(["#crm", "CRM", "small business", "a", "#one", "two", "three", "four", "five"]);
  assert.deepEqual(h, ["#crm", "#smallbusiness", "#one", "#two", "#three"]);
  const many = composeInstagram({ ...PARTS, hashtags: Array.from({ length: 12 }, (_, i) => `tag${i}`) }, { goal: ZG });
  assert.equal(many.hashtags.length, 5);
});

test("the caption never goes over 2,200 characters, and the call and the affiliate line stay", () => {
  const long = { ...PARTS, hook: "H".repeat(140), lines: Array.from({ length: 4 }, () => "L".repeat(140)), hashtags: ["#a1"] };
  const ig = composeInstagram(long, { goal: { ...AFF, name: "N".repeat(160) } });
  assert.ok(ig.caption.length <= CAPTION_MAX);
  const huge = composeInstagram({ ...long, callLine: `Comment START ${"x".repeat(5000)}` }, { goal: AFF });
  assert.ok(huge.caption.length <= CAPTION_MAX);
  assert.ok(huge.caption.startsWith(AFFILIATE_LINE));
});

test("the cover, the checklist and the warnings", () => {
  const ig = composeInstagram(PARTS, { goal: ZG, firstSentence: { start: 0, end: 3 }, ai: { avatar: true, voice: true } });
  assert.equal(ig.cover.second, 1.5);
  assert.ok(ig.cover.words.split(" ").length <= 6);
  assert.match(ig.checklist[1], /Trial/);
  assert.match(ig.checklist[3], /AI label/);
  assert.match(ig.checklist[4], /ManyChat or GoHighLevel/);
  assert.match(composeInstagram(PARTS, { goal: ZG, ai: { avatar: false, voice: false } }).checklist[3], /No AI label/);
  assert.deepEqual(warningsOf({ seconds: 60, bytes: 50e6, width: 1080, height: 1920 }), []);
  assert.match(warningsOf({ seconds: 200 })[0], /3 minutes/);
  assert.match(warningsOf({ seconds: 30, bytes: 5 * 1024 ** 3 })[0], /4 GB/);
  assert.match(warningsOf({ seconds: 30, width: 1920, height: 1080 })[0], /not 9:16/);
  assert.ok(YOUTUBE_AI_LINE.includes("altered or synthetic") && !/[–—]/.test(YOUTUBE_AI_LINE + CREATOR_LINE + LONG_LINE));
});

// A rendered video on disk: a Short of ZG C2C, or a 16:9 lesson.
function video({ format = "short", goal = ZG, avatar = "approved" } = {}) {
  const identityDir = tmp();
  if (goal) saveGoal(identityDir, goal);
  const { dir } = createProject({ projectsDir: tmp(), title: "What is GoHighLevel?", identity: "zg" });
  const p = loadProject(dir);
  saveProject(dir, { ...p, recipe: { ...(p.recipe ?? {}), format }, gates: { ...p.gates, avatar: { state: avatar } } });
  fs.writeFileSync(path.join(dir, "packaging.json"), JSON.stringify({ title: "GoHighLevel in 30 seconds", titles: [], summary: "What it does. Who it is for. Where to start.", tags: ["gohighlevel", "crm"], chosen: true }));
  fs.writeFileSync(path.join(dir, "sentences.json"), JSON.stringify([{ id: "s1", start: 0, end: 2, text: "You pay for five tools." }, { id: "s2", start: 2, end: 29, text: "Here is one." }]));
  fs.mkdirSync(path.join(dir, "audio"), { recursive: true });
  fs.writeFileSync(path.join(dir, "audio", "voice.json"), JSON.stringify({ provider: "elevenlabs" }));
  fs.mkdirSync(path.join(dir, "out"), { recursive: true });
  const file = path.join(dir, "out", "video-20261208.mp4");
  fs.writeFileSync(file, "not a real video");
  return { dir, identityDir, file };
}

test("a Short: the rule made texts are written next to the card, as .instagram.txt and .json", () => {
  const { dir, identityDir, file } = video();
  const r = writeRuleInstagram(dir, file, identityDir);
  assert.equal(r.textFile, textFile(file));
  assert.ok(fs.existsSync(jsonFile(file)) && fs.existsSync(textFile(file)));
  const txt = fs.readFileSync(textFile(file), "utf8");
  assert.match(txt, /Comment CHECKLIST/);
  assert.match(txt, /ManyChat Bot Fields/);
  assert.match(txt, /Post it as a Trial Reel/);
  assert.ok(!fs.readdirSync(path.dirname(file)).some((f) => f.endsWith(".part")));
  const view = instagramView(dir, file, identityDir);
  assert.equal(view.format, "short");
  assert.equal(view.written, "rules");
  assert.deepEqual(view.ai, { avatar: true, voice: true });
});

test("a goal changed after the render: the view follows it", () => {
  const { dir, identityDir, file } = video();
  writeRuleInstagram(dir, file, identityDir);
  saveGoal(identityDir, AFF);
  const view = instagramView(dir, file, identityDir);
  assert.equal(view.keyword, "START");
  assert.ok(view.caption.startsWith(AFFILIATE_LINE));
});

test("a 16:9 video gets no Instagram block, only the quiet line", () => {
  const { dir, identityDir, file } = video({ format: "long" });
  assert.equal(writeRuleInstagram(dir, file, identityDir), null);
  const view = instagramView(dir, file, identityDir);
  assert.deepEqual(view, { schema: "instagram-texts/1", format: "long", note: LONG_LINE });
  assert.equal(view.note, "Instagram takes 9:16 videos. Make a Short of this topic for Instagram.");
  assert.ok(!fs.existsSync(textFile(file)));
});

const answer = { hook: "Five tools, one bill.", lines: ["What GoHighLevel replaces.", "Who it is for."], callLine: "Comment CHECKLIST and I'll send you my starter checklist.", hashtags: ["#gohighlevel", "#crm", "#smallbusiness", "#automation", "#funnels", "#sixth"], coverWords: "Five tools, one bill", dmIntro: "Here is your checklist:", affiliateLine: null };
const llmWith = (a) => ({ provider: "gemini", apiKey: "stand-in", sleep: async () => {}, fetchImpl: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(a) } }] }) }) });

test("with the AI: its words, the code's shape and limits", async () => {
  const { dir, identityDir, file } = video();
  const r = await makeInstagram({ llm: llmWith({ ...answer, hashtags: answer.hashtags.slice(0, 5) }), projectDir: dir, videoFile: file, identityDir });
  assert.equal(r.written, "ai");
  assert.ok(r.caption.startsWith("Five tools, one bill."));
  assert.match(r.caption, /Comment CHECKLIST and I'll send you my starter checklist\./);
  assert.ok(r.dmText.startsWith("Here is your checklist:") && r.dmText.includes(ZG.url));
  assert.equal(r.aiTried, true);
});

test("no AI, or an AI that does not answer right: the rule made texts and one plain note", async () => {
  const { dir, identityDir, file } = video();
  const none = await makeInstagram({ llm: null, projectDir: dir, videoFile: file, identityDir });
  assert.equal(none.written, "rules");
  assert.match(none.note, /No AI key/);
  assert.match(none.caption, /Comment CHECKLIST/);
  const bad = await makeInstagram({ llm: llmWith({ ...answer, callLine: "Comment below.", lines: ["one"] }), projectDir: dir, videoFile: file, identityDir });
  assert.equal(bad.written, "rules");
  assert.match(bad.note, /made by rule/);
  assert.match(bad.caption, /Comment CHECKLIST/);
});

test("contextOf: the goal, the keyword, the length and the AI made parts", () => {
  const { dir, identityDir, file } = video({ goal: null, avatar: "skipped" });
  const ctx = contextOf(dir, file, identityDir);
  assert.equal(ctx.short, true);
  assert.equal(ctx.goal, null);
  assert.equal(ctx.keyword, null);
  assert.equal(ctx.seconds, 29);
  assert.deepEqual(ctx.ai, { avatar: false, voice: true });
});

test("the Identity's Instagram settings: the handle and the account type, Creator first", () => {
  const dir = tmp();
  assert.deepEqual(loadSettings(dir), { handle: null, accountType: "creator" });
  assert.deepEqual(saveSettings(dir, { handle: "@zoltan.gero", accountType: "business" }), { handle: "zoltan.gero", accountType: "business" });
  assert.equal(loadSettings(dir).handle, "zoltan.gero");
  assert.equal(cleanSettings({ handle: "https://www.instagram.com/zg_c2c/" }).handle, "zg_c2c");
  assert.throws(() => cleanSettings({ handle: "not a handle!" }), /letters, numbers/);
  const v = settingsView(dir);
  assert.equal(v.accountTypes[0].id, "creator");
  assert.match(v.creatorLine, /Creator/);
});

test("Import & Export lists the Instagram texts", () => {
  assert.ok(EXPORTS.some((r) => /Instagram/.test(r.what) && /\.instagram\.txt/.test(r.files)));
});
