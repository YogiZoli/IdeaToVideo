// thumbnail/index.mjs: the Thumbnail step of a ONE Video, after Your video
// (DECISIONS 131).
//
//   <identity>/photos/            the profile photos, at most 3 (the core
//                                 copies them in; lib.rs import_photo)
//   <project>/thumbnail/
//     thumbnail.json              { schema, withFace, model, variants, chosen, spentUsd, history }
//     v<n>-picture.jpg            the AI picture of variant n (no text)
//     v<n>.jpg                    the finished variant (words on it)
//     chosen.jpg                  the one picked, for the card
//     older/<stamp>/              variants replaced by Regenerate; never deleted
//
// Make: one Gemini text call writes the words and picture ideas (ideas.mjs),
// one Gemini image call per variant draws the picture (gemini-image.mjs),
// and the app puts the words on it (compose.mjs). The price is shown before
// (estimate). "Edit words" only composes again: free. Picking one puts it in
// the Video Publishing Card (card.mjs).

import { logAsset } from "../assets/license.mjs";
import fs from "node:fs";
import path from "node:path";
import { loadProject, writeJson, appendLog } from "../project.mjs";
import { loadPackaging } from "../gates/render/youtube.mjs";
import { narrationFromMarkdown } from "../gates/voice/narration.mjs";
import { ffmpeg } from "../gates/review/index.mjs";
import { loadCard } from "../brand/card.mjs";
import { usdText } from "../providers/prices.mjs";
import { checkCard } from "../gates/render/publish.mjs";
import { modelOf, modelChoices, DEFAULT_MODEL } from "./models.mjs";
import { writeIdeas, testIdeas, estimateIdeas, wordsIssue, cleanWords, countWords, MAX_WORDS } from "./ideas.mjs";
import { makePicture } from "./gemini-image.mjs";
import { compose, WIDTH, HEIGHT } from "./compose.mjs";
import { thumbnailBlock, STATE, CHOSEN } from "./card.mjs";

export const SCHEMA = "thumbnail/1";
export const VARIANTS = 3;
export const MAX_PHOTOS = 3;
const PHOTO_EXTS = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
// Input tokens of one picture call: the text, and each reference photo at
// the model's largest image size (an estimate that errs high).
const PROMPT_TOKENS = 400;
const PHOTO_TOKENS = 1300;

const dirOf = (projectDir) => path.join(projectDir, "thumbnail");
const rel = (projectDir, f) => path.relative(projectDir, f).split(path.sep).join("/");
const abs = (projectDir, r) => path.join(projectDir, ...String(r).split("/"));
const r2 = (x) => Math.round(x * 10000) / 10000;

// ---- photos -----------------------------------------------------------------------------

export const photosDir = (identityDir) => path.join(identityDir, "photos");

export function photosOf(identityDir) {
  if (!identityDir) return [];
  const dir = photosDir(identityDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => PHOTO_EXTS[path.extname(f).toLowerCase()] && fs.statSync(path.join(dir, f)).isFile())
    .sort()
    .slice(0, MAX_PHOTOS)
    .map((f) => ({ name: f, file: path.join(dir, f), mime: PHOTO_EXTS[path.extname(f).toLowerCase()] }));
}

// ---- state ------------------------------------------------------------------------------

export function loadState(projectDir) {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(projectDir, STATE), "utf8"));
    if (s.schema === SCHEMA) return s;
  } catch {
    // none yet
  }
  return { schema: SCHEMA, withFace: false, model: DEFAULT_MODEL, variants: [], chosen: null, spentUsd: 0, history: [] };
}

function saveState(projectDir, s) {
  fs.mkdirSync(dirOf(projectDir), { recursive: true });
  writeJson(path.join(projectDir, STATE), s);
  return s;
}

