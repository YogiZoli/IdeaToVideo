// vision.mjs: which saved key looks at the pictures (Zoltan, 2026-12-08, DECISIONS 211).
// DeepSeek, the first AI for every text job, cannot read pictures, so the picture check takes
// the first saved key whose model can: OpenRouter's cheap Qwen VL first (about 0.15 USD per
// million tokens read, so a whole check costs less than a cent), then the chain's order.
import { PROVIDERS, SUGGESTED_ORDER } from "./llm.mjs";

// The model each service uses to look at pictures; null: the service's own default sees them.
export const VISION_MODELS = {
  openrouter: "qwen/qwen3-vl-30b-a3b-instruct",
  gemini: "gemini-3.5-flash",
  mistral: "mistral-small-latest",
  claude: null,
  openai: null,
};
// a vision model OpenRouter may drop one day: the next one is asked
export const VISION_FALLBACK = { openrouter: ["z-ai/glm-4.6v", "qwen/qwen3.8-flash"] };
export const VISION_ORDER = ["openrouter", ...SUGGESTED_ORDER.filter((p) => p !== "openrouter")];

const LABELS = { "qwen/qwen3-vl-30b-a3b-instruct": "Qwen3 VL", "z-ai/glm-4.6v": "GLM 4.6V", "qwen/qwen3.8-flash": "Qwen3.8 Flash" };

/** "Qwen3 VL through OpenRouter", "Gemini (gemini-3.5-flash)". */
export function visionLabel(ai) {
  const service = PROVIDERS[ai.provider]?.label ?? ai.provider;
  if (ai.provider === "openrouter") return `${LABELS[ai.model] ?? ai.model} through OpenRouter`;
  return ai.model ? `${service} (${ai.model})` : service;
}

/**
 * The keys that can look at pictures, best first: [{ provider, model, apiKey }]. `primary` is the
 * step's own AI with its key; `others` the other saved keys. Empty: no saved key sees pictures.
 */
export function visionChain(primary, others = []) {
  const all = [primary, ...others].filter((k) => k?.apiKey && PROVIDERS[k.provider]);
  const out = [];
  for (const p of VISION_ORDER) {
    if (!(p in VISION_MODELS)) continue;
    const k = all.find((x) => x.provider === p);
    if (!k) continue;
    // a model the user picked for this service that is not a text-only one stays (Claude, OpenAI)
    const own = k === primary && VISION_MODELS[p] === null ? k.model ?? null : null;
    out.push({ provider: p, model: own ?? VISION_MODELS[p], apiKey: k.apiKey });
  }
  return out;
}
