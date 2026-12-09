// thumbnail/models.mjs: the picture makers of the Thumbnail step (DECISIONS
// 131, 214). Each paid model names the service whose key pays for it
// (`service`: the key the core hands the runner) and its id there (`remote`).
//
// Prices read 2026-12-08 (DECISIONS 214), per picture at about 1K, 16:9:
//   OpenRouter's own model pages (openrouter.ai/<id>, the Images API):
//     Seedream 5.5 0.02 USD, each reference photo 0.008 USD
//     Seedream 5.0 Flash 0.018 USD, reference photos free
//     Qwen Image 3 0.03 USD, each reference photo 0.003 USD
//   Kie AI's pricing page (1 credit about 0.005 USD): Seedream 5.5 at 1K 3.6
//     credits (0.018 USD); each input photo is billed too, counted here at the
//     same price, an upper bound.
//   Google's price page (2026-10-29, standard tier): the two Gemini models,
//     their input priced per million tokens.
// Prices change: the app says "about", and OpenRouter's own answer (usage.cost)
// is what the license ledger keeps when it gives one.

export const MODELS = {
  "seedream-5.5": {
    label: "Seedream 5.5 through OpenRouter",
    service: "openrouter",
    remote: "bytedance-seed/seedream-5-5",
    usdPerImage: 0.02,
    usdPerRef: 0.008,
    maxRefs: 3,
    price: "about 2 cents a picture, about 1 cent more for each photo of you",
  },
  "seedream-5.0-flash": {
    label: "Seedream 5.0 Flash through OpenRouter (a little cheaper, a little less detail)",
    service: "openrouter",
    remote: "bytedance-seed/seedream-5-0-flash",
    usdPerImage: 0.018,
    usdPerRef: 0,
    maxRefs: 3,
    price: "about 2 cents a picture, photos of you free",
  },
  "qwen-image-3": {
    label: "Qwen Image 3 through OpenRouter (sharp detail)",
    service: "openrouter",
    remote: "qwen/qwen-image-3",
    usdPerImage: 0.03,
    usdPerRef: 0.003,
    maxRefs: 3,
    price: "about 3 cents a picture",
  },
  "kie-seedream-5.5": {
    label: "Seedream 5.5 through Kie AI",
    service: "kie",
    remote: "seedream/5-5-text-to-image",
    remoteEdit: "seedream/5-5-image-to-image",
    usdPerImage: 0.018,
    usdPerRef: 0.018,
    maxRefs: 3,
    price: "about 2 cents a picture, about 2 cents more for each photo of you",
  },
  "gemini-nano-banana-2.1": {
    label: "Nano Banana 2.1 through Gemini (needs billing on the Gemini key)",
    service: "gemini",
    usdPerImage: 0.0336,
    inPerMillion: 1.5,
    maxRefs: 3,
    price: "about 3 cents a picture",
  },
  "gemini-3-pro-image": {
    label: "Nano Banana Pro through Gemini (needs billing on the Gemini key)",
    service: "gemini",
    usdPerImage: 0.134,
    inPerMillion: 2,
    maxRefs: 3,
    price: "about 13 cents a picture",
  },
  // no AI picture: a thumbnail drawn by code in the Brand's colours and fonts (DECISIONS 214)
  brand: { label: "Made by code in your Brand's colours (free)", usdPerImage: 0, free: true, price: "free" },
  test: { label: "Test pictures (free, placeholder)", usdPerImage: 0, test: true, price: "free" },
};

/** The default: the best value for a thumbnail, with a face that keeps its likeness (DECISIONS 214). */
export const DEFAULT_MODEL = "seedream-5.5";

// Input tokens of one Gemini picture call: the text, and each reference photo
// at the model's largest image size (an estimate that errs high).
const PROMPT_TOKENS = 400;
const PHOTO_TOKENS = 1300;

export function modelOf(id) {
  const key = id ?? DEFAULT_MODEL;
  const m = MODELS[key];
  if (!m) throw new Error(`Unknown picture model: ${key}.`);
  return { id: key, ...m };
}

/** The key that pays for a model: "openrouter", "kie", "gemini", or null for the free makers. */
export const serviceOf = (id) => MODELS[id ?? DEFAULT_MODEL]?.service ?? null;

/** The price of one picture with `refs` reference photos, in USD. */
export function pictureUsd(m, refs = 0) {
  if (m.free || m.test) return 0;
  const n = Math.min(refs, m.maxRefs ?? refs);
  const tokens = m.inPerMillion ? ((PROMPT_TOKENS + n * PHOTO_TOKENS) * m.inPerMillion) / 1e6 : 0;
  return Math.round((m.usdPerImage + n * (m.usdPerRef ?? 0) + tokens) * 10000) / 10000;
}

export const modelChoices = () =>
  Object.entries(MODELS).map(([id, m]) => ({ id, label: m.label, usdPerImage: m.usdPerImage, price: m.price, service: m.service ?? null, test: !!m.test, free: !!m.free, default: id === DEFAULT_MODEL }));