// What the UI shows: the state with full paths, the photos and the choices.
export function stateView({ projectDir, identityDir }) {
  const s = loadState(projectDir);
  const v = (x) => ({ ...x, file: x.file ? abs(projectDir, x.file) : null, pictureFile: x.pictureFile ? abs(projectDir, x.pictureFile) : null });
  // a channel video starts on the free maker (docs/BUILD_PLAN.md: 0 USD per
  // video); the Gemini pictures stay one choice away, with their price
  let fresh = {};
  try {
    if (!s.history?.length && loadProject(projectDir).recipe) fresh = { model: "brand" };
  } catch {
    fresh = {};
  }
  return {
    ...s,
    ...fresh,
    variants: s.variants.map(v),
    chosenFile: s.chosen && fs.existsSync(path.join(projectDir, CHOSEN)) ? path.join(projectDir, CHOSEN) : null,
    photos: photosOf(identityDir).map((p) => ({ name: p.name, file: p.file })),
    models: modelChoices(),
    title: titleOf(projectDir),
    hasVideo: !!latestVideo(projectDir),
    maxWords: MAX_WORDS,
  };
}

// ---- inputs -----------------------------------------------------------------------------

export function titleOf(projectDir) {
  const pack = loadPackaging(projectDir);
  return pack?.title || loadProject(projectDir).title || "";
}

function hookOf(projectDir) {
  const f = path.join(projectDir, "script.md");
  if (!fs.existsSync(f)) return "";
  const first = narrationFromMarkdown(fs.readFileSync(f, "utf8"))[0]?.text ?? "";
  return first.split(/(?<=[.?!])\s+/).slice(0, 2).join(" ");
}

function audienceOf(identityDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(identityDir, "identity.json"), "utf8")).channel?.audience ?? "";
  } catch {
    return "";
  }
}

export function latestVideo(projectDir) {
  const out = path.join(projectDir, "out");
  if (!fs.existsSync(out)) return null;
  const mp4 = fs.readdirSync(out).filter((f) => /^video-.*\.mp4$/.test(f)).sort().pop();
  return mp4 ? path.join(out, mp4) : null;
}

// The text for the image model. The words are not in it: the picture has no
// text, the app sets the words in the Identity's font.
export function picturePrompt({ idea, colors, withFace, photoCount = 0 }) {
  const lines = [
    "A YouTube thumbnail background picture, 16:9, bold and simple, high contrast, sharp focus, bright light on the subject.",
    `What it shows: ${idea.picture}`,
    "Composition: keep the left 45% of the frame calm and plain (a text panel will cover it). Put the main subject in the right half, large and close.",
    `Colour mood: work with these brand colours: ${colors.background} and ${colors.primary}${colors.secondary && colors.secondary !== colors.primary ? ` and ${colors.secondary}` : ""}.`,
    "Absolutely no text, letters, numbers, captions, logos, watermarks or user interface in the picture.",
  ];
  if (withFace) {
    lines.push(
      `The person in the ${photoCount > 1 ? `${photoCount} reference photos` : "reference photo"} is the creator of the channel. Show exactly this person: the same face, hair, skin tone and age. Head and shoulders in the right half, looking into the camera, with a clear, natural expression that fits the idea. Do not change the face.`,
    );
  } else {
    lines.push("No person's face looking at the camera.");
  }
  return lines.join("\n");
}

// ---- price ------------------------------------------------------------------------------

export function estimate({ projectDir, identityDir, withFace = false, model = DEFAULT_MODEL, slots = null }) {
  const m = modelOf(model);
  const n = (slots ?? [1, 2, 3]).length;
  if (m.test) return { usd: 0, low: 0, high: 0, guess: false, images: n, test: true, text: "free (test pictures)" };
  if (m.free) return { usd: 0, low: 0, high: 0, guess: false, images: n, test: false, text: "free" };
  const photos = withFace ? photosOf(identityDir).length : 0;
  const ideas = estimateIdeas({ title: titleOf(projectDir), hook: hookOf(projectDir), audience: audienceOf(identityDir), language: loadProject(projectDir).language, count: n });
  const images = n * (m.usdPerImage + ((PROMPT_TOKENS + photos * PHOTO_TOKENS) * m.inPerMillion) / 1e6);
  const e = { usd: Math.round((ideas.usd + images) * 100) / 100, low: Math.round((ideas.low + images) * 100) / 100, high: Math.round((ideas.high + images * 1.1) * 100) / 100, guess: false, images: n, model: m.id };
  return { ...e, text: usdText(e) };
}

