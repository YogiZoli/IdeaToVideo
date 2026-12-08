// The picture check's AI (DECISIONS 211): DeepSeek reads text only, so the first saved key that
// can see pictures does it, OpenRouter's cheap Qwen VL first.
import test from "node:test";
import assert from "node:assert/strict";
import { visionChain, visionLabel } from "./providers/vision.mjs";
import { SUGGESTED_ORDER } from "./providers/llm.mjs";

test("DeepSeek leads the text jobs and Gemini comes right after it", () => {
  assert.deepEqual(SUGGESTED_ORDER.slice(0, 2), ["deepseek", "gemini"]);
});

test("the picture check skips DeepSeek and takes OpenRouter's Qwen VL first", () => {
  const chain = visionChain({ provider: "deepseek", model: "deepseek-chat", apiKey: "d" }, [{ provider: "gemini", apiKey: "g" }, { provider: "openrouter", apiKey: "o" }, { provider: "groq", apiKey: "q" }]);
  assert.deepEqual(chain.map((k) => k.provider), ["openrouter", "gemini"]);
  assert.equal(chain[0].model, "qwen/qwen3-vl-30b-a3b-instruct");
  assert.equal(visionLabel(chain[0]), "Qwen3 VL through OpenRouter");
  assert.equal(visionLabel(chain[1]), "Gemini (gemini-3.5-flash)");
});

test("without OpenRouter, Gemini looks; with no key that sees, the chain is empty", () => {
  assert.deepEqual(visionChain({ provider: "deepseek", apiKey: "d" }, [{ provider: "gemini", apiKey: "g" }]).map((k) => k.provider), ["gemini"]);
  assert.deepEqual(visionChain({ provider: "deepseek", apiKey: "d" }, [{ provider: "groq", apiKey: "q" }]), []);
});

test("a Claude step keeps its own model for the pictures", () => {
  const chain = visionChain({ provider: "claude", model: "claude-sonnet-5-5", apiKey: "c" }, []);
  assert.deepEqual(chain, [{ provider: "claude", model: "claude-sonnet-5-5", apiKey: "c" }]);
});
