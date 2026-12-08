import { VOICE_LANGUAGES } from "./voiceLanguages";
// catalog.ts: static choices the UI offers. Provider labels and default models
// mirror runner/providers/llm.mjs (SPEC 5 order); the runner stays the source of
// truth for the actual calls.

import type { Config } from "./api";
import { FIRST_IDENTITY_NAME } from "./identity";

export type Provider = { id: string; label: string; model: string; keyUrl: string; note?: string };

export const LLM_PROVIDERS: Provider[] = [
  { id: "gemini", label: "Gemini", model: "gemini-3.5-flash", keyUrl: "https://aistudio.google.com/apikey", note: "Free tier available. Recommended to start." },
  { id: "openrouter", label: "OpenRouter", model: "free", keyUrl: "https://openrouter.ai/keys", note: "One key, many models. Free models need no credit: 50 answers a day, 20 a minute, 1,000 a day after a one time 10 USD purchase. A free model that is gone is skipped by itself." },
  { id: "claude", label: "Claude", model: "claude-sonnet-5-5", keyUrl: "https://console.anthropic.com/settings/keys" },
  { id: "openai", label: "ChatGPT (OpenAI API)", model: "", keyUrl: "https://platform.openai.com/api-keys", note: "Type the model name you want to use." },
  { id: "deepseek", label: "DeepSeek", model: "deepseek-chat", keyUrl: "https://platform.deepseek.com/api_keys", note: "Paid, but cheap: one video's texts cost about 2 to 3 cents. The first AI for every text job once its key is saved. It cannot read pictures: the picture check uses another key." },
  { id: "grok", label: "Grok (xAI)", model: "", keyUrl: "https://console.x.ai", note: "Type the model name you want to use." },
  { id: "groq", label: "Groq", model: "openai/gpt-oss-120b", keyUrl: "https://console.groq.com/keys", note: "Free, no card: about 1,000 answers a day per model, 30 a minute. Fast. Good for scenes and small texts." },
  { id: "mistral", label: "Mistral", model: "mistral-small-latest", keyUrl: "https://console.mistral.ai/api-keys", note: "Free Experiment plan: needs a phone number, low limits, and Mistral may use what you send to train its models." },
];

/** The order the AI chain tries the other keys in when Settings saved none (DECISIONS 210):
 *  a cheap paid key first, then the free ones, then the other paid ones. Mirrors keys.rs AI_NAMES. */
export const SUGGESTED_AI_ORDER = ["deepseek", "gemini", "groq", "mistral", "openrouter", "claude", "openai", "grok"];
export function aiOrder(saved: string[] | undefined): string[] {
  const out: string[] = [];
  for (const id of saved ?? []) if (SUGGESTED_AI_ORDER.includes(id) && !out.includes(id)) out.push(id);
  for (const id of SUGGESTED_AI_ORDER) if (!out.includes(id)) out.push(id);
  return out;
}

// The models offered per provider (DECISIONS 89), the strongest first, and
// the efforts each takes. A provider without a list, or "Other model", takes
// any model name. Claude's list mirrors runner/providers/claude.mjs.
export type ModelChoice = { id: string; label: string; efforts: string[]; price?: string; sees?: boolean };