// ---- make -------------------------------------------------------------------------------

// Words without AI: three different cuts of the title.
const ruleIdeas = ({ title, count, test }) => (test ? testIdeas({ title, count }) : testIdeas({ title, count }).map((x, i) => ({ ...x, picture: `Brand colours ${i + 1}` })));

// The test maker's picture: ffmpeg's test pattern, plainly not a real one.
async function testPicture(out, env) {
  await ffmpeg(["-f", "lavfi", "-i", "testsrc2=size=1376x768:rate=1", "-frames:v", "1", out], env);
}

// The free maker's picture: a soft gradient in the Brand's own colours, a
// different direction per variant, so the three do not look the same.
async function brandPicture(out, colors, slot, env) {
  const hex = (c) => `0x${String(c).replace("#", "")}`;
  const ends = [[0, 0, 1376, 768], [1376, 0, 0, 768], [0, 768, 1376, 0]][(slot - 1) % 3];
  await ffmpeg(["-f", "lavfi", "-i", `gradients=s=1376x768:c0=${hex(colors.primary)}:c1=${hex(colors.background)}:x0=${ends[0]}:y0=${ends[1]}:x1=${ends[2]}:y1=${ends[3]}:duration=1:speed=0`, "-frames:v", "1", out], env);
}

function stamp(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, "-");
}

// Variants of `slots` that exist go to older/<stamp>/ before new ones come.
function keepOld(projectDir, s, slots) {
  const old = s.variants.filter((v) => slots.includes(v.slot));
  if (!old.length) return;
  const to = path.join(dirOf(projectDir), "older", stamp());
  fs.mkdirSync(to, { recursive: true });
  for (const v of old) {
    for (const f of [v.file, v.pictureFile]) {
      if (f && fs.existsSync(abs(projectDir, f))) fs.renameSync(abs(projectDir, f), path.join(to, path.basename(f)));
    }
  }
  fs.writeFileSync(path.join(to, "variants.json"), JSON.stringify(old, null, 2) + "\n");
}

/** How long one thumbnail job waits in all for a busy or rate-limited Gemini, in seconds. */
export const JOB_WAIT_SECONDS = 60;

