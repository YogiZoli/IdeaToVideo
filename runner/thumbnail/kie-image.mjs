// thumbnail/kie-image.mjs: one picture from Seedream 5.5 on Kie AI (DECISIONS
// 214), with the user's own Kie AI key, through the same task API as the AI
// clips (generate/kie.mjs).
//
// Kie AI's model page (kie.ai/seedream-5-5, read 2026-12-08):
//   createTask { model: "seedream/5-5-text-to-image" | "seedream/5-5-image-to-image",
//     input: { prompt, aspect_ratio: "16:9", size: "1K", output_format: "jpeg",
//     image_urls (image to image only, 1 to 10 public addresses) } }
// The reference photos are uploaded first (Kie AI keeps an upload for 24 hours).
// One picture per task. A failed task is not charged. The order is placed once:
// waiting for it costs nothing more, and an order that gives no answer in five
// minutes is left, never placed again.

import { retrying } from "../net.mjs";
import { call, API, UPLOAD, waitForResult } from "../generate/kie.mjs";

const PICTURE_WAIT_MS = 5 * 60 * 1000;

export function orderBody({ model, prompt, imageUrls = [] }) {
  const input = { prompt: String(prompt).slice(0, 5000), aspect_ratio: "16:9", size: "1K", output_format: "jpeg" };
  if (imageUrls.length) return { model: model.remoteEdit, input: { ...input, image_urls: imageUrls } };
  return { model: model.remote, input };
}

async function upload({ apiKey, ref, fetchImpl, n }) {
  const r = await call(UPLOAD, { apiKey, method: "POST", fetchImpl, body: { base64Data: `data:${ref.mime};base64,${ref.data}`, uploadPath: "ideatovideo", fileName: `face-${n}.${ref.mime === "image/png" ? "png" : ref.mime === "image/webp" ? "webp" : "jpg"}` } });
  const url = r?.data?.downloadUrl;
  if (!url) throw new Error("Kie AI did not return an address for the photo.");
  return url;
}

/** { model (from models.mjs), prompt, refs } -> { bytes, costUsd: null } */
export async function makePicture({ apiKey, fetchImpl = fetch, model, prompt, refs = [], sleep, onStatus = () => {} }) {
  if (!apiKey) throw new Error("No Kie AI key set. Add it in Settings, Connections, or pick another picture model.");
  const imageUrls = [];
  for (const [i, ref] of refs.entries()) imageUrls.push(await upload({ apiKey, ref, fetchImpl, n: i + 1 }));
  const r = await call(`${API}/jobs/createTask`, { apiKey, method: "POST", fetchImpl, body: orderBody({ model, prompt, imageUrls }) });
  const id = r?.data?.taskId;
  if (!id) throw new Error("Kie AI did not return a task id.");
  const url = await waitForResult({ apiKey, id, fetchImpl, ...(sleep ? { sleep } : {}), onStatus, limitMs: PICTURE_WAIT_MS, what: "the picture", pollMs: 3000 });
  const res = await retrying(fetchImpl)(url, { timeout: 120000 });
  if (!res.ok) throw new Error(`The picture could not be downloaded from Kie AI (HTTP ${res.status}).`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (!bytes.length) throw new Error("Kie AI made an empty picture.");
  return { bytes, costUsd: null };
}
