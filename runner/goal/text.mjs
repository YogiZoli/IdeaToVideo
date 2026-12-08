// goal/text.mjs: the Identity's goal as words, with no file and no Node module (DECISIONS 207),
// so the browser mock (scripts/ui-mock) runs the same code as the app. goal/index.mjs adds the
// file, the schema check and the move of the old Settings fields.
//
// A goal: { kind, name, url, gets, keyword }. kind: lead-magnet, offer, affiliate, subscribe.
// name: in the user's words, as said after "Get" ("the free GoHighLevel starter checklist").
// gets: one sentence on what the viewer gets. keyword: one of the 15 comment keywords, optional.

import { keywordInfo } from "../cta/catalog.mjs";

export const GOAL_SCHEMA = "identity-goal/1";
export const NAME_MAX = 160;
export const GETS_MAX = 400;

// The kinds, in the words the Goal page shows. `verb` starts the pinned comment's first line.
export const KINDS = {
  "lead-magnet": { label: "Free lead magnet", hint: "Something free, like a checklist or a guide, often for an email address.", verb: "Get" },
  offer: { label: "Paid offer", hint: "Your own course, product or service.", verb: "Get" },
  affiliate: { label: "Affiliate link", hint: "Someone else's product. You may earn a commission, and the video says so.", verb: "Check out" },
  subscribe: { label: "Just subscribe", hint: "Nothing to sell yet: viewers subscribe to the channel.", verb: "Subscribe" },
};
export const KIND_IDS = Object.keys(KINDS);
export const AFFILIATE_LINE = "Affiliate link: I may earn a commission.";
export const SOURCES = ["you", "wizard", "settings", "cta"];

const clean = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
export const cleanUrl = (s) => {
  const u = String(s ?? "").trim();
  return /^https?:\/\/\S+$/i.test(u) ? u.slice(0, 1000) : "";
};

// Everything a goal may say, cleaned; throws one readable sentence. A goal needs a link, except
// "Just subscribe" (the channel's address is used when it has none).
export function cleanGoal(input) {
  if (!input || typeof input !== "object") throw new Error("The goal is not an object.");
  const kind = KIND_IDS.includes(input.kind) ? input.kind : null;
  if (!kind) throw new Error(`Pick what the goal is: ${KIND_IDS.map((k) => KINDS[k].label).join(", ")}.`);
  const url = cleanUrl(input.url);
  if (String(input.url ?? "").trim() && !url) throw new Error("The link must start with https:// (or http://).");
  if (kind !== "subscribe" && !url) throw new Error("Add the link a viewer should open.");
  let keyword = null;
  if (kind !== "subscribe" && String(input.keyword ?? "").trim()) {
    const info = keywordInfo(input.keyword);
    if (!info) throw new Error(`Unknown comment keyword: ${input.keyword}. Pick one of the 15.`);
    keyword = info.keyword;
  }
  return {
    schema: GOAL_SCHEMA,
    kind,
    name: clean(input.name, NAME_MAX),
    url: url || null,
    gets: clean(input.gets, GETS_MAX),
    keyword,
    ...(SOURCES.includes(input.source) ? { source: input.source } : {}),
    ...(input.updatedAt ? { updatedAt: String(input.updatedAt).slice(0, 40) } : {}),
  };
}

// The old Settings fields as a goal: the landing page and "What viewers get there". The kind was
// never asked; the field was "A page where viewers get your free offer", so a lead magnet.
export function legacyGoal(channel = {}) {
  const url = cleanUrl(channel?.landingUrl);
  if (!url) return null;
  return cleanGoal({ kind: "lead-magnet", name: clean(channel?.ctaText, NAME_MAX), url, gets: "", source: "settings" });
}
export const hasLegacy = (channel = {}) => !!cleanUrl(channel?.landingUrl) || !!clean(channel?.ctaText, 10);

// ---- what fills the Goal page by itself --------------------------------------------------
// From what already exists: the YouTube Channel wizard's links (gift, course, site), the old
// Settings fields, and the offers written for the comment calls. Each is a whole goal to take.
export function suggestions({ wizardAnswers = {}, channel = {}, cta = null } = {}) {
  const out = [];
  const add = (label, goal) => {
    try {
      const g = cleanGoal(goal);
      if (!out.some((s) => s.goal.url === g.url && s.goal.name === g.name && s.goal.kind === g.kind)) out.push({ label, goal: g });
    } catch {
      // not a whole goal (no link): not offered
    }
  };
  const a = wizardAnswers ?? {};
  // the wizard keeps a link as typed; like the wizard, a missing https:// is added
  const typed = (v) => cleanUrl(/^[a-z][a-z0-9+.-]*:/i.test(String(v ?? "").trim()) ? v : `https://${String(v ?? "").trim()}`);
  if (typed(a.gift)) add("Your free gift, from the YouTube Channel wizard", { kind: "lead-magnet", name: "my free gift", url: typed(a.gift), gets: "", source: "wizard" });
  if (typed(a.course)) add("Your course, from the YouTube Channel wizard", { kind: "offer", name: "my course", url: typed(a.course), gets: "", source: "wizard" });
  if (typed(a.site)) add("Your website, from the YouTube Channel wizard", { kind: "offer", name: "my website", url: typed(a.site), gets: "", source: "wizard" });
  const old = (() => {
    try {
      return legacyGoal(channel);
    } catch {
      return null;
    }
  })();
  if (old) add("Your landing page, from the old Settings", old);
  // A comment call's offer has no link: it gives the name and the keyword of a goal whose link
  // comes from above (the first suggestion with a link).
  const link = out[0]?.goal.url ?? null;
  for (const [keyword, offer] of Object.entries(cta?.offers ?? {})) {
    const info = keywordInfo(keyword);
    if (!info || !link) continue;
    add(`The offer of your comment call ${info.keyword}`, { kind: info.temperature === "cold" ? "lead-magnet" : "offer", name: clean(offer, NAME_MAX), url: link, gets: "", keyword: info.keyword, source: "cta" });
  }
  return out;
}

