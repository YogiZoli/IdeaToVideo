// thumbnail-model.test.mjs: the thumbnail's picture model (DECISIONS 214) without a service or the
// engine. OpenRouter's Images API and Kie AI's Seedream against stand-ins (a picture, no credit, a
// spending limit, a used-up quota, a rate limit, no answer), the default model and its price, the
// words with no AI, the free layout at phone size, its colours, the license ledger and the honest
// fallback on each picture.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as openrouter from "./thumbnail/openrouter-image.mjs";
import * as kie from "./thumbnail/kie-image.mjs";
import { MODELS, DEFAULT_MODEL, modelOf, modelChoices, pictureUsd, serviceOf } from "./thumbnail/models.mjs";
import { ruleIdeas, strongWords, wordsIssue } from "./thumbnail/ideas.mjs";
import { freeLayout, freeColors, freeHtml, FREE_MIN_PX, FREE_MAX_PX } from "./thumbnail/compose.mjs";
import { make, setWords } from "./thumbnail/index.mjs";
import { readLedger } from "./assets/license.mjs";
import { cardForPreset, contrast } from "./brand/card.mjs";
import { promptRefusal } from "./generate/kie.mjs";
import { createProject } from "./project.mjs";

const KEY = "sk-or-v1-TESTKEY000000000000000000000000000000";
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...Array(60).fill(7), 0xff, 0xd9]);
const headers = (h = {}) => ({ get: (k) => h[k.toLowerCase()] ?? null });
const answer = (status, body, h = {}) => ({
  ok: status < 400,
  status,
  headers: headers(h),
  text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
  json: async () => body,
  arrayBuffer: async () => jpeg.buffer.slice(jpeg.byteOffset, jpeg.byteOffset + jpeg.length),
});
const PICTURE = { data: [{ b64_json: jpeg.toString("base64"), media_type: "image/jpeg" }], usage: { cost: 0.021 } };
const never = async () => assert.fail("no waiting");

test("default model: Seedream 5.5 on OpenRouter, about 2 cents a picture, takes photos; Gemini stays a choice", () => {
  assert.equal(DEFAULT_MODEL, "seedream-5.5");
  const m = modelOf(DEFAULT_MODEL);
  assert.equal(m.service, "openrouter");
  assert.equal(m.remote, "bytedance-seed/seedream-5-5");
  assert.ok(m.maxRefs >= 1, "it takes reference photos");
  assert.equal(pictureUsd(m, 0), 0.02);
  assert.ok(pictureUsd(m, 2) > pictureUsd(m, 0));
  assert.ok(pictureUsd(m, 3) * 3 < 0.15, "three thumbnails with three photos stay under 15 cents");
  const choices = modelChoices();
  assert.equal(choices.filter((c) => c.default).length, 1);
  assert.equal(choices.find((c) => c.default).id, DEFAULT_MODEL);
  for (const id of ["seedream-5.0-flash", "qwen-image-3", "kie-seedream-5.5", "gemini-nano-banana-2.1", "gemini-3-pro-image", "brand"]) assert.ok(MODELS[id], id);
  for (const c of choices.filter((x) => !x.test)) assert.match(c.price, /cent|free/i, `${c.id} has a plain price line`);
  assert.equal(serviceOf("kie-seedream-5.5"), "kie");
  assert.equal(serviceOf("gemini-3-pro-image"), "gemini");
});

test("OpenRouter: the Images body, one picture with its cost, the key only in the header", async () => {
  const b = openrouter.requestBody({ model: "bytedance-seed/seedream-5-5", prompt: "P", refs: [{ mime: "image/png", data: "QUJD" }] });
  assert.equal(b.aspect_ratio, "16:9");
  assert.equal(b.response_format, "b64_json");
  assert.equal(b.output_format, "jpeg");
  assert.deepEqual(b.input_references, [{ type: "image_url", image_url: { url: "data:image/png;base64,QUJD" } }]);
  assert.equal(openrouter.requestBody({ model: "qwen/qwen-image-3", prompt: "P" }).input_references, undefined);
  const seen = [];
  const fetchImpl = async (url, init) => (seen.push({ url, init }), answer(200, PICTURE));
  const r = await openrouter.makePicture({ apiKey: KEY, fetchImpl, model: "bytedance-seed/seedream-5-5", prompt: "P", sleep: never });
  assert.deepEqual(r.bytes, jpeg);
  assert.equal(r.costUsd, 0.021);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, openrouter.ENDPOINT);
  assert.equal(seen[0].init.headers.authorization, `Bearer ${KEY}`);
  assert.ok(seen[0].init.signal, "a timeout");
  assert.ok(!seen[0].init.body.includes(KEY));
  await assert.rejects(openrouter.makePicture({ apiKey: "", fetchImpl, model: "m", prompt: "P" }), /No OpenRouter API key/);
});

