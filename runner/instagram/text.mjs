// instagram/text.mjs: the Instagram Trial Reel texts of a Short (Phase 11 item 4, DECISIONS 216),
// with no file and no Node module, so the browser mock (scripts/ui-mock) runs the same code as
// the app. instagram/index.mjs adds the files, the video's facts and the AI.
//
// The Short's MP4 is the Reel: nothing is rendered again. The app only prepares text to paste:
// nothing is posted to Instagram and nothing is sent to any comment to DM tool (no login, no API).
//
// One Instagram block per 9:16 video: the caption (the affiliate line first when the goal is an
// affiliate link, a hook, two to four short lines, the call "Comment KEYWORD and I'll send you
// ...", at most 5 hashtags), the comment keyword (the goal's, else a suggestion), the DM text the
// user's comment to DM tool sends, the ManyChat Bot Fields (plain values, they paste into any
// tool), a cover suggestion, the Trial Reel checklist and the warnings when the video breaks one
// of Instagram's limits. The AI writes only the words (parts); the code puts them together and
// keeps every limit, so a rule made answer has the same shape.

import { AFFILIATE_LINE } from "../goal/text.mjs";
import { keywordInfo } from "../cta/catalog.mjs";

export const INSTAGRAM_SCHEMA = "instagram-texts/1";

// Instagram's limits, as checked on 2026-12-08 (DECISIONS 216). The caption takes 2,200
// characters and shows about the first 125 above "more"; a post takes at most 5 hashtags.
// A Reel over 3 minutes is not shown to people who do not follow you, so a Trial Reel keeps
// to 3 minutes. Meta names no upload size for Reels in the app; 4 GB is its ads limit.
export const CAPTION_MAX = 2200;
export const FOLD = 125;
export const HASHTAGS_MAX = 5;
export const REACH_SECONDS = 180;
export const BYTES_MAX = 4 * 1024 ** 3;
const LINE_MAX = 150;

// The quiet lines of the card.
export const LONG_LINE = "Instagram takes 9:16 videos. Make a Short of this topic for Instagram.";
export const YOUTUBE_AI_LINE = 'YouTube asks you to mark realistic altered or synthetic content when you upload. An AI avatar counts: answer Yes under "Altered or synthetic content".';
export const CREATOR_LINE = "Use a Creator account: it is the simplest start for Trial Reels and comment to DM tools, and you can change it later.";
export const ACCOUNT_TYPES = [
  { id: "creator", label: "Creator (recommended)" },
  { id: "business", label: "Business" },
  { id: "personal", label: "Personal" },
];
export const ACCOUNT_IDS = ACCOUNT_TYPES.map((a) => a.id);

// The words the code says itself, per content language. The affiliate line is AFFILIATE_LINE
// (goal/text.mjs) in that language; a language not in the table gets the AI's translation, and
// with no AI the English one.
const WORDS = {
  en: { affiliate: AFFILIATE_LINE, call: (k, o) => `Comment ${k} and I'll send you ${o}.`, follow: "Follow for more.", here: "Here it is", link: "the link" },
  hu: { affiliate: "Affiliate link: jutalékot kaphatok utána.", call: (k, o) => `Írd be kommentbe: ${k}, és elküldöm neked: ${o}.`, follow: "Kövess a többiért.", here: "Tessék", link: "a linket" },
  de: { affiliate: "Affiliate-Link: Ich erhalte eventuell eine Provision.", call: (k, o) => `Kommentiere ${k} und ich schicke dir ${o}.`, follow: "Folge mir für mehr.", here: "Hier ist es", link: "den Link" },
  es: { affiliate: "Enlace de afiliado: puedo recibir una comisión.", call: (k, o) => `Comenta ${k} y te envío ${o}.`, follow: "Sígueme para más.", here: "Aquí lo tienes", link: "el enlace" },
  fr: { affiliate: "Lien affilié : je peux toucher une commission.", call: (k, o) => `Commente ${k} et je t'envoie ${o}.`, follow: "Abonne-toi pour la suite.", here: "Le voici", link: "le lien" },
  pt: { affiliate: "Link de afiliado: posso receber uma comissão.", call: (k, o) => `Comenta ${k} e eu te envio ${o}.`, follow: "Segue para mais.", here: "Aqui está", link: "o link" },
  it: { affiliate: "Link di affiliazione: potrei ricevere una commissione.", call: (k, o) => `Commenta ${k} e ti mando ${o}.`, follow: "Seguimi per altri.", here: "Eccolo", link: "il link" },
};
const langOf = (language) => String(language ?? "en").toLowerCase().split(/[-_]/)[0];
export const wordsFor = (language) => WORDS[langOf(language)] ?? WORDS.en;
export const knowsLanguage = (language) => !!WORDS[langOf(language)];
export const affiliateLineFor = (language, aiLine = null) => (knowsLanguage(language) ? wordsFor(language).affiliate : clean(aiLine, LINE_MAX) || AFFILIATE_LINE);

const clean = (s, max = LINE_MAX) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const stripEnd = (s) => String(s ?? "").replace(/[.!?]+$/, "");
const lower1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

