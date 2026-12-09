// llm.mjs: the LLM integration (SPEC 5). Every provider but Claude speaks the
// OpenAI chat completions API; a provider is only a base URL, a key and a
// model name. Claude has its own connector (claude.mjs, DECISIONS 89), because
// its effort setting exists only on its own API.
//
// effort (DECISIONS 89): low, medium, high (Claude also xhigh, max), per
// step. Gemini and OpenAI take it as reasoning_effort, OpenRouter as
// reasoning.effort; DeepSeek and Grok get none. Above "high" counts as high
// where the provider stops there.
//
// The key comes in as an argument (the runner reads it from the env the Rust
// core sets from the OS keychain). It is never logged, never written to disk and
// never part of an error message: every message goes through redact().

import fs from "node:fs";
import path from "node:path";
import { claudeChat } from "./claude.mjs";
import { readLimit } from "./retry.mjs";
import { dataDir } from "../tools.mjs";

export const PROVIDERS = {
  // overloaded (5xx) after the retries: the same request once more on the
  // other Gemini model, before the user sees an error (Zoltan, 2026-10-01)
  gemini: { label: "Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/", model: "gemini-3.5-flash", jsonMode: true, fallbackModels: ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.1-flash-lite"] },
  // "free": the best model OpenRouter offers at no cost today (DECISIONS 199); "free:2" the second
  // best, and so on, so a busy free model hands over to the next free one, never to a paid one
  openrouter: { label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1/", model: "free", jsonMode: true, fallbackModels: ["free:2", "free:3", "free:4", "free:5"] },
  claude: { label: "Claude", baseUrl: "https://api.anthropic.com/v1/", model: "claude-sonnet-5-5", jsonMode: false, native: true },
  openai: { label: "ChatGPT (OpenAI API)", baseUrl: "https://api.openai.com/v1/", model: null, jsonMode: true },
  deepseek: { label: "DeepSeek", baseUrl: "https://api.deepseek.com/", model: "deepseek-chat", jsonMode: true },
  grok: { label: "Grok (xAI)", baseUrl: "https://api.x.ai/v1/", model: null, jsonMode: true },
  // Free tiers, checked 2026-12-08 (DECISIONS 210). Groq: no card, about 1,000 requests a day
  // per model; models are retired often, so the next one takes over. Mistral: the free
  // Experiment plan, a phone number and no card; Mistral may train on what is sent.
  groq: { label: "Groq", baseUrl: "https://api.groq.com/openai/v1/", model: "openai/gpt-oss-120b", jsonMode: true, fallbackModels: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"] },
  mistral: { label: "Mistral", baseUrl: "https://api.mistral.ai/v1/", model: "mistral-small-latest", jsonMode: true, fallbackModels: ["mistral-small-latest", "ministral-8b-latest"] },
};

/** The order the app suggests (DECISIONS 210): a cheap paid key first (DeepSeek lasts long on a
 * few dollars), then the free ones that answer most often, then the other paid ones. */
export const SUGGESTED_ORDER = ["deepseek", "gemini", "groq", "mistral", "openrouter", "claude", "openai", "grok"];

// ---- OpenRouter's free models (DECISIONS 199) ---------------------------------------------
// OpenRouter lists its models publicly; a model whose id ends in ":free" costs nothing (50 requests a
// day with no credit bought, 1,000 after a 10 USD purchase). Which ones are free changes, so the
// list is read when needed (once per run) and the best are taken in this order: DeepSeek, Qwen,
// Gemma 4 31B, Nemotron Ultra, other Gemma, Nemotron Super, Llama, then any other of a useful size.
const FREE_PREFER = [/deepseek/i, /qwen/i, /gemma-4-31b/i, /nemotron.*ultra/i, /gemma/i, /nemotron.*super/i, /llama/i];
// a tiny model (1.7b, nano, mini) or one that is not for text
const FREE_SKIP = /(^|[-/])(\d(\.\d)?b|nano|tiny|mini)\b|guard|embed|tts|audio/i;
let freeList = null;
export function rankFreeModels(models) {
  const free = models.filter((m) => typeof m?.id === "string" && m.id.endsWith(":free") && !FREE_SKIP.test(m.id));
  const score = (id) => {
    const i = FREE_PREFER.findIndex((rx) => rx.test(id));
    return i < 0 ? FREE_PREFER.length : i;
  };
  return free.sort((a, b) => score(a.id) - score(b.id) || (b.context_length ?? 0) - (a.context_length ?? 0)).map((m) => m.id);
}
export function resetFreeModels() {
  freeList = null;
}
async function freeModel(which, fetchImpl) {
  if (!freeList) {
    let res;
    try {
      res = await fetchImpl("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(15000) });
    } catch (e) {
      throw new LlmError(`Could not reach OpenRouter: ${e?.message ?? e}`, { retryable: true });
    }
    if (!res.ok) throw new LlmError(`OpenRouter did not list its models (HTTP ${res.status}).`, { status: res.status, retryable: res.status >= 500 });
    freeList = rankFreeModels((await res.json().catch(() => ({})))?.data ?? []);
  }
  const n = Number(String(which).split(":")[1] ?? 1);
  const id = freeList[n - 1];
  if (!id) throw new LlmError(n === 1 ? "OpenRouter has no free model right now. Choose another AI in Settings." : "OpenRouter has no other free model right now.", { status: 429 });
  return id;
}
const isFreeChoice = (provider, model) => provider === "openrouter" && /^free(:\d+)?$/.test(String(model ?? ""));

export class LlmError extends Error {
  constructor(message, { status, retryable = false, offline = false, quota = false } = {}) {
    super(message);
    this.name = "LlmError";
    this.status = status;
    this.retryable = retryable;
    // a 429 that says the quota is used up (readLimit, DECISIONS 206): the next model may still
    // answer (Gemini counts per model), but no wait and no second try helps this one
    this.quota = quota;
    // this model is gone (a free model OpenRouter still lists, DECISIONS 210): the next one may answer
    this.nextModel = false;
    // no model could be found for the provider
    this.noModel = false;
    // no configured AI answered: the caller goes on by hand or by rule
    this.offline = offline;
  }
}

export function redact(text, apiKey) {
  let s = String(text ?? "");
  if (apiKey && apiKey.length >= 8) s = s.split(apiKey).join("[key]");
  return s.replace(/\b(sk|AIza|xai|or)-?[A-Za-z0-9_\-]{16,}\b/g, "[key]");
}

function endpoint(baseUrl) {
  return new URL("chat/completions", baseUrl.endsWith("/") ? baseUrl : baseUrl + "/").toString();
}

// The provider's own words from an error body, not the raw JSON around them:
// {"error":{"message":...}} (OpenAI style, Anthropic), [{"error":{...}}]
// (Gemini), {"message":...}; the Anthropic SDK puts the status in front
// ("400 {...}"). Anything else as it came.
export function bodyMessage(body) {
  const text = String(body ?? "").replace(/^\d{3}\s+(?=[[{])/, "");
  try {
    const j = JSON.parse(text);
    const e = Array.isArray(j) ? j[0]?.error : j?.error;
    const m = (typeof e === "string" ? e : e?.message) ?? j?.message;
    if (typeof m === "string" && m.trim()) return m.trim();
  } catch {
    // not JSON
  }
  return text;
}

// A used-up quota, in one sentence (DECISIONS 206).
export const quotaText = (label) => `${label} says this key's quota is used up for this model. Wait until it resets, turn on billing for the key, or choose another AI in Settings.`;

// The message the user sees, per HTTP status. No response body text for auth
// errors, the provider sometimes echoes part of the key back.
export function friendlyError(label, status, body) {
  if (status === 401 || status === 403) return `${label} rejected the API key. Check it in Settings.`;
  if (status === 429) return `${label} quota ran out or the rate limit was hit. Wait a little, or switch provider in Settings.`;
  if (status === 404) return `${label} does not know this model. Check the model name in Settings.`;
  if (status === 400 || status === 402) {
    const said = bodyMessage(body);
    // Anthropic: 400 "Your credit balance is too low" (Zoltan's test, 2026-10-06);
    // others answer 402 or say "billing", "insufficient", "quota".
    if (status === 402 || /credit balance|billing|insufficient|payment|top.?up/i.test(said)) return `${label} says the account has no credit left. Add credit on the ${label} website, or choose another AI in Settings.`;
    return `${label} refused the request: ${said.slice(0, 300)}`;
  }
  if (status >= 500) return `${label} is overloaded or having problems right now (HTTP ${status}). The app kept trying for about three minutes, on every model it has for ${label}. Wait a few minutes and press the button again; nothing is lost.`;
  return `${label} answered with HTTP ${status}.`;
}

// ---- the skip list (DECISIONS 210) ------------------------------------------------------------
// On 2026-12-07 every step asked the same dead services again and again: Gemini overloaded on
// every model, a free OpenRouter model that no longer exists (404), DeepSeek with no balance (402),
// OpenAI and Grok with no model picked. Now a service that answered like that is skipped: a
// dead one (no credit, unknown model, no model, rejected key, quota used up) for an hour, an
// overloaded one for ten minutes, also across the steps of a video (a small file in the app's
// data folder), and the user is told once per step. A test in Settings clears it, and so does
// any answer. When every service is on the list, the overloaded ones are still tried.
const DEAD_MS = 60 * 60 * 1000;
const BUSY_MS = 10 * 60 * 1000;
const skipFile = (env = process.env) => path.join(dataDir(env), "ai-skip.json");
let skipEnv = process.env;
export function useSkipEnv(env) {
  skipEnv = env;
}
// only in the app (its data folder is set): tests and development never share one list
// (the audit runs many failure cases in a row and turns it off: ITV_AI_SKIP=off)
const skipOn = () => !!skipEnv.ITV_DATA_DIR && skipEnv.ITV_AI_SKIP !== "off";
function readSkip() {
  if (!skipOn()) return {};
  try {
    const all = JSON.parse(fs.readFileSync(skipFile(skipEnv), "utf8"));
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, v]) => v && v.until > now));
  } catch {
    return {};
  }
}
function writeSkip(all) {
  if (!skipOn()) return;
  try {
    fs.mkdirSync(path.dirname(skipFile(skipEnv)), { recursive: true });
    fs.writeFileSync(skipFile(skipEnv), JSON.stringify(all, null, 2) + "\n");
  } catch {
    // only a memory between steps; never a reason to fail one
  }
}
/** Why this error means "skip this service for a while": "dead", "busy" or null. */
export function skipKind(err) {
  if (!(err instanceof LlmError)) return null;
  if (err.quota || [401, 402, 403, 404].includes(err.status) || err.noModel || /no credit left/i.test(err.message)) return "dead";
  if (err.status >= 500 || err.status === 429) return "busy";
  return null;
}
export function skipProvider(provider, err) {
  const kind = skipKind(err);
  if (!kind) return;
  const all = readSkip();
  all[provider] = { kind, until: Date.now() + (kind === "dead" ? DEAD_MS : BUSY_MS), reason: String(err.message).slice(0, 300) };
  writeSkip(all);
}
export function clearSkip(provider) {
  const all = readSkip();
  if (!all[provider]) return;
  delete all[provider];
  writeSkip(all);
}
/** The services skipped right now: { provider: { kind, until, reason } }. */
export const skippedNow = () => readSkip();
const told = new Set();
function tellSkip(provider, entry) {
  if (told.has(provider)) return;
  told.add(provider);
  const label = PROVIDERS[provider]?.label ?? provider;
  const mins = Math.max(1, Math.round((entry.until - Date.now()) / 60000));
  const why = entry.kind === "dead" ? "it did not work a moment ago" : "it was overloaded a moment ago";
  report({ step: "skip-provider", provider, kind: entry.kind, message: `${label} is skipped for about ${mins} min: ${why}. ${entry.reason} A test of its key in Settings, AI Apps tries it again at once.` });
}

// Retries and model switches are reported to whoever listens (main.mjs turns
// them into progress lines, so the app's log shows them; docs/backup.md B).
let listener = null;
export function onLlmEvent(fn) {
  listener = fn;
}
const report = (e) => {
  try {
    listener?.(e);
  } catch {
    // a listener must never break a call
  }
};

// When a service is overloaded, it usually is for a minute or two (Zoltan's
// tests, 2026-10-05: Gemini 503 and 429 on every model at once). After every
// model of the provider failed, the app waits and goes round again, these
// many seconds, about three minutes in all, and says so on the bar. Only
// then the user sees an error.
export const ROUND_WAITS = [15, 30, 45, 60];

// Overloaded (5xx), out of quota or rate-limited (429), or not reachable.
const transient = (err) => err instanceof LlmError && (err.status >= 500 || err.status === 429 || err.nextModel === true || (err.status === undefined && err.retryable));
const why = (err) => (err.status ? `HTTP ${err.status}` : "no connection");

// One provider. Each model gets 3 quick tries (chatOnce); a busy or
// out-of-quota model hands over to the provider's other models (Gemini
// counts the free quota per model, DECISIONS 72, K5); when all of them
// failed, a wait (ROUND_WAITS) and another round. `patient: false` (a key
// test) and `noFallback` answer at once. No connection at all is not a busy
// service: no other model helps, and it gets one short wait, not three minutes.
async function chatProvider(opts) {
  const p = PROVIDERS[opts.provider];
  const first = opts.model || p?.model;
  const models = [first, ...(opts.noFallback ? [] : (opts.fallbackModels ?? p?.fallbackModels ?? []).filter((m) => m !== first))];
  const waits = opts.patient === false || opts.noFallback ? [] : ROUND_WAITS;
  const sleep = opts.sleep ?? defaultSleep;
  let last;
  for (let round = 0; ; round++) {
    let quotaOnly = true;
    for (let i = 0; i < models.length; i++) {
      if (i > 0) {
        report({ step: "fallback", provider: opts.provider, from: models[i - 1], to: models[i], status: last?.status });
        opts.onFallback?.(models[i]);
      }
      try {
        return await (opts.once ?? chatOnce)({ ...opts, model: models[i] });
      } catch (e) {
        // only a busy model hands over; a rejected key or request does not
        if (!transient(e) || (i === 0 && round === 0 && opts.noFallback)) throw e;
        last = e;
        if (!e.quota && !e.nextModel) quotaOnly = false;
        if (last.status === undefined) break;
      }
    }
    const noConnection = last.status === undefined;
    // every model said its quota is used up, or is gone: no wait brings it back (DECISIONS 206, 208)
    if (quotaOnly && (last.quota || last.nextModel)) throw last;
    if (round >= (noConnection ? Math.min(1, waits.length) : waits.length)) throw last;
    const label = p?.label ?? opts.provider;
    report({ step: "retry", provider: opts.provider, status: last.status ?? "network", round: round + 1, of: noConnection ? 1 : waits.length, waitSeconds: waits[round], message: `${label} is busy (${why(last)}). Trying again in ${waits[round]} s, round ${round + 1} of ${noConnection ? 1 : waits.length}.` });
    await sleep(waits[round] * 1000);
  }
}

// The other AI keys this user has saved, from the Rust core (runner.rs): the chain's
// second link. main.mjs takes them out of the environment at the start, so no child
// process ever sees them.
let otherKeys = [];
/** The other saved AI keys, in their order (the stuck-step rule tries the next one once, DECISIONS 190). */
export const savedKeys = () => otherKeys;
export function setOtherKeys(list) {
  otherKeys = Array.isArray(list) ? list.filter((k) => PROVIDERS[k?.provider] && k.apiKey) : [];
}

// A provider without a default model (OpenAI, Grok): the newest chat model its own list names.
const NOT_CHAT = /image|audio|realtime|embedding|tts|whisper|transcribe|moderation|vision|search|dall-e|sora|codex/i;
// DECISIONS 210: the newest of the provider's fast, cheap chat models (mini, fast, flash) when it
// has one, else its newest chat model; remembered per provider, so Settings never says "Pick a model".
export function bestDefault(list) {
  const chat = list.filter((m) => typeof m?.id === "string" && !NOT_CHAT.test(m.id) && /^(gpt|grok|o\d)/i.test(m.id) && !/preview|\d{4}-\d{2}-\d{2}|latest$/i.test(m.id));
  const all = chat.length ? chat : list.filter((m) => typeof m?.id === "string" && !NOT_CHAT.test(m.id) && /^(gpt|grok|o\d)/i.test(m.id));
  const newest = (xs) => [...xs].sort((a, b) => (b.created ?? 0) - (a.created ?? 0))[0]?.id ?? null;
  return newest(all.filter((m) => /mini|fast|flash/i.test(m.id) && !/nano/i.test(m.id))) ?? newest(all);
}
const modelsFile = () => path.join(dataDir(skipEnv), "ai-models.json");
function rememberedModel(provider) {
  if (!skipOn()) return null;
  try {
    const m = JSON.parse(fs.readFileSync(modelsFile(), "utf8"))?.[provider];
    return m && Date.now() - m.at < 7 * 24 * 3600 * 1000 ? m.model : null;
  } catch {
    return null;
  }
}
function rememberModel(provider, model) {
  if (!skipOn()) return;
  try {
    let all = {};
    try {
      all = JSON.parse(fs.readFileSync(modelsFile(), "utf8")) ?? {};
    } catch {
      // first one
    }
    all[provider] = { model, at: Date.now() };
    fs.mkdirSync(path.dirname(modelsFile()), { recursive: true });
    fs.writeFileSync(modelsFile(), JSON.stringify(all, null, 2) + "\n");
  } catch {
    // only saves a lookup next time
  }
}
export async function pickModel({ provider, apiKey, fetchImpl = fetch, timeoutMs = 15000, fresh = false }) {
  const p = PROVIDERS[provider];
  if (p.model) return p.model;
  const kept = fresh ? null : rememberedModel(provider);
  if (kept) return kept;
  let res;
  try {
    res = await fetchImpl(new URL("models", p.baseUrl).toString(), { headers: { authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new LlmError(`Could not reach ${p.label}: ${redact(e?.message, apiKey)}`, { retryable: true });
  }
  if (!res.ok) throw new LlmError(friendlyError(p.label, res.status, ""), { status: res.status });
  const best = bestDefault((await res.json().catch(() => ({})))?.data ?? []);
  if (!best) {
    const e = new LlmError(`${p.label} lists no chat model this key may use.`);
    e.noModel = true;
    throw e;
  }
  rememberModel(provider, best);
  return best;
}

// Why one service did not answer, in a few words, for the sentence that names them all (DECISIONS 215).
export function shortReason(err) {
  const m = String(err?.message ?? err?.reason ?? "");
  if (/no credit left|insufficient|balance/i.test(m) || err?.status === 402) return "no credit left";
  if (err?.noModel || /pick a model|no chat model/i.test(m)) return "no model";
  if ([401, 403].includes(err?.status) || /rejected the API key/i.test(m)) return "key rejected";
  if (err?.quota || /quota/i.test(m)) return "free quota used up";
  if (err?.nextModel || err?.status === 404) return "model gone";
  if (err?.status === 429 || err?.status >= 500 || /overloaded|busy/i.test(m)) return "busy";
  if (err && err.status === undefined && (err.name === "TimeoutError" || err.name === "TypeError" || err.retryable)) return "no connection";
  return "did not answer";
}
// Only these pass by waiting; the others need credit, a key or a model in Settings.
const PASSING = new Set(["busy", "no connection", "did not answer"]);

// The chain (docs/AUDIT_REPORT.md): the configured model and its siblings, then any
// other configured key, then an error marked `offline`, which the caller turns into
// the hand-written or rule-made path. With another key to try nobody waits for a busy
// service first; only when all of them failed the configured one gets its long wait.
export async function chat(opts) {
  const all = opts.noFallback || opts.patient === false || opts.once ? [] : (opts.fallbacks ?? otherKeys).filter((k) => k.provider !== opts.provider);
  // the skip list (DECISIONS 210): a key test and a single try ask the service itself
  const useSkips = !(opts.noFallback || opts.patient === false || opts.once);
  const skip = useSkips ? readSkip() : {};
  const live = all.filter((k) => !skip[k.provider]);
  const busyLater = all.filter((k) => skip[k.provider]?.kind === "busy");
  const primarySkipped = skip[opts.provider];
  for (const k of all) if (skip[k.provider]) tellSkip(k.provider, skip[k.provider]);
  if (primarySkipped) tellSkip(opts.provider, primarySkipped);
  const others = live;
  if (!others.length && !primarySkipped && !busyLater.length) {
    try {
      const text = await chatProvider(opts);
      if (useSkips) clearSkip(opts.provider);
      return text;
    } catch (e) {
      if (useSkips) skipProvider(opts.provider, e);
      if (e instanceof LlmError && opts.patient !== false && !opts.noFallback) e.offline = true;
      throw e;
    }
  }
  const firstLabel = PROVIDERS[opts.provider]?.label ?? opts.provider;
  const tried = [];
  const reasons = new Map();
  const because = (label, e) => reasons.set(label, shortReason(e));
  let first = null;
  let busy = false;
  if (!primarySkipped) {
    try {
      const text = await chatProvider({ ...opts, patient: false });
      if (useSkips) clearSkip(opts.provider);
      return text;
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
      first = e;
      tried.push(firstLabel);
      because(firstLabel, e);
      if (useSkips) skipProvider(opts.provider, e);
      busy = transient(e) && e.status !== undefined && skipKind(e) !== "dead";
    }
  }
  const tryOther = async (other) => {
    const label = PROVIDERS[other.provider].label;
    report({ step: "fallback-provider", from: opts.provider, to: other.provider, status: first?.status, message: `${tried[0] ?? firstLabel} did not answer, so ${label} is trying.` });
    try {
      const model = other.model ?? (await pickModel({ provider: other.provider, apiKey: other.apiKey, fetchImpl: opts.fetchImpl ?? fetch }));
      const text = await chatProvider({ ...opts, provider: other.provider, apiKey: other.apiKey, model, effort: null, patient: false, claudeClient: opts.claudeClient, fallbackModels: undefined });
      if (useSkips) clearSkip(other.provider);
      report({ step: "ai-used", from: opts.provider, to: other.provider, label, firstLabel });
      return { text };
    } catch (e) {
      if (!(e instanceof LlmError) && e?.name !== "TimeoutError" && e?.name !== "TypeError") throw e;
      tried.push(label);
      because(label, e);
      if (useSkips && e instanceof LlmError) skipProvider(other.provider, e);
      busy ||= transient(e) && e.status !== undefined && skipKind(e) !== "dead";
      return null;
    }
  };
  for (const other of others) {
    const r = await tryOther(other);
    if (r) return r.text;
  }
  // what was overloaded a moment ago gets one quick try now, the configured one first
  {
    if (primarySkipped?.kind === "busy") {
      try {
        const text = await chatProvider({ ...opts, patient: false });
        clearSkip(opts.provider);
        return text;
      } catch (e) {
        if (!(e instanceof LlmError)) throw e;
        tried.push(firstLabel);
        because(firstLabel, e);
        first ??= e;
      }
    }
    for (const other of busyLater) {
      const r = await tryOther(other);
      if (r) return r.text;
    }
  }
  if (busy && !primarySkipped) {
    try {
      const text = await chatProvider(opts);
      clearSkip(opts.provider);
      return text;
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
    }
  }
  // a service skipped all along still gets its reason from the skip list
  const labelOf = (p) => PROVIDERS[p]?.label ?? p;
  for (const [p, entry] of [[opts.provider, primarySkipped], ...all.map((k) => [k.provider, skip[k.provider]])]) {
    if (entry && !reasons.has(labelOf(p))) reasons.set(labelOf(p), entry.kind === "busy" ? "busy" : shortReason({ message: entry.reason }));
  }
  const labels = tried.length ? [...new Set(tried)] : [firstLabel, ...all.map((k) => labelOf(k.provider))];
  for (const [l] of reasons) if (!labels.includes(l)) labels.push(l);
  const names = labels.map((l) => (reasons.has(l) ? `${l}: ${reasons.get(l)}` : l)).join(", ");
  const waiting = [...reasons.values()].some((r) => PASSING.has(r)) || reasons.size === 0;
  const then = waiting ? "Try again later, or write or paste the text by hand and go on." : "Waiting does not help: add credit, a key or another AI in Settings, AI Apps, or write or paste the text by hand and go on.";
  throw new LlmError(`None of your AI services answered right now (${names}). ${then}`, { status: first?.status, offline: true });
}

// The effort field each OpenAI-compatible provider understands.
const EFFORT_FIELD = { gemini: "reasoning_effort", openai: "reasoning_effort", openrouter: "reasoning" };
export function effortFields(provider, effort) {
  const field = EFFORT_FIELD[provider];
  if (!field || !effort) return {};
  const e = effort === "xhigh" || effort === "max" ? "high" : effort;
  if (!["low", "medium", "high"].includes(e)) return {};
  return field === "reasoning" ? { reasoning: { effort: e } } : { [field]: e };
}

async function chatOnce({ provider, apiKey, model, effort = null, messages, json = false, maxTokens, allowEmpty = false, temperature = 0.7, fetchImpl = fetch, sleep = defaultSleep, timeoutMs = 120000, claudeClient = null }) {
  const p = PROVIDERS[provider];
  if (!p) throw new LlmError(`Unknown provider: ${provider}`);
  if (!apiKey) throw new LlmError(`No API key set for ${p.label}. Add it in Settings.`);
  let useModel = model || p.model;
  // no model set (OpenAI, Grok): the provider's own list gives one (DECISIONS 210)
  if (!useModel) useModel = await pickModel({ provider, apiKey, fetchImpl });
  const free = isFreeChoice(provider, useModel);
  if (free) useModel = await freeModel(useModel, fetchImpl);

  if (p.native) {
    // the SDK retries 429, 5xx and network errors itself (twice)
    const text = await claudeChat({
      apiKey,
      model: useModel,
      messages,
      maxTokens,
      effort,
      temperature,
      client: claudeClient,
      errors: (e) => {
        if (e?.refusal) return new LlmError(e.message, { status: 200 });
        const status = typeof e?.status === "number" ? e.status : undefined;
        if (status) return new LlmError(friendlyError(p.label, status, redact(e.message, apiKey)), { status, retryable: status === 429 || status >= 500 });
        return new LlmError(`Could not reach ${p.label}: ${redact(e?.message, apiKey)}`, { retryable: true });
      },
    });
    if (!allowEmpty && (typeof text !== "string" || text.trim() === "")) throw new LlmError(`${p.label} returned an empty answer.`);
    return text;
  }

  const body = { model: useModel, messages, temperature, ...effortFields(provider, effort) };
  if (maxTokens) body.max_tokens = maxTokens;
  if (json && p.jsonMode) body.response_format = { type: "json_object" };

  const attempts = 3;
  let lastError;
  for (let i = 0; i < attempts; i++) {
    let res;
    try {
      res = await fetchImpl(endpoint(p.baseUrl), {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      lastError = new LlmError(`Could not reach ${p.label}: ${redact(e.message, apiKey)}`, { retryable: true });
      report({ step: "retry", provider, model: useModel, attempt: i + 1, of: attempts, status: "network" });
      if (i < attempts - 1) await sleep(backoffMs(i));
      continue;
    }
    if (res.ok) {
      // a proxy or a captive portal can answer 200 with a web page
      const data = await res.json().catch(() => null);
      if (!data) throw new LlmError(`${p.label} answered with something that is not an AI answer. Try again, or check your connection.`, { status: 200 });
      const text = data?.choices?.[0]?.message?.content;
      if (!allowEmpty && (typeof text !== "string" || text.trim() === "")) throw new LlmError(`${p.label} returned an empty answer.`);
      return text;
    }
    const text = redact(await res.text().catch(() => ""), apiKey);
    const quota = readLimit(res.status, text, res.headers).kind === "quota";
    const retryable = !quota && (res.status === 429 || res.status >= 500);
    lastError = new LlmError(quota ? quotaText(p.label) : friendlyError(p.label, res.status, text), { status: res.status, retryable, quota });
    // a free model OpenRouter still lists but no longer serves: the next free one (DECISIONS 210)
    if (res.status === 404 && (free || p.fallbackModels?.length)) {
      lastError.nextModel = true;
      report({ step: "model-gone", provider, model: useModel, status: 404 });
      throw lastError;
    }
    report({ step: "retry", provider, model: useModel, attempt: i + 1, of: attempts, status: res.status });
    if (!retryable) throw lastError;
    if (i < attempts - 1) await sleep(retryAfterMs(res) ?? backoffMs(i));
  }
  throw lastError;
}

// Web research (docs/BUILD_PLAN.md phase 3): only Gemini searches here, with
// Google Search grounding on its own generateContent API. Same retries and model
// hand-over as chat(). The answer is { text, chunks, supports, queries }; the
// search tool and JSON mode are not asked for together, so the caller reads JSON
// out of the text.
export const canSearch = (provider) => provider === "gemini";

async function searchOnce({ provider, apiKey, model, messages, temperature = 0.2, fetchImpl = fetch, sleep = defaultSleep, timeoutMs = 180000 }) {
  const p = PROVIDERS[provider];
  if (!canSearch(provider)) throw new LlmError(`${p?.label ?? provider} cannot search the web here.`);
  if (!apiKey) throw new LlmError(`No API key set for ${p.label}. Add it in Settings.`);
  const useModel = model || p.model;
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content) }] }));
  const body = { ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}), contents, tools: [{ google_search: {} }], generationConfig: { temperature } };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(useModel)}:generateContent`;
  const attempts = 3;
  let lastError;
  for (let i = 0; i < attempts; i++) {
    let res;
    try {
      res = await fetchImpl(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      lastError = new LlmError(`Could not reach ${p.label}: ${redact(e.message, apiKey)}`, { retryable: true });
      report({ step: "retry", provider, model: useModel, attempt: i + 1, of: attempts, status: "network" });
      if (i < attempts - 1) await sleep(backoffMs(i));
      continue;
    }
    if (res.ok) {
      const c = (await res.json().catch(() => null))?.candidates?.[0];
      const text = (c?.content?.parts ?? []).map((x) => x.text ?? "").join("");
      if (!text.trim()) throw new LlmError(`${p.label} returned an empty answer.`);
      const g = c.groundingMetadata ?? {};
      return { text, chunks: (g.groundingChunks ?? []).map((x) => x.web).filter((w) => w?.uri), supports: g.groundingSupports ?? [], queries: g.webSearchQueries ?? [] };
    }
    const said = redact(await res.text().catch(() => ""), apiKey);
    const quota = readLimit(res.status, said, res.headers).kind === "quota";
    const retryable = !quota && (res.status === 429 || res.status >= 500);
    lastError = new LlmError(quota ? quotaText(p.label) : friendlyError(p.label, res.status, said), { status: res.status, retryable, quota });
    report({ step: "retry", provider, model: useModel, attempt: i + 1, of: attempts, status: res.status });
    if (!retryable) throw lastError;
    if (i < attempts - 1) await sleep(retryAfterMs(res) ?? backoffMs(i));
  }
  throw lastError;
}

// Only Gemini searches, so no other key is tried here: makeBrief asks plain chat next.
export const searchChat = (opts) => chatProvider({ ...opts, once: searchOnce });

// A tiny request that proves the key and the model work ("Test key").
export async function testKey(opts) {
  // No tight max_tokens: reasoning models (Gemini 3.x) spend a small budget on
  // thinking and return empty content. A 200 already proves key and model.
  // No model saved (OpenAI, Grok): the app picks one itself and says which (DECISIONS 210).
  const p = PROVIDERS[opts.provider];
  const model = opts.model || p.model || (await pickModel({ provider: opts.provider, apiKey: opts.apiKey, fetchImpl: opts.fetchImpl ?? fetch, fresh: true }));
  await chat({ ...opts, model, messages: [{ role: "user", content: "Reply with the single word OK." }], allowEmpty: true, temperature: 0, patient: false });
  clearSkip(opts.provider);
  const shown = isFreeChoice(opts.provider, model) ? "the best free model of today" : model;
  return { ok: true, model, message: `${p.label} key works. Model: ${shown}.` };
}

// Models sometimes wrap JSON in a ```json fence or add a sentence around it.
export function extractJson(text) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object in the answer");
  return JSON.parse(candidate.slice(start, end + 1));
}

const backoffMs = (i) => 1000 * 2 ** i;
function retryAfterMs(res) {
  const v = Number(res.headers?.get?.("retry-after"));
  return Number.isFinite(v) && v > 0 ? Math.min(v, 30) * 1000 : undefined;
}
function defaultSleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
