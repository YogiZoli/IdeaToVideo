// A 429 is read before anything waits for it (DECISIONS 206): a used-up quota stops at once,
// a rate limit waits at most twice, a busy server (5xx) keeps its three minutes. On 2026-12-07
// Make thumbnails asked Gemini for pictures 21 times in 8 minutes on a key with no picture quota.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readLimit, limitError, patiently, WAITS, RATE_WAITS } from "./providers/retry.mjs";
import { makePicture } from "./thumbnail/gemini-image.mjs";
import { make, JOB_WAIT_SECONDS } from "./thumbnail/index.mjs";
import { retrying } from "./net.mjs";
import { chat, ROUND_WAITS } from "./providers/llm.mjs";
import { createProject } from "./project.mjs";

const KEY = "AIzaTESTKEY0000000000000000000000000000";
const headers = (h = {}) => ({ get: (k) => h[k.toLowerCase()] ?? null });
const answer = (status, body, h = {}) => ({ ok: status < 400, status, headers: headers(h), text: async () => (typeof body === "string" ? body : JSON.stringify(body)), json: async () => body, clone() { return this; } });

// Google's answer for a key whose free tier has no picture quota at all (the shape of 2026-12-07)
const NO_QUOTA = {
  error: {
    code: 429,
    status: "RESOURCE_EXHAUSTED",
    message: "You exceeded your current quota, please check your plan and billing details. Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-nano-banana-2.1",
    details: [
      { "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests", quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier", quotaDimensions: { model: "gemini-nano-banana-2.1" } }] },
      { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "38s" },
    ],
  },
};
// a real per minute limit: it passes by waiting
const PER_MINUTE = {
  error: {
    code: 429,
    status: "RESOURCE_EXHAUSTED",
    message: "Resource has been exhausted (e.g. check quota).",
    details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: "GenerateRequestsPerMinutePerProjectPerModel", quotaValue: "10" }] }],
  },
};

test("429 read: no quota (limit 0, per day) is quota; a per minute limit is a rate limit with its wait", () => {
  const q = readLimit(429, JSON.stringify(NO_QUOTA));
  assert.equal(q.kind, "quota");
  assert.equal(q.zero, true);
  assert.match(q.detail, /PerDay.*limit 0/);
  const r = readLimit(429, JSON.stringify(PER_MINUTE), headers({ "retry-after": "20" }));
  assert.equal(r.kind, "rate");
  assert.equal(r.retryAfter, 20);
  assert.equal(readLimit(429, "", null).kind, "rate", "a bare 429 is a rate limit");
  assert.equal(readLimit(402, "").kind, "quota", "402 Payment Required is always out of credit");
  assert.equal(readLimit(429, JSON.stringify({ detail: { status: "quota_exceeded", message: "This request exceeds your quota." } })).kind, "quota", "ElevenLabs words");
  assert.equal(readLimit(429, JSON.stringify({ code: 429, msg: "Insufficient credits" })).kind, "quota", "Kie AI words");
  assert.equal(readLimit(503, "x").kind, null, "a busy server is not a limit");
});

test("a picture with no quota: one call, a QuotaError with one plain sentence, no key in it", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return answer(429, NO_QUOTA);
  };
  const slept = [];
  await assert.rejects(makePicture({ apiKey: KEY, fetchImpl, model: "gemini-nano-banana-2.1", prompt: "P", sleep: async (ms) => slept.push(ms) }), (e) => {
    assert.equal(e.quota, true);
    assert.match(e.message, /^Your Gemini key has no picture quota\. Turn on billing for this key in Google AI Studio, or pick another picture model\.$/);
    assert.ok(!e.message.includes(KEY));
    return true;
  });
  assert.equal(calls, 1, "a used-up quota is never tried again");
  assert.equal(slept.length, 0);
});

test("a rate limit with Retry-After: at most 2 waits, the service's own wait, capped at 30 s", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return answer(429, PER_MINUTE, { "retry-after": "20" });
  };
  const slept = [];
  const said = [];
  await assert.rejects(makePicture({ apiKey: KEY, fetchImpl, model: "m", prompt: "P", sleep: async (ms) => slept.push(ms), onRetry: (r) => said.push(r) }), /limiting picture calls/);
  assert.equal(calls, 1 + RATE_WAITS.length);
  assert.deepEqual(slept, [20000, 20000], "Retry-After is honoured");
  assert.match(said[0].message, /says to slow down \(HTTP 429, a rate limit\)\. Trying again in 20 s \(1 of 2\)/);
  // a long Retry-After is capped
  const long = [];
  await assert.rejects(makePicture({ apiKey: KEY, fetchImpl: async () => answer(429, PER_MINUTE, { "retry-after": "300" }), model: "m", prompt: "P", sleep: async (ms) => long.push(ms) }));
  assert.deepEqual(long, [30000, 30000]);
});

test("a 503 keeps the long patience of a busy server (7 waits)", async () => {
  let calls = 0;
  const slept = [];
  await assert.rejects(makePicture({ apiKey: KEY, fetchImpl: async () => (calls++, answer(503, { error: { message: "overloaded" } })), model: "m", prompt: "P", sleep: async (ms) => slept.push(ms) }), /HTTP 503/);
  assert.equal(calls, WAITS.length + 1);
  assert.deepEqual(slept, WAITS.map((s) => s * 1000));
});