export async function make({ projectDir, identityDir, apiKey, withFace = false, model = DEFAULT_MODEL, slots = null, env = process.env, fetchImpl = fetch, sleep, onProgress = () => {}, parts = {} }) {
  // `parts`: the browser and ffmpeg steps, swapped only by a test
  const toPicture = parts.brandPicture ?? brandPicture;
  const toJpeg = parts.compose ?? compose;
  const m = modelOf(model);
  const want = (slots ?? [1, 2, 3]).filter((n) => Number.isInteger(n) && n >= 1 && n <= VARIANTS);
  if (!want.length) throw new Error("No variant to make.");
  const photos = withFace ? photosOf(identityDir) : [];
  if (withFace && !photos.length) throw new Error("Add a profile photo first (Identity, Thumbnail), or switch to No face.");
  const title = titleOf(projectDir);
  if (!title) throw new Error("The video has no YouTube title yet. Choose one on the Script tab.");
  const language = loadProject(projectDir).language ?? "en";
  const { card } = loadCard(identityDir);
  const hook = hookOf(projectDir);
  const audience = audienceOf(identityDir);

  onProgress({ step: "ideas" });
  const ideas = m.test || m.free ? ruleIdeas({ title, count: want.length, test: m.test }) : await writeIdeas({ apiKey, fetchImpl, title, hook, audience, language, count: want.length, onProgress });

  let s = loadState(projectDir);
  keepOld(projectDir, s, want);
  s = { ...s, withFace, model: m.id, variants: s.variants.filter((v) => !want.includes(v.slot)) };
  saveState(projectDir, s);
  const refs = photos.map((p) => ({ mime: p.mime, data: fs.readFileSync(p.file).toString("base64") }));
  const perImage = m.test || m.free ? 0 : r2(m.usdPerImage + ((PROMPT_TOKENS + refs.length * PHOTO_TOKENS) * m.inPerMillion) / 1e6);
  const errors = [];
  let spent = m.test || m.free ? 0 : estimateIdeas({ title, hook, audience, language, count: want.length }).usd; // the ideas call
  // the whole job waits at most about a minute for a busy or rate-limited Gemini (DECISIONS 206)
  const budget = { seconds: JOB_WAIT_SECONDS };
  // a used-up picture quota, or a Gemini that stays limited: no more paid calls in this job, the
  // rest is made the free way (the Brand's colours), and the sentence says why
  let stopped = null;
  for (const [i, slot] of want.entries()) {
    const idea = ideas[i];
    onProgress({ step: "picture", n: i + 1, of: want.length, ...(stopped ? { free: true } : {}) });
    const pictureFile = path.join(dirOf(projectDir), `v${slot}-picture.jpg`);
    let free = m.free || !!stopped;
    try {
      if (m.test) await testPicture(pictureFile, env);
      else if (free) await toPicture(pictureFile, card.colors, slot, env);
      else {
        const prompt = picturePrompt({ idea, colors: card.colors, withFace, photoCount: refs.length });
        let bytes;
        try {
          bytes = await makePicture({ apiKey, fetchImpl, model: m.id, prompt, refs, sleep, budget, onRetry: (r) => onProgress({ step: "retry", n: i + 1, of: want.length, ...r, message: `Picture ${i + 1} of ${want.length}: ${r.message}` }) });
        } catch (e) {
          if (!e?.quota && !e?.transient) throw e;
          stopped = e;
          onProgress({ step: "stopped", n: i + 1, of: want.length, quota: !!e.quota, detail: e.detail ?? "", message: `Picture ${i + 1} of ${want.length}: ${e.message}` });
          appendLog(projectDir, `thumbnail: Gemini stopped at picture ${i + 1} (${e.quota ? "no picture quota" : `HTTP ${e.status ?? "network"}`}${e.detail ? `, ${e.detail}` : ""}); the rest made free`);
          free = true;
          await toPicture(pictureFile, card.colors, slot, env);
        }
        if (bytes) fs.writeFileSync(pictureFile, bytes);
      }
      if (!free && !m.test) {
        spent = r2(spent + perImage);
        // every outside asset is in the ledger; a problem with the ledger never loses a paid picture
        try {
          logAsset(projectDir, { file: rel(projectDir, pictureFile), title: "Thumbnail picture", source: "gemini", license: "gemini-terms", author: "AI generated", model: m.id, prompt: picturePrompt({ idea, colors: card.colors, withFace, photoCount: refs.length }), costUsd: perImage, date: new Date().toISOString().slice(0, 10) });
        } catch (e) {
          appendLog(projectDir, `thumbnail: not in the license ledger, ${e.message}`);
        }
      }
      onProgress({ step: "compose", n: i + 1, of: want.length });
      const file = path.join(dirOf(projectDir), `v${slot}.jpg`);
      const c = await toJpeg({ identityDir, picture: pictureFile, words: idea.words, accent: idea.accent, out: file, language, env });
      const made = free && !m.free ? "brand" : m.id;
      s.variants.push({ slot, words: idea.words, accent: idea.accent, picture: free ? `Brand colours ${slot}` : idea.picture, pictureFile: rel(projectDir, pictureFile), file: rel(projectDir, file), bytes: c.bytes, textRatio: c.textRatio, accentRatio: c.accentRatio, withFace: withFace && !free, model: made, test: !!m.test, at: new Date().toISOString() });
    } catch (e) {
      errors.push({ slot, message: String(e.message) });
    }
    s.variants.sort((a, b) => a.slot - b.slot);
    saveState(projectDir, s);
  }
  s = { ...s, spentUsd: r2((s.spentUsd ?? 0) + spent), history: [...(s.history ?? []), { at: new Date().toISOString(), model: m.id, withFace, slots: want, usd: spent, failed: errors.map((e) => e.slot) }] };
  saveState(projectDir, s);
  appendLog(projectDir, `thumbnail: ${want.length - errors.length} of ${want.length} made with ${m.id}${withFace ? ", with face" : ""}, about $${spent.toFixed(2)}${errors.length ? `; failed: ${errors.map((e) => `${e.slot} (${e.message})`).join("; ")}` : ""}`);
  if (errors.length === want.length) throw new Error(stopped ? stopped.message : errors[0].message);
  // the sentence on the Thumbnail page: why Gemini stopped and what was made instead
  const note = stopped ? `${stopped.message} ${want.length - errors.length === 1 ? "This thumbnail was" : "These thumbnails were"} made free instead, in your Brand's colours with the AI's words.` : null;
  return { ...stateView({ projectDir, identityDir }), errors, spent, note };
}

