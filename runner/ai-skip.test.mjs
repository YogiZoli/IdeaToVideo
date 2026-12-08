// The AI chain's skip list (DECISIONS 210): a service that answered "no credit", "no such
// model" or "quota used up" is not asked again in the next steps, and the user is told once.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chat, testKey, onLlmEvent, useSkipEnv, skippedNow, skipKind, LlmError, bestDefault } from "./providers/llm.mjs";

const answer = (status, body) => new Response(JSON.stringify(body), { status });
const ok = (text) => answer(200, { choices: [{ message: { content: text } }] });
const noWait = async () => {};
const byHost = (table) => {
  const calls = [];
  const f = async (url) => {
    const host = new URL(url).hostname;
    calls.push(host);
    const act = Object.entries(table).find(([k]) => host.includes(k))?.[1];
    if (typeof act === "number") return answer(act, { error: { message: "nope" } });
    return ok(act ?? "fine");
  };
  f.calls = calls;
  return f;
};

function withData(fn) {
  return async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "itv-skip-"));
    const events = [];
    useSkipEnv({ ITV_DATA_DIR: dir });
    onLlmEvent((e) => events.push(e));
    try {
      await fn({ dir, events });
    } finally {
      useSkipEnv(process.env);
      onLlmEvent(null);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}

test("skip kinds: no credit, no model, quota and a rejected key are dead; overloaded is busy", () => {
  assert.equal(skipKind(new LlmError("x", { status: 402 })), "dead");
  assert.equal(skipKind(new LlmError("x", { status: 404 })), "dead");
  assert.equal(skipKind(new LlmError("Claude says the account has no credit left.", { status: 400 })), "dead");
  assert.equal(skipKind(Object.assign(new LlmError("x", { status: 429 }), { quota: true })), "dead");
  assert.equal(skipKind(new LlmError("x", { status: 503 })), "busy");
  assert.equal(skipKind(new LlmError("x", { status: 400 })), null);
  assert.equal(skipKind(new Error("x")), null);
});

test("a service with no credit is skipped in the next step and named once", withData(async ({ events }) => {
  const f = byHost({ deepseek: 402, groq: "from groq" });
  const opts = { provider: "gemini", apiKey: "k1", model: "m", messages: [], sleep: noWait };
  const fallbacks = [{ provider: "deepseek", apiKey: "k2" }, { provider: "groq", apiKey: "k3" }];
  // step 1: Gemini says no credit, DeepSeek too, Groq answers
  const g1 = byHost({ generativelanguage: 402, deepseek: 402, groq: "from groq" });
  assert.equal(await chat({ ...opts, fetchImpl: g1, fallbacks }), "from groq");
  assert.deepEqual(Object.keys(skippedNow()).sort(), ["deepseek", "gemini"]);
  assert.equal(skippedNow().deepseek.kind, "dead");
  // step 2: neither is asked again, Groq answers at once
  assert.equal(await chat({ ...opts, fetchImpl: f, fallbacks }), "from groq");
  assert.ok(!f.calls.some((h) => h.includes("deepseek") || h.includes("generativelanguage")), f.calls.join());
  const told = events.filter((e) => e.step === "skip-provider");
  assert.deepEqual(told.map((e) => e.provider).sort(), ["deepseek", "gemini"], "each named once");
  assert.match(told[0].message, /skipped for about \d+ min/);
}));

test("an overloaded service is tried once more when nothing else answers", withData(async () => {
  const fallbacks = [{ provider: "groq", apiKey: "k3" }];
  const opts = { provider: "gemini", apiKey: "k1", model: "m", messages: [], sleep: noWait, fallbacks };
  await assert.rejects(chat({ ...opts, fetchImpl: byHost({ generativelanguage: 503, groq: 503 }) }), (e) => e.offline === true);
  assert.equal(skippedNow().gemini.kind, "busy");
  // a minute later Gemini is back: the busy one gets its try, and the list forgets it
  const f = byHost({ generativelanguage: "back", groq: 503 });
  assert.equal(await chat({ ...opts, fetchImpl: f }), "back");
  assert.equal(skippedNow().gemini, undefined);
}));

test("a key test in Settings asks the service itself and clears the skip", withData(async () => {
  await assert.rejects(chat({ provider: "gemini", apiKey: "k1", model: "m", messages: [], sleep: noWait, fetchImpl: byHost({ generativelanguage: 402, groq: 402 }), fallbacks: [{ provider: "groq", apiKey: "k3" }] }));
  assert.ok(skippedNow().groq);
  const r = await testKey({ provider: "groq", apiKey: "k3", fetchImpl: byHost({ groq: "OK" }) });
  assert.equal(r.ok, true);
  assert.match(r.message, /Groq key works\. Model: /);
  assert.equal(skippedNow().groq, undefined);
}));

test("without the app's data folder nothing is remembered (tests, the audit)", async () => {
  useSkipEnv({});
  await assert.rejects(chat({ provider: "gemini", apiKey: "k1", model: "m", messages: [], sleep: noWait, fetchImpl: byHost({ generativelanguage: 402 }), fallbacks: [] }));
  assert.deepEqual(skippedNow(), {});
  useSkipEnv(process.env);
});

test("a provider without a default model gets its fast model by itself", () => {
  const list = [{ id: "gpt-9", created: 9 }, { id: "gpt-9-mini", created: 8 }, { id: "gpt-9-nano", created: 9 }, { id: "gpt-image-2", created: 10 }, { id: "gpt-8-mini", created: 2 }];
  assert.equal(bestDefault(list), "gpt-9-mini");
  assert.equal(bestDefault([{ id: "grok-5", created: 3 }, { id: "grok-4", created: 1 }]), "grok-5");
});
