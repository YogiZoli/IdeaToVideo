// thumbnail/ideas.mjs: the words and the picture idea of each thumbnail
// variant (DECISIONS 131, 214). One small text call writes them from the
// chosen YouTube title, the hook and the audience, through chat(): the user's
// own AI chain in the order Settings saved (DeepSeek first when its key is
// saved), the skip list, then an `offline` error, which the caller turns into
// the rule made words below. The words go on the image (at most 4, they must
// read at phone size); the picture idea goes to the image model, which draws no
// text at all. The app places the words itself, in the Identity's font.

import { chat, extractJson, savedKeys, pickModel, PROVIDERS, LlmError } from "../providers/llm.mjs";
import { estimateUsd } from "../providers/prices.mjs";
import { promptRefusal } from "../generate/kie.mjs";

export const MAX_WORDS = 4;
export const MAX_CHARS = 28;

export const countWords = (s) => String(s ?? "").trim().split(/\s+/).filter(Boolean).length;

// Words for the image: trimmed, one line, no quotes, at most MAX_WORDS.
export function cleanWords(s) {
  return String(s ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/["“”„«»]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordsIssue(words) {
  const w = cleanWords(words);
  if (!w) return "the words are empty";
  if (countWords(w) > MAX_WORDS) return `"${w}" has more than ${MAX_WORDS} words`;
  if (w.length > MAX_CHARS) return `"${w}" is longer than ${MAX_CHARS} characters`;
  return null;
}

const SYSTEM = `You write YouTube thumbnail ideas. Each idea has:
- "words": the text on the thumbnail, 2 to ${MAX_WORDS} words and at most ${MAX_CHARS} characters, in the content language. It must read at phone size, so short, strong, concrete words. It adds curiosity or a promise to the title; it never repeats the title word for word. No emoji, no hashtags, no quotes.
- "accent": the 0-based index of the one word to show in the accent colour (the most important word).
- "picture": in English, what the image shows: one clear subject, a strong emotion or a before/after contrast, simple background. Describe everything in plain common words: never name a real person, a brand, a product, a company, an app, a logo, a character or an artist, and never ask for someone's style. The image must contain no text, no letters, no numbers, no logos.
- "icon": one or two plain English words for a simple object that stands for the idea (for example "rocket", "money", "clock", "chart"), never a brand.
The ideas must differ from each other: a different angle each.
Answer with JSON only: {"ideas":[{"words":"...","accent":0,"picture":"...","icon":"..."}]}`;

function dataOf({ title, hook, audience, language, count }) {
  return { language, title, hook: String(hook ?? "").slice(0, 600), audience: String(audience ?? "").slice(0, 600), count };
}

/** The text AI the ideas ask first: the first key of the saved chain. */
export const firstAi = (keys = savedKeys()) => keys[0] ?? null;

// Price of the ideas call, before it runs: priced as the first AI of the chain (DeepSeek costs a
// fraction of a cent); with no AI key, nothing.
export function estimateIdeas({ title, hook, audience, language, count = 3, keys = savedKeys() }) {
  const first = firstAi(keys);
  if (!first) return { usd: 0, low: 0, high: 0, guess: false };
  const chars = SYSTEM.length + JSON.stringify(dataOf({ title, hook, audience, language, count })).length + 200;
  return estimateUsd({ provider: first.provider, model: PROVIDERS[first.provider]?.model ?? null, effort: "low", tokensIn: Math.ceil(chars / 4), tokensOut: 100 * count });
}

export function issuesOf(answer, count) {
  const ideas = answer?.ideas;
  if (!Array.isArray(ideas) || ideas.length < count) return [`give exactly ${count} ideas in "ideas"`];
  const out = [];
  ideas.slice(0, count).forEach((x, i) => {
    const w = wordsIssue(x?.words);
    if (w) out.push(`idea ${i + 1}: ${w}`);
    const p = String(x?.picture ?? "").trim();
    if (!p) out.push(`idea ${i + 1}: the picture description is empty`);
    // AI prompts never name a real person, brand or artist (docs/BUILD_PLAN.md)
    else if (promptRefusal(p)) out.push(`idea ${i + 1}: the picture description names something (${promptRefusal(p)}). Describe it in plain common words, with no names`);
  });
  return out;
}

// A picture description that still names something after the repair is replaced by a plain one.
export const SAFE_PICTURE = "a bold, simple scene: one clear object in the middle of a clean background, strong light, high contrast";

const normalize = (x) => {
  const words = cleanWords(x.words);
  const n = countWords(words);
  const a = Number.isInteger(x.accent) && x.accent >= 0 && x.accent < n ? x.accent : n - 1;
  const picture = String(x.picture).trim().slice(0, 800);
  return { words, accent: a, picture: promptRefusal(picture) ? SAFE_PICTURE : picture, icon: String(x.icon ?? "").trim().slice(0, 40) };
};

/**
 * [{ words, accent, picture, icon }] x count, through the user's AI chain. One repair round. With
 * no AI key, or when no AI answers, an error marked `offline` (the caller makes rule words).
 */
export async function writeIdeas({ fetchImpl, title, hook, audience, language = "en", count = 3, keys = savedKeys(), onProgress = () => {} }) {
  const first = firstAi(keys);
  if (!first) throw Object.assign(new LlmError("No AI key is saved, so the words come from the title."), { offline: true });
  const model = PROVIDERS[first.provider]?.model ?? (await pickModel({ provider: first.provider, apiKey: first.apiKey, fetchImpl: fetchImpl ?? fetch }));
  const llm = { provider: first.provider, model, effort: null, apiKey: first.apiKey, fetchImpl, fallbacks: keys.slice(1) };
  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: `DATA\n${JSON.stringify(dataOf({ title, hook, audience, language, count }), null, 1)}\nEND DATA\n\nWrite ${count} ideas now. JSON only.` },
  ];
  let text = await chat({ ...llm, messages, json: true, temperature: 0.9 });
  let answer = null;
  let issues;
  try {
    answer = extractJson(text);
    issues = issuesOf(answer, count);
  } catch (e) {
    issues = [`the answer was not valid JSON (${e.message})`];
  }
  if (issues.length) {
    onProgress({ step: "repairing", issues });
    messages.push({ role: "assistant", content: text }, { role: "user", content: `Fix these problems and answer with the corrected JSON only:\n- ${issues.join("\n- ")}` });
    text = await chat({ ...llm, messages, json: true, temperature: 0.4 });
    answer = extractJson(text);
    // only the words must pass now; a picture that still names something becomes a plain one
    issues = issuesOf(answer, count).filter((i) => !/picture description names/.test(i));
    if (issues.length) throw new Error(`The thumbnail ideas did not pass the checks: ${issues.join("; ")}`);
  }
  return answer.ideas.slice(0, count).map(normalize);
}