// ---- what a video says with it ------------------------------------------------------------
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const sentence = (s) => (s && !/[.!?]$/.test(s) ? `${s}.` : s);
const subscribeUrl = (goal, youtubeUrl) => goal.url || (cleanUrl(youtubeUrl) ? `${cleanUrl(youtubeUrl).replace(/\/+$/, "")}?sub_confirmation=1` : null);
const nameOf = (goal) => goal.name || (goal.kind === "subscribe" ? "the channel" : "it");

// The offer a comment call says, in the user's words: the goal's name, else what it gets.
export const callOffer = (goal) => goal.name || goal.gets || null;

// The comment calls of a video with its goal (cta/profile.mjs ctaPlan entries in, the same out).
// The end call is the goal's call: its keyword (when the goal has one) and its name as the offer.
// A goal with a keyword and no end call gets one at the end. Every other place whose keyword has
// no offer of its own says the goal too. "Just subscribe" changes no comment call: subscribing
// needs no reply. An end place whose segment (a recorded clip) says another keyword is said by
// the narrator instead, since the clip cannot say the goal's keyword.
export function goalCalls(plan, goal) {
  if (!goal || goal.kind === "subscribe") return plan;
  const offer = callOffer(goal);
  const info = goal.keyword ? keywordInfo(goal.keyword) : null;
  let out = plan.map((c) => (c.slot === "end" || c.offer ? c : { ...c, offer, fromGoal: true }));
  const end = out.find((c) => c.slot === "end");
  if (end) {
    out = out.map((c) => {
      if (c !== end) return c;
      const keyword = info?.keyword ?? c.keyword;
      const base = { ...c, keyword, temperature: info?.temperature ?? c.temperature, gets: info?.gets ?? c.gets, offer, fromGoal: true };
      return keyword === c.keyword ? base : { ...base, mode: "narrator", segment: null };
    });
  } else if (info) {
    out = [...out, { slot: "end", keyword: info.keyword, temperature: info.temperature, gets: info.gets, offer, mode: "narrator", segment: null, fromGoal: true }];
  }
  return out;
}

// The goal for the script's data block: what it is, never its link (the narration never says a
// link, CTA K10).
export const goalData = (goal) => (goal ? { kind: KINDS[goal.kind].label.toLowerCase(), name: goal.name || null, gets: goal.gets || null, ...(goal.keyword ? { keyword: goal.keyword } : {}) } : null);

// The first lines of the description: the goal and its link, the affiliate line when it is one.
export function descriptionLines(goal, { youtubeUrl = null } = {}) {
  if (!goal) return [];
  if (goal.kind === "subscribe") {
    const url = subscribeUrl(goal, youtubeUrl);
    return url ? [`Subscribe${goal.gets ? ` for ${goal.gets.replace(/[.!?]+$/, "").replace(/^./, (c) => c.toLowerCase())}` : ""}: ${url}`] : [];
  }
  const lines = [`${cap(nameOf(goal))}: ${goal.url}`];
  if (goal.kind === "affiliate") lines.push(AFFILIATE_LINE);
  return lines;
}

// The pinned comment, ready to paste: one or two lines, the goal and its link, the keyword when
// there is one; an affiliate link adds its one plain line.
export function pinnedComment(goal, { youtubeUrl = null } = {}) {
  if (!goal) return null;
  if (goal.kind === "subscribe") {
    const url = subscribeUrl(goal, youtubeUrl);
    const first = `Subscribe for more videos like this${url ? `: ${url}` : "."}`;
    return [first, sentence(goal.gets)].filter(Boolean).join("\n");
  }
  const first = `${KINDS[goal.kind].verb} ${nameOf(goal)}: ${goal.url}`;
  const second = [sentence(goal.gets), goal.keyword ? `Or comment ${goal.keyword} and I'll send you the link.` : ""].filter(Boolean).join(" ");
  return [first, second, goal.kind === "affiliate" ? AFFILIATE_LINE : ""].filter(Boolean).join("\n");
}

// comments.txt: what to reply to a keyword comment. Every keyword whose call said the goal gets
// the goal's link; the goal's own keyword always does.
export function replyLines(goal, calls = []) {
  if (!goal || goal.kind === "subscribe" || !goal.url) return [];
  const offer = callOffer(goal);
  const said = calls.filter((c) => c.fromGoal || (offer && (c.offer === offer || c.gets === offer)));
  const keys = [...new Set([...(goal.keyword ? [goal.keyword] : []), ...said.map((c) => c.keyword)])];
  return keys.map((k) => `Reply to ${k} with: ${goal.url}${goal.kind === "affiliate" ? ` (${AFFILIATE_LINE})` : ""}`);
}

// The card's goal block (video-publishing-card/1 `goal`).
export const cardGoal = (goal, from) => (goal ? { kind: goal.kind, name: goal.name || null, url: goal.url ?? null, gets: goal.gets || null, keyword: goal.keyword ?? null, from: from ?? null } : null);

// How a video says it, for the Goal page's preview.
export const goalPreview = (goal, youtubeUrl = null) => (goal ? { description: descriptionLines(goal, { youtubeUrl }).join("\n"), pinned: pinnedComment(goal, { youtubeUrl }) } : null);

// The Goal page's choices.
export const kindsForUi = () => KIND_IDS.map((id) => ({ id, ...KINDS[id] }));
