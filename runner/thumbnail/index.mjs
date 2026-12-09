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
// Make: one text call through the user's AI chain writes the words and picture
// ideas (ideas.mjs), one picture call per variant draws the picture with the
// chosen model (models.mjs: OpenRouter, Kie AI or Gemini, DECISIONS 214), and
// the app puts the words on it (compose.mjs). With the free maker, or when the
// paid model stops, the thumbnail is made by code (compose.mjs freeHtml). The price is shown before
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
import { modelOf, modelChoices, DEFAULT_MODEL, MODELS, pictureUsd } from "./models.mjs";
import { writeIdeas, testIdeas, ruleIdeas, estimateIdeas, wordsIssue, cleanWords, countWords, MAX_WORDS, strongWords } from "./ideas.mjs";
import * as gemini from "./gemini-image.mjs";
import * as openrouter from "./openrouter-image.mjs";
import * as kie from "./kie-image.mjs";
import { compose, WIDTH, HEIGHT } from "./compose.mjs";
import { photoCutout } from "./cutout.mjs";
import { findIcon, loadFamily, FAMILIES } from "../icons/index.mjs";
import { thumbnailBlock, STATE, CHOSEN } from "./card.mjs";

export const SCHEMA = "thumbnail/1";
export const VARIANTS = 3;
export const MAX_PHOTOS = 3;
const PHOTO_EXTS = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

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
  // DECISIONS 214: Gemini is no longer the default. A video that never made a Gemini picture moves
  // to the new default; one made with Gemini keeps its choice.
  const madeWith = new Set(s.variants.map((x) => x.model));
  const fresh = !MODELS[s.model] || (MODELS[s.model].service === "gemini" && !madeWith.has(s.model)) ? { model: DEFAULT_MODEL } : {};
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
    "A video thumbnail picture, 16:9, bold and simple, high contrast, saturated colours, sharp focus, bright light on the subject.",
    // a full stop, so the next line starts a sentence of its own (the name check reads capitals)
    `What it shows: ${String(idea.picture).trim().replace(/[.!?]*$/, ".")}`,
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
  const photos = withFace ? Math.min(photosOf(identityDir).length, m.maxRefs ?? MAX_PHOTOS) : 0;
  const ideas = estimateIdeas({ title: titleOf(projectDir), hook: hookOf(projectDir), audience: audienceOf(identityDir), language: loadProject(projectDir).language, count: n });
  const images = n * pictureUsd(m, photos);
  const e = { usd: Math.round((ideas.usd + images) * 100) / 100, low: Math.round((ideas.low + images) * 100) / 100, high: Math.round((ideas.high + images * 1.1) * 100) / 100, guess: false, images: n, model: m.id, service: m.service };
  return { ...e, text: usdText(e) };
}

// ---- make -------------------------------------------------------------------------------