test("OpenRouter: no credit (402) and a spending limit (403) stop at once, one sentence, no key in it", async () => {
  for (const [status, re] of [
    [402, /no credit left for pictures/],
    [403, /spending limit/],
  ]) {
    let calls = 0;
    const fetchImpl = async () => (calls++, answer(status, { error: { code: status, message: `Insufficient credits for key ${KEY}` } }));
    const e = await openrouter.makePicture({ apiKey: KEY, fetchImpl, model: "m", prompt: "P", sleep: never }).catch((x) => x);
    assert.equal(calls, 1, `${status}: one call`);
    assert.equal(e.quota, true);
    assert.match(e.message, re);
    assert.ok(!e.message.includes(KEY) && !String(e.detail).includes(KEY), "no key in the message");
  }
});

test("OpenRouter: a used-up quota (429) stops at once; a rate limit waits at most twice", async () => {
  let calls = 0;
  const quota = async () => (calls++, answer(429, { error: { code: 429, message: "Key limit exceeded: insufficient credits for this request" } }));
  const e = await openrouter.makePicture({ apiKey: KEY, fetchImpl: quota, model: "m", prompt: "P", sleep: never }).catch((x) => x);
  assert.equal(calls, 1);
  assert.equal(e.quota, true);

  calls = 0;
  const slept = [];
  const rate = async () => (calls++, answer(429, { error: { code: 429, message: "Rate limit exceeded, slow down" } }, { "retry-after": "3" }));
  const e2 = await openrouter.makePicture({ apiKey: KEY, fetchImpl: rate, model: "m", prompt: "P", sleep: async (ms) => slept.push(ms) }).catch((x) => x);
  assert.equal(calls, 3, "the first call and at most 2 more");
  assert.equal(slept.length, 2);
  assert.equal(e2.rate, true);
  assert.equal(e2.transient, true);

  calls = 0;
  const once = async () => (calls++ ? answer(200, PICTURE) : answer(429, { error: { code: 429, message: "Rate limit exceeded" } }, { "retry-after": "1" }));
  const ok = await openrouter.makePicture({ apiKey: KEY, fetchImpl: once, model: "m", prompt: "P", sleep: async () => {} });
  assert.deepEqual(ok.bytes, jpeg);
});

test("OpenRouter: a request with no answer is never sent again", async () => {
  let calls = 0;
  const lost = async () => {
    calls++;
    throw new Error(`socket hang up ${KEY}`);
  };
  const e = await openrouter.makePicture({ apiKey: KEY, fetchImpl: lost, model: "m", prompt: "P", sleep: never }).catch((x) => x);
  assert.equal(calls, 1);
  assert.equal(e.stop, true);
  assert.match(e.message, /not asked for again/);
  assert.ok(!e.message.includes(KEY));
});

test("Kie AI: the Seedream order (photos uploaded first), the picture read when the task is done", async () => {
  const m = modelOf("kie-seedream-5.5");
  assert.deepEqual(kie.orderBody({ model: m, prompt: "P" }), { model: "seedream/5-5-text-to-image", input: { prompt: "P", aspect_ratio: "16:9", size: "1K", output_format: "jpeg" } });
  assert.equal(kie.orderBody({ model: m, prompt: "P", imageUrls: ["https://x/a.jpg"] }).model, "seedream/5-5-image-to-image");
  const posts = [];
  const fetchImpl = async (url, init = {}) => {
    if (init.method === "POST") {
      posts.push({ url, body: JSON.parse(init.body) });
      if (/upload/.test(url)) return answer(200, { code: 200, data: { downloadUrl: "https://files.example/face-1.jpg" } });
      return answer(200, { code: 200, data: { taskId: "t1" } });
    }
    if (/recordInfo/.test(url)) return answer(200, { code: 200, data: { state: "success", resultJson: JSON.stringify({ resultUrls: ["https://files.example/out.jpg"] }) } });
    return answer(200, "");
  };
  const r = await kie.makePicture({ apiKey: "k", fetchImpl, model: m, prompt: "P", refs: [{ mime: "image/jpeg", data: "QUJD" }], sleep: async () => {} });
  assert.deepEqual(r.bytes, jpeg);
  assert.equal(posts.length, 2, "one upload, one order");
  assert.deepEqual(posts[1].body.input.image_urls, ["https://files.example/face-1.jpg"]);

  let orders = 0;
  const poor = async (url, init = {}) => (init.method === "POST" ? (orders++, answer(200, { code: 402, msg: "Insufficient credits" })) : answer(200, {}));
  const e = await kie.makePicture({ apiKey: "k", fetchImpl: poor, model: m, prompt: "P" }).catch((x) => x);
  assert.equal(orders, 1);
  assert.equal(e.quota, true);
  assert.match(e.message, /too few credits/);
});