// ---- the keyword ------------------------------------------------------------------------------
// The goal's keyword (the Identity's, or the video's own). A goal without one gets a suggestion:
// the keyword the script's end call said, else one by the goal's kind. "Just subscribe" and no
// goal at all ask for no keyword: nothing is sent.
const BY_KIND = { "lead-magnet": "GUIDE", offer: "COURSE", affiliate: "START" };
export function keywordFor(goal, { endKeyword = null } = {}) {
  if (!goal || goal.kind === "subscribe") return { keyword: null, suggested: false };
  if (goal.keyword) return { keyword: goal.keyword, suggested: false };
  const fromCall = keywordInfo(endKeyword)?.keyword ?? null;
  return { keyword: fromCall ?? BY_KIND[goal.kind] ?? "GUIDE", suggested: true };
}

// What the call promises, in the user's words: the goal's name, else what the keyword gets.
export const offerOf = (goal, keyword, language = "en") => clean(goal?.name, 160) || keywordInfo(keyword)?.gets || wordsFor(language).link;

// ---- hashtags ---------------------------------------------------------------------------------
// One word each (letters, marks for Khmer and others, digits), no duplicates, at most 5.
export function cleanHashtags(list) {
  const out = [];
  for (const raw of list ?? []) {
    const t = String(raw).replace(/^#+/, "").replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
    if (t.length < 2 || out.some((x) => x.toLowerCase() === `#${t}`.toLowerCase())) continue;
    out.push(`#${t}`);
    if (out.length === HASHTAGS_MAX) break;
  }
  return out;
}

// ---- the parts with no AI ---------------------------------------------------------------------
// The hook is the video's first sentence (it is the hook of the Short); the lines are the
// summary's sentences; the hashtags are the packaging's tags; the cover words the title.
const sentencesOf = (s) => String(s ?? "").replace(/\s+/g, " ").split(/(?<=[.!?។।。؟])\s+/).map((x) => x.trim()).filter(Boolean);
export function ruleParts({ title = "", summary = "", tags = [], firstSentence = "" } = {}) {
  const hook = clean(firstSentence) || clean(title);
  const lines = sentencesOf(summary).filter((s) => s !== hook).map((s) => clean(s)).slice(0, 3);
  if (lines.length < 2 && title && clean(title) !== hook) lines.unshift(clean(title));
  return { hook, lines: lines.slice(0, 4), callLine: null, hashtags: cleanHashtags(tags), coverWords: coverWordsOf(title || hook), dmIntro: null, affiliateLine: null };
}
export const coverWordsOf = (s) => stripEnd(clean(s)).split(" ").filter(Boolean).slice(0, 6).join(" ");

// ---- putting it together -----------------------------------------------------------------------
// parts: { hook, lines, callLine, hashtags, coverWords, dmIntro, affiliateLine } from the AI or
// ruleParts. ctx: { goal, keyword, suggested, language, firstSentence: {start, end}, seconds,
// bytes, width, height, ai: { avatar, voice }, file, written }.
export function composeInstagram(parts, ctx = {}) {
  const { goal = null, language = "en", ai = {} } = ctx;
  const words = wordsFor(language);
  const { keyword, suggested } = ctx.keyword !== undefined ? { keyword: ctx.keyword, suggested: !!ctx.suggested } : keywordFor(goal);
  const affiliate = goal?.kind === "affiliate" ? affiliateLineFor(language, parts.affiliateLine) : null;
  const offer = offerOf(goal, keyword, language);
  // the call: the AI's, only when it says the keyword as it is; else the code's
  const aiCall = clean(parts.callLine, 200);
  const call = keyword ? (aiCall && aiCall.includes(keyword) ? aiCall : words.call(keyword, offer)) : words.follow;
  const hashtags = cleanHashtags(parts.hashtags);
  const hook = clean(parts.hook) || clean(ctx.title) || "";
  let lines = (parts.lines ?? []).map((l) => clean(l)).filter(Boolean).slice(0, 4);
  const build = () => [affiliate, hook, lines.join("\n"), call, hashtags.join(" ")].filter(Boolean).join("\n\n");
  let caption = build();
  while (caption.length > CAPTION_MAX && lines.length) {
    lines = lines.slice(0, -1);
    caption = build();
  }
  caption = caption.slice(0, CAPTION_MAX);
  const dmText = dmTextOf(goal, { language, intro: parts.dmIntro, affiliate });
  const botFields = keyword && dmText ? [
    { field: "keyword", value: keyword },
    { field: "link", value: goal?.url ?? "" },
    { field: "dm_text", value: dmText },
    { field: "offer_name", value: clean(goal?.name, 160) || offer },
  ] : [];
  const cover = coverOf(ctx.firstSentence, parts.coverWords || coverWordsOf(ctx.title || hook));
  const aiMade = !!(ai.avatar || ai.voice);
  return {
    schema: INSTAGRAM_SCHEMA,
    format: "short",
    written: ctx.written ?? "rules",
    language: langOf(language),
    file: ctx.file ?? null,
    caption,
    aboveFold: caption.slice(0, FOLD),
    hashtags,
    keyword,
    keywordSuggested: !!(keyword && suggested),
    dmText,
    botFields,
    cover,
    ai: { avatar: !!ai.avatar, voice: !!ai.voice },
    checklist: checklistOf({ keyword, cover, aiMade }),
    warnings: warningsOf(ctx),
    goal: goal ? { kind: goal.kind, name: goal.name || null, url: goal.url ?? null } : null,
  };
}

// The message the comment to DM tool sends: the goal's name and link, plain text that pastes
// into any tool; the affiliate line too when the goal is one.
export function dmTextOf(goal, { language = "en", intro = null, affiliate = null } = {}) {
  if (!goal || goal.kind === "subscribe" || !goal.url) return null;
  const words = wordsFor(language);
  const head = clean(intro, 200) || `${words.here}${goal.name ? `, ${stripEnd(goal.name)}` : ""}:`;
  const gets = clean(goal.gets, 300);
  return [head, goal.url, gets, affiliate ?? (goal.kind === "affiliate" ? affiliateLineFor(language) : null)].filter(Boolean).join("\n");
}

// The cover: a moment inside the first sentence (the hook's screen), and the words to put on it.
export function coverOf(first, words) {
  const s = Number(first?.start ?? 0);
  const e = Number(first?.end ?? 0);
  const at = e > s ? Math.max(0.5, Math.min(e - 0.2, (s + e) / 2)) : 1;
  return { second: Math.round(at * 10) / 10, words: clean(words, 60) };
}
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

// "Post it as a Trial Reel", in steps.
export function checklistOf({ keyword = null, cover = null, aiMade = true } = {}) {
  return [
    "Upload the same MP4 as a new Reel in the Instagram app.",
    "Turn on Trial, so it is shown to people who do not follow you yet.",
    `Paste the caption.${cover ? ` Pick the cover at ${clock(cover.second)}.` : ""}`,
    aiMade ? 'Turn on the AI label (Advanced settings, "Add AI label"): this video has an AI avatar or an AI voice. It is a label, not a ban.' : "No AI label is needed: no AI avatar and no AI voice.",
    keyword ? `Once per keyword: in your comment to DM tool (ManyChat or GoHighLevel, for example) send the DM text to everyone who comments ${keyword}. The Bot Fields below fill it in.` : "Set a goal on Identity, Goal to ask for a comment keyword.",
  ];
}

// One plain line per limit the video breaks. The render is never changed for it.
export function warningsOf({ seconds = 0, bytes = 0, width = 1080, height = 1920 } = {}) {
  const out = [];
  if (seconds > REACH_SECONDS) out.push(`This video is ${Math.round(seconds)} s long. Instagram shows Reels over 3 minutes only to your followers, so a Trial Reel needs a Short of 3 minutes or less.`);
  if (bytes > BYTES_MAX) out.push(`This file is ${(bytes / 1024 ** 3).toFixed(1)} GB. Instagram takes up to about 4 GB: render it again in Standard quality.`);
  if (width && height && Math.abs(width / height - 9 / 16) > 0.02) out.push(`This video is ${width}x${height}, not 9:16. Instagram crops it: make it as a Short.`);
  return out;
}

// What a 16:9 video gets instead of the block.
export const longView = () => ({ schema: INSTAGRAM_SCHEMA, format: "long", note: LONG_LINE });

// The saved text file (video-<stamp>.instagram.txt), for people.
export function instagramText(ig) {
  if (!ig || ig.format !== "short") return `${LONG_LINE}\n`;
  const out = ["Instagram Trial Reel", `The same MP4: ${ig.file ?? "the Short of this video"}. Nothing is posted by the app.`, "", "Caption", "", ig.caption, ""];
  out.push(ig.keyword ? `Comment keyword: ${ig.keyword}${ig.keywordSuggested ? " (a suggestion: set your own on Identity, Goal)" : ""}` : "Comment keyword: none (this goal asks for no keyword)", "");
  if (ig.dmText) out.push("DM text (what your comment to DM tool sends)", "", ig.dmText, "");
  if (ig.botFields?.length) out.push("ManyChat Bot Fields (plain values, they paste into GoHighLevel or any other tool too)", "", ...ig.botFields.map((f) => `${f.field}: ${f.value.replace(/\n/g, " / ")}`), "");
  if (ig.cover) out.push(`Cover: at ${clock(ig.cover.second)}, words on it: ${ig.cover.words}`, "");
  out.push("Post it as a Trial Reel", "", ...ig.checklist.map((c, i) => `${i + 1}. ${c}`));
  if (ig.warnings?.length) out.push("", "Warnings", "", ...ig.warnings);
  return out.join("\n") + "\n";
}

// The Identity's Instagram settings: the handle and the account type. The keyword and its DM come
// from the Goal, never from here.
export function cleanSettings(input = {}) {
  const handle = String(input?.handle ?? "").trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
  if (handle && !/^[A-Za-z0-9._]{1,30}$/.test(handle)) throw new Error("An Instagram handle has only letters, numbers, dots and underscores, at most 30.");
  const accountType = ACCOUNT_IDS.includes(input?.accountType) ? input.accountType : "creator";
  return { handle: handle || null, accountType };
}