// "Edit words": the same picture, new words. Free.
export async function setWords({ projectDir, identityDir, slot, words, accent = null, env = process.env }) {
  const issue = wordsIssue(words);
  if (issue) throw new Error(`The words do not fit: ${issue}.`);
  const s = loadState(projectDir);
  const v = s.variants.find((x) => x.slot === slot);
  if (!v) throw new Error("That variant does not exist.");
  const w = cleanWords(words);
  const n = countWords(w);
  const a = Number.isInteger(accent) && accent >= 0 && accent < n ? accent : Math.min(v.accent ?? n - 1, n - 1);
  const c = await compose({ identityDir, picture: abs(projectDir, v.pictureFile), words: w, accent: a, out: abs(projectDir, v.file), language: loadProject(projectDir).language ?? "en", env });
  Object.assign(v, { words: w, accent: a, bytes: c.bytes, textRatio: c.textRatio, accentRatio: c.accentRatio, at: new Date().toISOString() });
  saveState(projectDir, s);
  appendLog(projectDir, `thumbnail: words of variant ${slot} now "${w}"`);
  return stateView({ projectDir, identityDir });
}

// ---- pick -------------------------------------------------------------------------------

// The card of the latest render, with the chosen thumbnail in it (same
// cardId, so Send to Publishing updates the same card).
export function updateCard(projectDir) {
  const video = latestVideo(projectDir);
  if (!video) return null;
  const cardFile = video.replace(/\.mp4$/i, ".card.json");
  if (!fs.existsSync(cardFile)) return null;
  const card = JSON.parse(fs.readFileSync(cardFile, "utf8"));
  const block = thumbnailBlock(projectDir, video);
  if (block) card.thumbnail = block;
  else delete card.thumbnail;
  fs.writeFileSync(cardFile, JSON.stringify(checkCard(card), null, 2) + "\n");
  return cardFile;
}

export function pick({ projectDir, identityDir, slot }) {
  const s = loadState(projectDir);
  const v = s.variants.find((x) => x.slot === slot);
  if (!v || !fs.existsSync(abs(projectDir, v.file))) throw new Error("That variant does not exist.");
  fs.copyFileSync(abs(projectDir, v.file), path.join(projectDir, CHOSEN));
  s.chosen = { slot, words: v.words, withFace: !!v.withFace, test: !!v.test, width: WIDTH, height: HEIGHT, at: new Date().toISOString() };
  saveState(projectDir, s);
  const cardFile = updateCard(projectDir);
  appendLog(projectDir, `thumbnail: variant ${slot} chosen ("${v.words}")${cardFile ? ", in the publishing card" : ""}`);
  return { ...stateView({ projectDir, identityDir }), cardFile };
}
