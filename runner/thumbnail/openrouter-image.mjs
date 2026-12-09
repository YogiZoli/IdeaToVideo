// thumbnail/openrouter-image.mjs: one picture from an image model on OpenRouter
// (DECISIONS 214), with the user's own OpenRouter key and its credit.
//
// OpenRouter's Images API (openrouter.ai/docs, read 2026-12-08):
//   POST https://openrouter.ai/api/v1/images
//     { model, prompt, aspect_ratio: "16:9", resolution: "1K", n: 1,
//       response_format: "b64_json", input_references: [{ type: "image_url",
//       image_url: { url: "data:image/jpeg;base64,..." } }] }
//   -> { data: [{ b64_json | url, media_type }], usage: { cost } }
// Errors: { error: { code, message, metadata } }; 401 a bad key, 402 no credit,
// 403 the key's spending limit, 404 no such model, 429 a rate limit, 5xx the
// model failed upstream (a failed picture is not billed).
//
// The rules of DECISIONS 206: no credit or a spending limit stops at once with
// one sentence (QuotaError); a real rate limit and an overloaded model wait at
// most as `patiently` allows, inside the job's one budget. A request that was
// sent and got no answer is never sent again: OpenRouter may have made (and
// billed) the picture, so the job goes on the free way instead.

import { retrying } from "../net.mjs";
import { redact } from "../providers/llm.mjs";
import { BusyError, QuotaError, patiently, busyStatus, limitError } from "../providers/retry.mjs";

export const ENDPOINT = "https://openrouter.ai/api/v1/images";
const TIMEOUT_MS = 180000;

/** No answer to a paid request: not sent again, the job makes the rest free (DECISIONS 214). */
export class NoAnswerError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoAnswerError";
    this.stop = true;
  }
}

export function requestBody({ model, prompt, refs = [], seedream = /seedream/i.test(model) }) {
  return {
    model,
    prompt,
    aspect_ratio: "16:9",
    resolution: "1K",
    n: 1,
    response_format: "b64_json",
    ...(seedream ? { output_format: "jpeg" } : {}),
    ...(refs.length ? { input_references: refs.map((r) => ({ type: "image_url", image_url: { url: `data:${r.mime};base64,${r.data}` } })) } : {}),
  };
}

function errorOf(status, text, headers, apiKey) {
  let j = null;
  try {
    j = JSON.parse(text);
  } catch {
    j = null;
  }
  const msg = redact(String(j?.error?.message ?? "").slice(0, 200), apiKey);
  const why = msg ? ` (${msg})` : "";
  if (status === 401) return new Error(`OpenRouter rejected the API key${why}. Check it in Settings, Connections.`);
  if (status === 402) return new QuotaError("Your OpenRouter account has no credit left for pictures. Add credit at openrouter.ai, or pick another picture model.", { status, detail: msg });
  if (status === 403) return new QuotaError(`This OpenRouter key has reached its spending limit${why}. Raise the limit at openrouter.ai, or pick another picture model.`, { status, detail: msg });
  const limited = limitError(status, text, headers, {
    quota: "OpenRouter says the limit for pictures is used up. Add credit at openrouter.ai, or pick another picture model.",
    rate: "OpenRouter is limiting picture calls right now. Wait a minute and press Make thumbnails again.",
  });
  if (limited) return limited;
  if (status === 404) return new Error(`OpenRouter does not offer this picture model any more${why}. Pick another picture model.`);
  if (status === 400 || status === 422) return new Error(`OpenRouter refused the picture description${why}. Try again, or try with no face.`);
  if (busyStatus(status)) return new BusyError(`The picture model on OpenRouter failed (HTTP ${status})${why}. A failed picture is not billed.`, { status });
  return new Error(`OpenRouter answered with HTTP ${status}${why}.`);
}

async function once({ apiKey, fetchImpl, body }) {
  let res;
  try {
    res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "x-title": "IdeaToVideo" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new NoAnswerError(`OpenRouter did not answer (${redact(String(e?.message ?? e), apiKey)}). The picture was not asked for again, so nothing is paid twice.`);
  }
  const text = await res.text().catch(() => "");
  if (!res.ok) throw errorOf(res.status, text, res.headers, apiKey);
  let j;
  try {
    j = JSON.parse(text);
  } catch {
    throw new NoAnswerError("OpenRouter's answer could not be read. The picture was not asked for again.");
  }
  const item = j?.data?.[0];
  const cost = Number(j?.usage?.cost);
  let bytes = null;
  if (item?.b64_json) bytes = Buffer.from(item.b64_json, "base64");
  else if (typeof item?.url === "string" && /^https:\/\//i.test(item.url)) {
    // a free GET of the picture already made: safe to try again
    const r = await retrying(fetchImpl)(item.url, { timeout: 120000 });
    if (!r.ok) throw new NoAnswerError(`The picture could not be downloaded from OpenRouter (HTTP ${r.status}).`);
    bytes = Buffer.from(await r.arrayBuffer());
  }
  if (!bytes?.length) throw new Error("The picture model made no picture. It may have refused the description or the photo. Try again, or try with no face.");
  return { bytes, costUsd: Number.isFinite(cost) ? cost : null, mime: item.media_type ?? "image/jpeg" };
}

/** { prompt, refs: [{ mime, data(base64) }] } -> { bytes, costUsd, mime } */
export async function makePicture({ apiKey, fetchImpl = fetch, model, prompt, refs = [], onRetry, sleep, budget = null }) {
  if (!apiKey) throw new Error("No OpenRouter API key set. Add it in Settings, Connections, or pick another picture model.");
  const body = requestBody({ model, prompt, refs });
  return patiently(() => once({ apiKey, fetchImpl, body }), { label: "OpenRouter", onRetry, sleep, budget });
}