test("words with no AI: the title's own question, then its strong words; never a name in the picture", () => {
  const title = "What Is GoHighLevel? Explained for Coaches and Course Creators";
  assert.deepEqual(strongWords("How to stop wasting time"), ["stop", "wasting", "time"]);
  const ideas = ruleIdeas({ title, count: 3 });
  assert.deepEqual(
    ideas.map((x) => x.words),
    ["What Is GoHighLevel?", "GoHighLevel Coaches Course", "Coaches Course Creators"],
  );
  for (const x of ideas) {
    assert.equal(wordsIssue(x.words), null);
    assert.equal(promptRefusal(x.picture), null, "the picture names nothing");
    assert.ok(x.accent >= 0);
  }
  assert.equal(new Set(ideas.map((x) => x.words)).size, 3, "three different cuts");
  assert.equal(ruleIdeas({ title: "Stop", count: 3 }).length, 3);
});

test("free layout: big words; the estimate (it errs small, the page grows them) at least 14 px on YouTube's phone list for 3 or 4 short words", () => {
  for (const w of ["Stop Wasting Time", "10X Your Views", "Earn More Now", "Save 10 Hours", "Do This First"]) {
    const { lines, px } = freeLayout(w);
    assert.ok(px >= FREE_MIN_PX, `${w}: ${px}px`);
    assert.ok(px <= FREE_MAX_PX);
    assert.ok(lines.length >= 1 && lines.length <= 3);
    assert.equal(lines.join(" "), w.toUpperCase());
  }
  // equal size: fewer lines
  assert.deepEqual(freeLayout("What Is GoHighLevel?").lines, ["WHAT IS", "GOHIGHLEVEL?"]);
  const colors = freeColors(cardForPreset());
  const html = freeHtml({ words: "Stop <wasting> time", accent: 1, colors, family: "Inter", slot: 2, icon: { d: ["M1 1L2 2"] } });
  assert.match(html, /<span class="w a">&lt;WASTING&gt;<\/span>/);
  assert.match(html, /<svg viewBox="0 0 24 24"/);
  assert.match(html, /data-composition-id="main"/);
  assert.match(freeHtml({ words: "A B", colors, family: "Inter", cutout: "person.png" }), /<img id="person" src="person\.png"/);
});

test("free colours: white words at 7:1 or better, the key word's block at 4.5:1, from the Brand", () => {
  for (const preset of [undefined, "warm-editorial", "neon-noir"]) {
    let card;
    try {
      card = cardForPreset(preset);
    } catch {
      continue;
    }
    const c = freeColors(card);
    assert.ok(contrast(c.text, c.bg) >= 7, `${preset} words`);
    assert.ok(contrast(c.accent, c.bg) >= 4.5, `${preset} block`);
    assert.ok(contrast(c.accentText, c.accent) >= 3, `${preset} key word`);
  }
});

function setup() {
  const { dir } = createProject({ projectsDir: fs.mkdtempSync(path.join(os.tmpdir(), "itv-tm-p-")), title: "How to stop wasting time" });
  const identityDir = fs.mkdtempSync(path.join(os.tmpdir(), "itv-tm-i-"));
  return { dir, identityDir };
}
const IDEAS = { choices: [{ message: { content: JSON.stringify({ ideas: [1, 2, 3].map((n) => ({ words: `Idea number ${n}`, accent: 1, picture: `a calm desk ${n}`, icon: "clock" })) }) } }] };
const composeStub = (made) => async ({ out, layout, icon, cutout }) => (made.push({ file: path.basename(out), layout: layout ?? "picture", icon: icon?.name ?? null, cutout }), fs.writeFileSync(out, "jpg"), { bytes: 3, textRatio: 8, accentRatio: 5 });

