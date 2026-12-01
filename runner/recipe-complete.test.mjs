// recipe-complete.test.mjs: DECISIONS 199. The recipe holds every setting a video needs (its four
// languages too) and checks them when it is saved; Free only holds everywhere; OpenRouter's free
// model is the text AI that does not run out; Azure is gone.

import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeRecipe, defaultRecipe, cleanLanguages } from "./channels/recipe.mjs";
import { videoLanguages, lettersProblem, canSpeak, speakersOf } from "./language/index.mjs";
import { rankFreeModels, resetFreeModels, chat, PROVIDERS } from "./providers/llm.mjs";
import { ruleParams } from "./gates/scenes/templates.mjs";
import { VOICE_PROVIDERS } from "./gates/voice/index.mjs";

const gemini = { provider: "gemini", voice: "Kore" };

test("the recipe keeps its four languages, and every video of it starts with them", () => {
  const r = normalizeRecipe({ ...defaultRecipe(), voice: gemini, languages: { voice: "km", captions: "km", screen: "km", source: "en" } }, { language: "en" });
  assert.deepEqual(r.languages, { source: "en", voice: "km", captions: "km", screen: "km" });
  // a video made from it, with no choice of its own
  assert.deepEqual(videoLanguages({ language: "en", recipe: r }), { source: "en", voice: "km", captions: "km", screen: "km" });
  // the video's own choice still wins
  assert.equal(videoLanguages({ language: "en", recipe: r, languages: { captions: "en" } }).captions, "en");
  // an unknown code falls back to the channel's language
  assert.deepEqual(cleanLanguages({ voice: "xx" }, "hu"), { source: "hu", voice: "hu", captions: "hu", screen: "hu" });
});

test("a voice that cannot speak the recipe's language is said when the recipe is saved", () => {
  const km = { voice: "km", captions: "km", screen: "km", source: "km" };
  assert.throws(() => normalizeRecipe({ ...defaultRecipe(), voice: { provider: "elevenlabs", voice: "v1" }, languages: km }, { language: "en" }), /ElevenLabs cannot speak Khmer.*Gemini \(free\)/);
  assert.throws(() => normalizeRecipe({ ...defaultRecipe(), voice: { provider: "kokoro", voice: "am_michael" }, languages: km }, { language: "en" }), /English only/);
  assert.equal(normalizeRecipe({ ...defaultRecipe(), voice: gemini, languages: km }, { language: "en" }).voice.provider, "gemini");
});

test("a Khmer voice never reads a script without Khmer letters", () => {
  assert.match(lettersProblem("Hello again, Cambodia!", "km"), /no Khmer letters.*The script is written in/);
  assert.equal(lettersProblem("សួស្តី AI។", "km"), null);
  assert.equal(lettersProblem("Hello", "hu"), null, "a Latin language cannot be told apart, so it is not judged");
  assert.match(lettersProblem("Hello", "ru"), /Russian/);
});

test("Azure is gone: no voice, no language list entry", () => {
  assert.equal(VOICE_PROVIDERS.azure, undefined);
  assert.equal(canSpeak("azure", null, "km"), false);
  assert.deepEqual(speakersOf("km").map((s) => s.provider), ["gemini", "heygen"]);
});

test("OpenRouter's free models: DeepSeek and Qwen first, then Gemma, never a tiny or non-text one", () => {
  const list = [
    { id: "liquid/lfm-3-1.7b:free", context_length: 262144 },
    { id: "google/gemma-4-26b-a4b-it:free", context_length: 262144 },
    { id: "google/gemma-4-31b-it:free", context_length: 262144 },
    { id: "openai/gpt-x", context_length: 1 },
    { id: "nvidia/nemotron-3-ultra-550b-a55b:free", context_length: 1000000 },
    { id: "qwen/qwen-4-72b:free", context_length: 131072 },
    { id: "deepseek/deepseek-v4:free", context_length: 131072 },
    { id: "meta/llama-guard-4:free", context_length: 8000 },
  ];
  assert.deepEqual(rankFreeModels(list), ["deepseek/deepseek-v4:free", "qwen/qwen-4-72b:free", "google/gemma-4-31b-it:free", "nvidia/nemotron-3-ultra-550b-a55b:free", "google/gemma-4-26b-a4b-it:free"]);
  assert.equal(PROVIDERS.openrouter.model, "free", "a new OpenRouter key starts on the free model");
});

test("the free OpenRouter model is asked for by its real name, and a busy one hands over to the next free one", async () => {
  resetFreeModels();
  const asked = [];
  const fetchImpl = async (url, init) => {
    if (String(url).endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "google/gemma-4-31b-it:free" }, { id: "qwen/qwen-4-72b:free" }, { id: "x/paid" }] }), { status: 200 });
    const model = JSON.parse(init.body).model;
    asked.push(model);
    if (model.startsWith("qwen")) return new Response(JSON.stringify({ error: { message: "busy" } }), { status: 429 });
    return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), { status: 200 });
  };
  const text = await chat({ provider: "openrouter", apiKey: "k", model: "free", messages: [{ role: "user", content: "hi" }], fetchImpl, fallbacks: [], sleep: async () => {} });
  assert.equal(text, "ok");
  assert.equal(asked[0], "qwen/qwen-4-72b:free", "the best free one first");
  assert.ok(asked.includes("google/gemma-4-31b-it:free"), "then the next free one");
  assert.ok(!asked.includes("x/paid"), "never a paid model");
  resetFreeModels();
});

test("a Khmer sentence without spaces is never shown twice by the rule-made plan", () => {
  const statement = { id: "statement", params: { line1: { maxWords: 5 }, line2: { maxWords: 4 } } };
  const highlight = { id: "highlight", params: { line: { maxWords: 6 }, mark: { maxWords: 2 } } };
  const one = [{ text: "ទាំងនេះគឺជាជំនាញដែលអ្នកអាចប្រើបានរៀងរាល់ថ្ងៃ។" }];
  assert.equal(ruleParams(statement, one), null);
  assert.equal(ruleParams(highlight, one), null);
  const two = [{ text: "រៀងរាល់ថ្ងៃ ខ្ញុំបង្កើតវីដេអូជាមួយ AI។" }];
  const p = ruleParams(statement, two);
  assert.ok(p && p.line1 && p.line2 && p.line1 !== p.line2);
});