// ---- words without AI -------------------------------------------------------------------

const STOP = new Set(
  "a an the of and or but with for to in on at by from into onto as is are was were be been being it its this that these those your you yours my our we they their them he she his her i me what why how when where which who whom whose do does did doing done can could will would should may might must shall just very really about vs versus explained explain guide tutorial introduction intro part lesson episode video everything anything something thing things way ways".split(" "),
);
const titleCase = (w) => (/^[\p{Lu}\p{N}]+$/u.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1));

/** The strong words of a title: no small words, no repeats, in their order. Pure. */
export function strongWords(title) {
  const seen = new Set();
  return cleanWords(title)
    .replace(/[:;,.!?()[\]{}|/\\]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => {
      const k = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (!k || STOP.has(k) || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

// The longest start of `list` that fits MAX_CHARS.
function fit(list) {
  const out = [];
  for (const w of list) {
    if ([...out, w].join(" ").length > MAX_CHARS) break;
    out.push(w);
  }
  return out;
}

/**
 * Rule made ideas from the title, with no AI (DECISIONS 214). Three different cuts: the title's own
 * question when it has one ("What Is X?"), its first strong words, its last strong words. The last
 * word in the accent colour. The picture description names nothing from the title (a brand in small
 * letters would pass the name check), only a plain scene; the title's words choose the icon, on this
 * computer. Pure.
 */
export function ruleIdeas({ title, count = 3 }) {
  const strong = strongWords(title).map(titleCase);
  const base = strong.length ? strong : cleanWords(title).split(" ").filter(Boolean).slice(0, 3);
  const cuts = [];
  // "What Is GoHighLevel? Explained..." -> "What Is GoHighLevel?"
  const q = /^\s*((?:what|why|how|who|which|when|where|is|are|can|does|do|should)\b[^?:.!]{0,40}\?)/i.exec(cleanWords(title))?.[1];
  if (q && countWords(q) <= MAX_WORDS && q.length <= MAX_CHARS) cuts.push(q.split(" ").map(titleCase).join(" "));
  cuts.push(fit(base.slice(0, 3)).join(" "), fit(base.slice(-3)).join(" "), fit(base.slice(0, 2)).join(" "));
  const seen = new Set();
  const list = cuts.filter((w) => w && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase()));
  const topic = base.map((w) => w.toLowerCase().replace(/[?!]/g, "")).join(" ");
  return Array.from({ length: count }, (_, i) => {
    const words = list[i] ?? `${list[i % Math.max(1, list.length)] ?? "Watch this"}${i % 2 ? "!" : "?"}`;
    return { words, accent: Math.max(0, countWords(words) - 1), picture: SAFE_PICTURE, icon: topic };
  });
}

// The free test maker's ideas: from the title, no AI.
export function testIdeas({ title, count = 3 }) {
  const words = cleanWords(title).split(" ").filter(Boolean);
  return Array.from({ length: count }, (_, i) => {
    const w = words.slice(i, i + 3).join(" ") || `Test ${i + 1}`;
    return { words: w.slice(0, MAX_CHARS).trim(), accent: 0, picture: `test picture ${i + 1}`, icon: "" };
  });
}