// A plain price line (DECISIONS 211): USD per million tokens in and out, and what one video's
// texts cost (about 60,000 tokens read and 20,000 written: script, scene plan, research, titles).
function priced(inUsd: number, outUsd: number, sees: boolean): { price: string; sees: boolean } {
  const cents = (inUsd * 0.06 + outUsd * 0.02) * 100;
  const video = cents < 1 ? "less than a cent" : `about ${Math.round(cents)} cent${Math.round(cents) === 1 ? "" : "s"}`;
  return { price: `${inUsd} USD per million tokens read, ${outUsd} written: one video's texts cost ${video}.${sees ? " Reads pictures too." : " Text only."}`, sees };
}
const ALL_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const LMH = ["low", "medium", "high"];
export const MODEL_CHOICES: Record<string, ModelChoice[]> = {
  claude: [
    { id: "claude-fable-5-1", label: "Claude Fable 5.1", efforts: ALL_EFFORTS },
    { id: "claude-opus-5-5", label: "Claude Opus 5.5", efforts: ALL_EFFORTS },
    { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", efforts: ALL_EFFORTS },
    { id: "claude-haiku-4-5", label: "Claude Haiku 4.5", efforts: [] },
  ],
  gemini: [
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", efforts: LMH },
    { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash", efforts: LMH },
    { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite", efforts: LMH },
  ],
  openrouter: [
    { id: "free", label: "Best free model (DeepSeek, Qwen or Gemma, whichever is free today)", efforts: [] },
    { id: "openrouter/auto", label: "OpenRouter Auto (paid, needs credit)", efforts: LMH },
    // The strong Chinese models, one OpenRouter key (Zoltan, 2026-12-08, DECISIONS 211). Prices from
    // OpenRouter's own model list, read 2026-12-08; they need credit on the OpenRouter account.
    { id: "qwen/qwen4-max", label: "Qwen4 Max (Alibaba), strong", efforts: LMH, ...priced(1.43, 4.28, true) },
    { id: "qwen/qwen3.8-flash", label: "Qwen3.8 Flash (Alibaba), cheap", efforts: LMH, ...priced(0.15, 0.47, true) },
    { id: "moonshotai/kimi-k3.1-pro", label: "Kimi K3.1 Pro (Moonshot), strong", efforts: LMH, ...priced(0.25, 8.1, true) },
    { id: "z-ai/glm-5.4", label: "GLM 5.4 (Zhipu), strong", efforts: LMH, ...priced(1.4, 4.4, true) },
    { id: "z-ai/glm-5.3-flash", label: "GLM 5.3 Flash (Zhipu), very cheap", efforts: LMH, ...priced(0.04, 0.08, true) },
    { id: "minimax/minimax-m4", label: "MiniMax M4, strong", efforts: LMH, ...priced(0.8, 3.1, true) },
    { id: "minimax/minimax-m3.1-flash", label: "MiniMax M3.1 Flash, cheap", efforts: LMH, ...priced(0.15, 0.6, true) },
    { id: "qwen/qwen3-vl-30b-a3b-instruct", label: "Qwen3 VL 30B (Alibaba), for the picture check", efforts: [], ...priced(0.15, 0.6, true) },
    { id: "z-ai/glm-4.6v", label: "GLM 4.6V (Zhipu), for the picture check", efforts: [], ...priced(0.3, 0.9, true) },
  ],
  deepseek: [{ id: "deepseek-chat", label: "DeepSeek Chat", efforts: [], ...priced(0.28, 0.42, false) }],
};
// providers whose typed-in model names may take an effort
const OPEN_EFFORTS: Record<string, string[]> = { openai: LMH, openrouter: LMH, gemini: LMH, claude: ALL_EFFORTS };
export const EFFORT_LABELS: Record<string, string> = { low: "Low", medium: "Medium", high: "High", xhigh: "Extra high", max: "Max" };

export const modelChoices = (provider: string): ModelChoice[] => MODEL_CHOICES[provider] ?? [];
export function effortChoices(provider: string, model: string): string[] {
  const known = modelChoices(provider).find((m) => m.id === model);
  return known ? known.efforts : (OPEN_EFFORTS[provider] ?? []);
}

export const SERVICE_KEY_URLS: Record<string, string> = {
  elevenlabs: "https://elevenlabs.io/app/settings/api-keys",
  googlecloud: "https://console.cloud.google.com/apis/credentials",
  heygen: "https://app.heygen.com/settings?nav=API",
  kie: "https://kie.ai/api-key",
  vidiq: "https://app.vidiq.com/account/settings/mcp",
  pixabay: "https://pixabay.com/api/docs/",
  unsplash: "https://unsplash.com/oauth/applications",
};

// Every content language the app offers, with the voice services that speak it (voiceLanguages.ts,
// written from the runner's table, DECISIONS 195). `voice`: the older Gemini default per language.
const OLD_VOICE: Record<string, string> = { en: "en-US-AndrewNeural", hu: "hu-HU-TamasNeural", de: "de-DE-ConradNeural", es: "es-ES-AlvaroNeural", fr: "fr-FR-HenriNeural", it: "it-IT-DiegoNeural", pt: "pt-BR-AntonioNeural", nl: "nl-NL-MaartenNeural", pl: "pl-PL-MarekNeural", ro: "ro-RO-EmilNeural", km: "km-KH-PisethNeural" };
export const LANGUAGES: { code: string; label: string; voice: string; voices: string[] }[] = VOICE_LANGUAGES.map((l) => ({ ...l, voice: OLD_VOICE[l.code] ?? OLD_VOICE.en }));
/** "Khmer: Gemini (free), HeyGen (avatar video)", for a language list. */
export const languageOption = (l: { label: string; voices: string[] }) => `${l.label}: ${l.voices.length ? l.voices.join(", ") : "no voice yet"}`;

export const DEFAULT_PRESET = "blue-professional";

// The looks to start from (library/presets.map.json, the HyperFrames presets).
// Setup offers them; Settings, Brand opens the wizard for the rest.
export const PRESETS: { id: string; label: string }[] = [
  { id: "blue-professional", label: "Blue Professional" },
  { id: "biennale-yellow", label: "Biennale Yellow" },
  { id: "blockframe", label: "Blockframe" },
  { id: "broadside", label: "Broadside" },
  { id: "capsule", label: "Capsule" },
  { id: "cartesian", label: "Cartesian" },
  { id: "cobalt-grid", label: "Cobalt Grid" },
  { id: "code-editorial", label: "Code Editorial" },
  { id: "coral", label: "Coral" },
  { id: "creative-mode", label: "Creative Mode" },
  { id: "editorial-forest", label: "Editorial Forest" },
];

// The free Narrator Voice: Gemini TTS with the user's Gemini key (phase 2).
// "edge-tts" (phase 1 test configs) is treated as Gemini.
export const GEMINI_DEFAULT_VOICE = "Kore";
export const GEMINI_VOICES = ["Kore", "Charon", "Puck", "Zephyr", "Fenrir", "Leda", "Orus", "Aoede", "Callirrhoe", "Autonoe", "Enceladus", "Iapetus", "Umbriel", "Algieba", "Despina", "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar", "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi", "Vindemiatrix", "Sadachbia", "Sadaltager", "Sulafat"];
export const narratorProvider = (p: string | undefined) => (p === "edge-tts" || !p ? "gemini" : p);
/** The voices a video can use, on the Voice tab (DECISIONS 194): Google Cloud first, the default. */
export const VOICE_SERVICES: { id: string; label: string; note: string }[] = [
  { id: "gemini", label: "Gemini (free)", note: "Free with your Gemini key, no card. Speaks Khmer and every language of the app." },
  { id: "googlecloud", label: "Google Cloud", note: "Free up to 4 million characters a month (Standard voices), then billed to your Google Cloud project, which needs a card. No Khmer." },
  { id: "elevenlabs", label: "ElevenLabs", note: "Your own cloned voice. Paid by your ElevenLabs plan. No Khmer." },
  { id: "kokoro", label: "Free voice on this computer", note: "Kokoro, English only, no key." },
];
// The voice that runs on this computer has no key (runner/providers/tts/kokoro.mjs).
export const voiceNeedsKey = (p: string | undefined) => narratorProvider(p) !== "kokoro";

export function defaultVoice(lang: string | undefined): string {
  return LANGUAGES.find((l) => l.code === lang)?.voice ?? LANGUAGES[0].voice;
}

/** The effective settings of a fresh setup (App defaults + a new Identity). */
export function defaultConfig(): Config {
  return {
    name: FIRST_IDENTITY_NAME,
    onboarded: false,
    ui: { language: "en" },
    llm: { provider: "gemini", model: "gemini-3.5-flash" },
    brand: { preset: DEFAULT_PRESET, logo: null },
    channel: { audience: "", brandVoice: "", profile: "", youtubeUrl: null, landingUrl: null, ctaText: null, contentLanguage: "en" },
    narrator: { provider: "gemini", voice: GEMINI_DEFAULT_VOICE },
    avatar: { enabled: false },
    research: { vidiq: false },
    defaults: { scriptTemplate: "ownership", autopilot: false, targetLengthMin: 8 },
  };
}

// Empty strings become null where the schema wants a nullable URL.
export function cleanConfig(c: Config): Config {
  const n = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);
  return {
    ...c,
    channel: { ...c.channel, youtubeUrl: n(c.channel.youtubeUrl), landingUrl: n(c.channel.landingUrl), ctaText: n(c.channel.ctaText) },
    narrator: { ...c.narrator, voice: n(c.narrator.voice) },
  };
}