// The test maker's picture: ffmpeg's test pattern, plainly not a real one.
async function testPicture(out, env) {
  await ffmpeg(["-f", "lavfi", "-i", "testsrc2=size=1376x768:rate=1", "-frames:v", "1", out], env);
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

/** How long one thumbnail job waits in all for a busy or rate-limited picture model, in seconds. */
export const JOB_WAIT_SECONDS = 60;

// The services' names in a sentence.
const SERVICE_LABEL = { openrouter: "OpenRouter", kie: "Kie AI", gemini: "Gemini" };
// The license ledger's source and terms for each service (assets/license.mjs).
const LEDGER = { openrouter: { source: "openrouter", license: "openrouter-terms" }, kie: { source: "kie", license: "kie-terms" }, gemini: { source: "gemini", license: "gemini-terms" } };

// One paid picture with the model's own service. -> { bytes, costUsd }
async function paidPicture({ m, apiKey, fetchImpl, prompt, refs, sleep, budget, onRetry }) {
  if (m.service === "openrouter") return openrouter.makePicture({ apiKey, fetchImpl, model: m.remote, prompt, refs, sleep, budget, onRetry });
  if (m.service === "kie") return kie.makePicture({ apiKey, fetchImpl, model: m, prompt, refs, sleep });
  const bytes = await gemini.makePicture({ apiKey, fetchImpl, model: m.id, prompt, refs, sleep, budget, onRetry });
  return { bytes, costUsd: null };
}

/** The icon of the library that fits an idea best (`family/name`), or null. Never a brand. */
export function iconFor(idea, title, env = process.env) {
  for (const q of [idea?.icon, strongWords(title).join(" "), "idea"]) {
    const ic = q ? findIcon(q, { env }) : null;
    if (ic) return ic;
  }
  return null;
}
const iconByKey = (key, env) => {
  const [family, name] = String(key ?? "").split("/");
  const fam = FAMILIES.includes(family) ? loadFamily(family, { env }) : null;
  const ic = fam?.icons?.[name];
  return ic ? { family, name, d: ic.d } : null;
};

export async function make({ projectDir, identityDir, apiKey, withFace = false, model = DEFAULT_MODEL, slots = null, env = process.env, fetchImpl = fetch, sleep, onProgress = () => {}, parts = {}, keys }) {
  // `parts`: the browser, ffmpeg and person model steps, swapped only by a test
  const toJpeg = parts.compose ?? compose;
  const cutOut = parts.cutout ?? photoCutout;
  const m = modelOf(model);
  const paid = !m.test && !m.free;
  const want = (slots ?? [1, 2, 3]).filter((n) => Number.isInteger(n) && n >= 1 && n <= VARIANTS);
  if (!want.length) throw new Error("No variant to make.");
  const photos = withFace ? photosOf(identityDir) : [];
  if (withFace && !photos.length) throw new Error("Add a profile photo first (Identity, Thumbnail), or switch to No face.");
  const title = titleOf(projectDir);
  if (!title) throw new Error("The video has no YouTube title yet. Choose one on the Script tab.");
  if (paid && !apiKey) throw new Error(`No ${SERVICE_LABEL[m.service]} key is saved. Add it in Settings, Connections, or pick another picture model.`);
  const language = loadProject(projectDir).language ?? "en";
  const { card } = loadCard(identityDir);
  const hook = hookOf(projectDir);
  const audience = audienceOf(identityDir);
  const chain = keys ? { keys } : {};

  // the words: the user's AI chain (DECISIONS 214); when no AI answers, the title's strong words
  onProgress({ step: "ideas" });
  let ideas;
  let wordsNote = null;
  if (m.test) ideas = testIdeas({ title, count: want.length });
  else {
    try {
      ideas = await writeIdeas({ fetchImpl, title, hook, audience, language, count: want.length, onProgress, ...chain });
    } catch (e) {
      ideas = ruleIdeas({ title, count: want.length });
      wordsNote = "No AI answered for the words, so they come from the title's strongest words. Change them under each picture for free.";
      appendLog(projectDir, `thumbnail: the words were made by rule (${String(e?.message ?? e).slice(0, 200)})`);
    }
  }

  let s = loadState(projectDir);
  keepOld(projectDir, s, want);
  s = { ...s, withFace, model: m.id, variants: s.variants.filter((v) => !want.includes(v.slot)) };
  saveState(projectDir, s);
  const sent = photos.slice(0, m.maxRefs ?? MAX_PHOTOS);
  const refs = paid ? sent.map((p) => ({ mime: p.mime, data: fs.readFileSync(p.file).toString("base64") })) : [];
  const perImage = paid ? pictureUsd(m, refs.length) : 0;
  const errors = [];
  let spent = paid ? estimateIdeas({ title, hook, audience, language, count: want.length, ...chain }).usd : 0; // the words
  // the whole job waits at most about a minute for a busy or rate-limited model (DECISIONS 206)
  const budget = { seconds: JOB_WAIT_SECONDS };
  // no credit, a used-up quota, a model that stays busy, or no answer: no more paid calls in this
  // job, the rest is made by code, and each such picture says so (DECISIONS 214)
  let stopped = null;
  // the cut-out photo for the pictures made by code, made once per job
  let cutout;
  const cutoutOnce = async () => {
    if (cutout !== undefined) return cutout;
    cutout = null;
    if (!withFace || !photos.length) return cutout;
    try {
      onProgress({ step: "cutout" });
      cutout = await cutOut({ photo: photos[0].file, env });
    } catch (e) {
      appendLog(projectDir, `thumbnail: the photo could not be cut out (${String(e?.message ?? e).slice(0, 200)}); made without it`);
    }
    return cutout;
  };
  for (const [i, slot] of want.entries()) {
    const idea = ideas[i];
    const label = `Picture ${i + 1} of ${want.length}`;
    onProgress({ step: "picture", n: i + 1, of: want.length, maker: stopped || !paid ? (m.test ? "test" : "code") : SERVICE_LABEL[m.service], ...(stopped ? { free: true } : {}) });
    const pictureFile = path.join(dirOf(projectDir), `v${slot}-picture.jpg`);
    let free = m.free || (paid && !!stopped);
    let cost = 0;
    const prompt = paid ? picturePrompt({ idea, colors: card.colors, withFace, photoCount: refs.length }) : null;
    try {
      if (m.test) await testPicture(pictureFile, env);
      else if (!free) {
        try {
          const r = await paidPicture({ m, apiKey, fetchImpl, prompt, refs, sleep, budget, onRetry: (x) => onProgress({ step: "retry", n: i + 1, of: want.length, ...x, message: `${label}: ${x.message}` }) });
          fs.writeFileSync(pictureFile, r.bytes);
          cost = r.costUsd ?? perImage;
        } catch (e) {
          if (!e?.quota && !e?.transient && !e?.stop) throw e;
          stopped = e;
          onProgress({ step: "stopped", n: i + 1, of: want.length, quota: !!e.quota, detail: e.detail ?? "", message: `${label}: ${e.message}` });
          appendLog(projectDir, `thumbnail: ${SERVICE_LABEL[m.service]} stopped at picture ${i + 1} (${e.quota ? "no credit or quota" : e.stop ? "no answer" : `HTTP ${e.status ?? "network"}`}${e.detail ? `, ${e.detail}` : ""}); the rest made by code`);
          free = true;
        }
      }
      if (paid && !free) {
        spent = r2(spent + cost);
        // every outside asset is in the ledger; a problem with the ledger never loses a paid picture
        try {
          logAsset(projectDir, { file: rel(projectDir, pictureFile), title: "Thumbnail picture", ...LEDGER[m.service], author: "AI generated", model: m.remote ?? m.id, prompt, costUsd: cost, date: new Date().toISOString().slice(0, 10) });
        } catch (e) {
          appendLog(projectDir, `thumbnail: not in the license ledger, ${e.message}`);
        }
      }
      onProgress({ step: "compose", n: i + 1, of: want.length });
      const file = path.join(dirOf(projectDir), `v${slot}.jpg`);
      let c;
      let made;
      if (free) {
        const person = await cutoutOnce();
        const icon = person ? null : iconFor(idea, title, env);
        if (fs.existsSync(pictureFile)) fs.rmSync(pictureFile, { force: true });
        c = await toJpeg({ identityDir, words: idea.words, accent: idea.accent, out: file, language, env, layout: "free", cutout: person, icon, slot });
        made = { layout: "free", pictureFile: null, icon: icon ? `${icon.family}/${icon.name}` : null, cutout: !!person, withFace: !!person, model: "brand", picture: "Made by code" };
      } else {
        c = await toJpeg({ identityDir, picture: pictureFile, words: idea.words, accent: idea.accent, out: file, language, env });
        made = { layout: "picture", pictureFile: rel(projectDir, pictureFile), withFace: withFace && !m.test, model: m.id, picture: idea.picture };
      }
      const fallback = free && paid ? { from: m.id, label: m.label, why: stopped.message } : null;
      s.variants.push({ slot, words: idea.words, accent: idea.accent, ...made, file: rel(projectDir, file), bytes: c.bytes, textRatio: c.textRatio, accentRatio: c.accentRatio, test: !!m.test, costUsd: free ? 0 : cost, fallback, at: new Date().toISOString() });
    } catch (e) {
      errors.push({ slot, message: String(e.message) });
    }
    s.variants.sort((a, b) => a.slot - b.slot);
    saveState(projectDir, s);
  }
  s = { ...s, spentUsd: r2((s.spentUsd ?? 0) + spent), history: [...(s.history ?? []), { at: new Date().toISOString(), model: m.id, withFace, slots: want, usd: spent, failed: errors.map((e) => e.slot), stopped: stopped ? stopped.message : null }] };
  saveState(projectDir, s);
  appendLog(projectDir, `thumbnail: ${want.length - errors.length} of ${want.length} made with ${m.id}${withFace ? ", with face" : ""}, about $${spent.toFixed(2)}${errors.length ? `; failed: ${errors.map((e) => `${e.slot} (${e.message})`).join("; ")}` : ""}`);
  if (errors.length === want.length) throw new Error(stopped ? stopped.message : errors[0].message);
  // the sentence on the Thumbnail page: why the paid model stopped and what was made instead
  const made = want.length - errors.length;
  const note = stopped ? `${stopped.message} ${made === 1 ? "This thumbnail was" : "These thumbnails were"} made free instead, drawn by code in your Brand's colours. Each one says so, with a button to try ${m.label} again.` : null;
  return { ...stateView({ projectDir, identityDir }), errors, spent, note, wordsNote };
}

// "Edit words": the same picture, new words. Free.
export async function setWords({ projectDir, identityDir, slot, words, accent = null, env = process.env, parts = {} }) {
  const issue = wordsIssue(words);
  if (issue) throw new Error(`The words do not fit: ${issue}.`);
  const s = loadState(projectDir);
  const v = s.variants.find((x) => x.slot === slot);
  if (!v) throw new Error("That variant does not exist.");
  const w = cleanWords(words);
  const n = countWords(w);
  const a = Number.isInteger(accent) && accent >= 0 && accent < n ? accent : Math.min(v.accent ?? n - 1, n - 1);
  const language = loadProject(projectDir).language ?? "en";
  const toJpeg = parts.compose ?? compose;
  let c;
  if (v.layout === "free") {
    const photo = v.cutout ? photosOf(identityDir)[0] : null;
    let person = null;
    if (photo) person = await (parts.cutout ?? photoCutout)({ photo: photo.file, env }).catch(() => null);
    c = await toJpeg({ identityDir, words: w, accent: a, out: abs(projectDir, v.file), language, env, layout: "free", cutout: person, icon: person ? null : iconByKey(v.icon, env), slot: v.slot });
  } else {
    c = await toJpeg({ identityDir, picture: abs(projectDir, v.pictureFile), words: w, accent: a, out: abs(projectDir, v.file), language, env });
  }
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