test("a shared budget: one job never waits longer than its seconds in all", async () => {
  const budget = { seconds: 25 };
  const slept = [];
  const busy = async () => {
    throw limitError(429, "", headers({ "retry-after": "20" }), { quota: "q", rate: "r" });
  };
  await assert.rejects(patiently(busy, { budget, sleep: async (ms) => slept.push(ms) }));
  assert.deepEqual(slept, [20000, 5000]);
  await assert.rejects(patiently(busy, { budget, sleep: async (ms) => slept.push(ms) }));
  assert.equal(slept.length, 2, "the budget is used up: the next call is not waited for");
});

test("Make thumbnails with no picture quota: one paid call, pictures 2 and 3 not asked, all made free, one sentence", async () => {
  const { dir } = createProject({ projectsDir: fs.mkdtempSync(path.join(os.tmpdir(), "itv-429-p-")), title: "How to stop wasting time" });
  const identityDir = fs.mkdtempSync(path.join(os.tmpdir(), "itv-429-i-"));
  const pictureCalls = [];
  const fetchImpl = async (url, init) => {
    if (/interactions/.test(url)) {
      pictureCalls.push(url);
      return answer(429, NO_QUOTA);
    }
    // the ideas call (a text model): three ideas
    const ideas = [1, 2, 3].map((n) => ({ words: `Idea ${n}`, accent: 0, picture: `picture ${n}` }));
    return answer(200, { choices: [{ message: { content: JSON.stringify({ ideas }) } }] });
  };
  const made = [];
  const parts = {
    compose: async ({ out, layout }) => (made.push([path.basename(out), layout]), fs.writeFileSync(out, "jpg"), { bytes: 3, textRatio: 7, accentRatio: 4.5 }),
  };
  const progress = [];
  const started = Date.now();
  const keys = [{ provider: "gemini", apiKey: KEY }];
  const r = await make({ projectDir: dir, identityDir, apiKey: KEY, model: "gemini-nano-banana-2.1", keys, fetchImpl, sleep: async () => assert.fail("no waiting for a used-up quota"), onProgress: (p) => progress.push(p), parts });
  assert.ok(Date.now() - started < 5000, "the answer comes within seconds");
  assert.equal(pictureCalls.length, 1, "pictures 2 and 3 are not asked for");
  assert.deepEqual(made, [["v1.jpg", "free"], ["v2.jpg", "free"], ["v3.jpg", "free"]]);
  assert.equal(r.errors.length, 0);
  assert.ok(r.variants.every((v) => v.model === "brand" && v.withFace === false && v.layout === "free"));
  assert.ok(r.variants.every((v) => v.fallback?.from === "gemini-nano-banana-2.1" && /no picture quota/.test(v.fallback.why)), "each picture says it was made free, and why");
  const stop = progress.find((p) => p.step === "stopped");
  assert.equal(stop.message, "Picture 1 of 3: Your Gemini key has no picture quota. Turn on billing for this key in Google AI Studio, or pick another picture model.");
  assert.match(r.note, /no picture quota.*These thumbnails were made free instead, drawn by code in your Brand's colours\. Each one says so, with a button to try/);
  assert.ok(!JSON.stringify(progress).includes(KEY) && !r.note.includes(KEY));
  assert.match(fs.readFileSync(path.join(dir, "log.txt"), "utf8"), /Gemini stopped at picture 1 \(no credit or quota, GenerateRequestsPerDayPerProjectPerModel-FreeTier/);
  assert.equal(JOB_WAIT_SECONDS, 60);
});

test("a free read (GET) that meets a used-up quota is not tried again; a rate limit is", async () => {
  let calls = 0;
  const f = retrying(async () => (calls++, answer(429, NO_QUOTA)), { sleep: async () => {} });
  assert.equal((await f("https://example.com")).status, 429);
  assert.equal(calls, 1);
  calls = 0;
  const g = retrying(async () => (calls++, answer(429, PER_MINUTE)), { sleep: async () => {} });
  await g("https://example.com");
  assert.equal(calls, 3);
});

test("AI text: every model out of quota answers at once, no rounds of waiting", async () => {
  const calls = [];
  const slept = [];
  const fetchImpl = async (url, init) => (calls.push(JSON.parse(init.body).model), answer(429, NO_QUOTA));
  await assert.rejects(chat({ provider: "gemini", apiKey: KEY, messages: [{ role: "user", content: "x" }], fetchImpl, sleep: async (ms) => slept.push(ms), fallbacks: [] }), (e) => {
    assert.equal(e.quota, true);
    assert.match(e.message, /quota is used up for this model/);
    assert.ok(!e.message.includes(KEY));
    return true;
  });
  assert.ok(calls.length >= 1 && new Set(calls).size === calls.length, "each model asked once, no quick retries");
  assert.equal(slept.filter((ms) => ms >= ROUND_WAITS[0] * 1000).length, 0, "no round waits");
});