test("make: each paid picture in assets_license.json with model, prompt, cost and date", async () => {
  const { dir, identityDir } = setup();
  const fetchImpl = async (url) => (/images/.test(url) ? answer(200, PICTURE) : answer(200, IDEAS));
  const made = [];
  const r = await make({ projectDir: dir, identityDir, apiKey: KEY, keys: [{ provider: "deepseek", apiKey: "d" }], fetchImpl, sleep: never, parts: { compose: composeStub(made) } });
  assert.equal(r.errors.length, 0);
  assert.ok(made.every((x) => x.layout === "picture"));
  assert.ok(r.variants.every((v) => v.model === DEFAULT_MODEL && v.fallback === null && v.costUsd === 0.021));
  const ledger = readLedger(dir).assets;
  assert.equal(ledger.length, 3);
  for (const a of ledger) {
    assert.equal(a.source, "openrouter");
    assert.equal(a.license, "openrouter-terms");
    assert.equal(a.model, "bytedance-seed/seedream-5-5");
    assert.match(a.prompt, /a calm desk/);
    assert.equal(a.costUsd, 0.021, "OpenRouter's own cost");
    assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(promptRefusal(a.prompt), null, "the prompt names nothing");
  }
  assert.ok(!fs.readFileSync(path.join(dir, "log.txt"), "utf8").includes(KEY));
});

test("make: no credit after picture 1: one paid call more, the rest drawn by code, each says so", async () => {
  const { dir, identityDir } = setup();
  let pictures = 0;
  const fetchImpl = async (url) => {
    if (!/images/.test(url)) return answer(200, IDEAS);
    return ++pictures === 1 ? answer(200, PICTURE) : answer(402, { error: { code: 402, message: "Insufficient credits" } });
  };
  const made = [];
  const r = await make({ projectDir: dir, identityDir, apiKey: KEY, keys: [{ provider: "deepseek", apiKey: "d" }], fetchImpl, sleep: never, parts: { compose: composeStub(made) } });
  assert.equal(pictures, 2, "picture 3 is not asked for");
  assert.deepEqual(
    made.map((x) => x.layout),
    ["picture", "free", "free"],
  );
  assert.ok(made.slice(1).every((x) => x.icon), "with no photo, an icon that fits the topic");
  const [one, two, three] = r.variants;
  assert.equal(one.fallback, null);
  for (const v of [two, three]) {
    assert.equal(v.model, "brand");
    assert.equal(v.layout, "free");
    assert.equal(v.costUsd, 0);
    assert.deepEqual(Object.keys(v.fallback), ["from", "label", "why"]);
    assert.equal(v.fallback.from, DEFAULT_MODEL);
    assert.match(v.fallback.why, /no credit left/);
  }
  assert.match(r.note, /These thumbnails were made free instead, drawn by code in your Brand's colours\. Each one says so, with a button to try Seedream 5\.5/);
  assert.equal(readLedger(dir).assets.length, 1, "only the paid picture is in the ledger");

  // Edit words on a free picture: drawn again by code with the same icon, free
  const again = [];
  await setWords({ projectDir: dir, identityDir, slot: 2, words: "New words here", parts: { compose: composeStub(again) } });
  assert.equal(again[0].layout, "free");
  assert.equal(again[0].icon, made[1].icon);
});

test("make: no AI answers for the words: the title's words, a note, the pictures still made", async () => {
  const { dir, identityDir } = setup();
  const made = [];
  const r = await make({ projectDir: dir, identityDir, model: "brand", keys: [], fetchImpl: async () => assert.fail("no call at all"), parts: { compose: composeStub(made) } });
  assert.equal(made.length, 3);
  assert.ok(made.every((x) => x.layout === "free"));
  assert.match(r.wordsNote, /come from the title's strongest words/);
  assert.ok(r.variants.every((v) => v.fallback === null && v.costUsd === 0), "free by choice: no fallback line");
  await assert.rejects(make({ projectDir: dir, identityDir, keys: [], fetchImpl: async () => answer(200, PICTURE), parts: { compose: composeStub([]) } }), /No OpenRouter key is saved/);
});
