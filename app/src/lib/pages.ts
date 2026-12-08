// pages.ts: the top menu and its pages. The order of 2026-12-07 (Phase 11 item 1, DECISIONS 202):
// the menu says what the user does each day, not how the app was built. Today first (the code
// still calls it "home"), then what is set up once per Identity, then the rest. One row, two
// levels at most (menu, page), never a third. Nothing waits behind a switch (DECISIONS 168).
// `scope` says what a page edits: the App (every Identity on this computer) or the active
// Identity (docs/identity.md 2). Settings, Connections and Footage keep their parts in the left
// column (SUB_PAGES). Every old page id still lands somewhere: PLACES at the bottom.
// Pure data, no Tauri imports, so the Node tests can load it.

import type { StepId } from "./steps";

// RecCut is built from this same source (DECISIONS 184): VITE_ITV_APP=editor at
// build time. In Node (the tests) there is no import.meta.env, so it is IdeaToVideo.
export const EDITOR: boolean = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ITV_APP === "editor";

export type MenuId = "home" | "videos" | "edit" | "playlist" | "publishing" | "wizards" | "identity" | "settings";
export type PageMenu = "playlist" | "publishing" | "wizards" | "identity" | "settings";
export type PageId =
  | "research" | "planner" | "courses"
  | "thumbnail" | "pdt"
  | "look" | "motion" | "scenes"
  | "recipe" | "goal" | "channel" | "voice" | "footage" | "identity"
  | "photos"
  | "health" | "connections" | "transfer" | "folders" | "backup" | "plan" | "legal";
export type Scope = "app" | "identity";

export type SettingsPage = { id: PageId; title: string; menu: PageMenu; scope: Scope; steps: StepId[] };

// `lines`: a long title drawn on several lines, so the whole menu fits on one row (DECISIONS 175).
// `drop`: the menu opens as a short list of its pages under it (Identity, DECISIONS 202).
type Menu = { id: MenuId; title: string; lines?: string[]; drop?: boolean };
const MAIN_MENUS: Menu[] = [
  { id: "home", title: "Today" },
  { id: "identity", title: "Identity", drop: true },
  { id: "wizards", title: "Wizards" },
  { id: "playlist", title: "Playlist" },
  { id: "videos", title: "ONE Video" },
  { id: "publishing", title: "Publishing" },
  // editing a recording is its own app now, RecCut (DECISIONS 184)
  { id: "settings", title: "Settings" },
];

const MAIN_PAGES: SettingsPage[] = [
  // the active Identity, set up once: how its videos are made, its channel, its voice, its clips
  // the recipe, with the comment calls and the words its scripts use (DECISIONS 202)
  { id: "recipe", title: "Recipe", menu: "identity", scope: "identity", steps: [] },
  // what every video of this Identity asks the viewer to do, in goal.json (DECISIONS 207)
  { id: "goal", title: "Goal", menu: "identity", scope: "identity", steps: [] },
  // the YouTube Brand Channel Wizard (DECISIONS 174) and the channel's own fields, on one page
  { id: "channel", title: "YouTube Channel", menu: "identity", scope: "identity", steps: ["audience", "brandVoice", "profile", "youtube", "language"] },
  { id: "voice", title: "Voice and avatar", menu: "identity", scope: "identity", steps: ["narrator", "heygen"] },
  // your own clips as B-roll (DECISIONS 82)
  { id: "footage", title: "Footage", menu: "identity", scope: "identity", steps: [] },
  { id: "identity", title: "Manage Identity", menu: "identity", scope: "identity", steps: ["name"] },
  // the look of every video of this Identity: exactly three wizards (DECISIONS 202)
  // the setup's Brand step lives here, but the page shows the Brand wizard
  // instead of its fields (docs/wizards/brand.md 5)
  { id: "look", title: "Design", menu: "wizards", scope: "identity", steps: ["brand"] },
  // the Motion wizard's profile (docs/wizards/motion.md 6)
  { id: "motion", title: "Motion", menu: "wizards", scope: "identity", steps: [] },
  // block packs: scene types someone designed (DECISIONS 107)
  { id: "scenes", title: "Scenes", menu: "wizards", scope: "identity", steps: [] },
  // the whole channel's plan, never one video. Keywords first, the planner reads what they found (DECISIONS 175)
  // `vidiq`: the setup step of its key. The page itself does not show it, the key is on Connections
  { id: "research", title: "Keyword Research", menu: "playlist", scope: "identity", steps: ["vidiq"] },
  // one evergreen playlist from keyword research (DECISIONS 127)
  { id: "planner", title: "Playlist Planner", menu: "playlist", scope: "identity", steps: [] },
  // a course or playlist as one prepared video per entry (DECISIONS 121)
  { id: "courses", title: "Create Playlist File", menu: "playlist", scope: "identity", steps: [] },
  // after the video: its thumbnail and the way to the publishing app
  { id: "thumbnail", title: "Thumbnail", menu: "publishing", scope: "identity", steps: [] },
  { id: "pdt", title: "PDT Connection", menu: "publishing", scope: "app", steps: [] },
  // the whole app
  // keys, models, ffmpeg, disk, internet: OK or what to fix (docs/AUDIT_REPORT.md)
  { id: "health", title: "Health check", menu: "settings", scope: "app", steps: [] },
  // every key, App and Identity (D3)
  { id: "connections", title: "Connections", menu: "settings", scope: "app", steps: ["ai"] },
  // the files that go in or out (D4)
  { id: "transfer", title: "Import & Export", menu: "settings", scope: "app", steps: [] },
  { id: "folders", title: "Folders", menu: "settings", scope: "app", steps: [] },
  { id: "backup", title: "Backup", menu: "settings", scope: "app", steps: [] },
  { id: "plan", title: "Account Plan", menu: "settings", scope: "app", steps: [] },
  { id: "legal", title: "Legal", menu: "settings", scope: "app", steps: [] },
];

// RecCut's short menu (Zoltan, 2026-11-09, DECISIONS 184): Home, Identity,
// Publishing, Settings. Nothing else.
const EDITOR_MENUS: Menu[] = [
  { id: "home", title: "Home" },
  { id: "identity", title: "Identity" },
  { id: "publishing", title: "Publishing" },
  { id: "settings", title: "Settings" },
];
const EDITOR_PAGES: SettingsPage[] = [
  { id: "footage", title: "Footage", menu: "identity", scope: "identity", steps: [] },
  { id: "photos", title: "Thumbnail photos", menu: "identity", scope: "identity", steps: [] },
  { id: "thumbnail", title: "Thumbnail", menu: "publishing", scope: "identity", steps: [] },
  { id: "pdt", title: "PDT Connection", menu: "publishing", scope: "app", steps: [] },
  { id: "connections", title: "Connections", menu: "settings", scope: "app", steps: ["ai"] },
  { id: "health", title: "Health check", menu: "settings", scope: "app", steps: [] },
  { id: "backup", title: "Backup", menu: "settings", scope: "app", steps: [] },
  { id: "transfer", title: "Import & Export", menu: "settings", scope: "app", steps: [] },
  { id: "legal", title: "Legal", menu: "settings", scope: "app", steps: [] },
];

export const menusFor = (editor: boolean) => (editor ? EDITOR_MENUS : MAIN_MENUS);
export const pagesFor = (editor: boolean) => (editor ? EDITOR_PAGES : MAIN_PAGES);
export const MENUS = menusFor(EDITOR);
export const SETTINGS_PAGES: SettingsPage[] = pagesFor(EDITOR);

/** A big page's parts, one on screen at a time. `page`: this link opens another page. */
export type SubPage = { id: string; title: string; page?: PageId };
export const SUB_PAGES: Partial<Record<PageId, SubPage[]>> = {
  connections: [
    { id: "providers", title: "AI Apps" },
    { id: "services", title: "AI Services" },
    { id: "ai", title: "Which AI for which job" },
    { id: "keys", title: "Remove all keys" },
  ],
  footage: EDITOR ? [{ id: "own", title: "Your footage" }] : [
    { id: "own", title: "Your footage" },
    { id: "ai", title: "AI B-roll" },
    { id: "stock", title: "Stock photos and videos" },
    { id: "free", title: "Free images" },
  ],
};

export const MENU_NOTE: Record<PageMenu, string> = {
  playlist: "The plan of a whole channel, not of one video",
  publishing: "What goes out with a video",
  wizards: "How every video of this Identity looks",
  identity: "Set up once for this Identity",
  settings: "For the whole app, every Identity",
};

/** The page a menu opens on. */
export const firstPage = (menu: PageMenu): PageId => SETTINGS_PAGES.find((p) => p.menu === menu)!.id;
export const menuOf = (id: PageId): PageMenu => SETTINGS_PAGES.find((p) => p.id === id)!.menu;

// ---- where every link lands (DECISIONS 202) --------------------------------------------------
// One table for every page id a link, a button, a saved state or an older version may hold: the
// pages of today map to themselves, the old ones to their new place. `menu` "home" is Today,
// "videos" the ONE Video list; `section` is a part of the page to scroll to (its element id is
// `sec-<section>`). Phase 11 item 2's next buttons use this table: a new name goes in here.
export type Place = { menu: MenuId; page?: PageId; section?: string };

const MOVED: Record<string, Place> = {
  // the top menu's old names
  today: { menu: "home" },
  edit: { menu: "home", section: "reccut" },
  // the YouTube Brand Channel Wizard left Wizards: Identity, YouTube Channel, with the channel's fields
  brandchannel: { menu: "identity", page: "channel", section: "wizard" },
  // the comment calls (CTA) left Wizards, the Dictionary left Identity: both on Identity, Recipe
  cta: { menu: "identity", page: "recipe", section: "cta" },
  dictionary: { menu: "identity", page: "recipe", section: "dictionary" },
  // Audio Voice and AI Avatar are one page: Identity, Voice and avatar
  avatar: { menu: "identity", page: "voice", section: "heygen" },
  // Identity, Thumbnail photos is Publishing, Thumbnail in IdeaToVideo (DECISIONS 175)
  photos: { menu: "publishing", page: "thumbnail" },
  // the old Landing page fields are the Identity's goal now (DECISIONS 207)
  landing: { menu: "identity", page: "goal" },
  // Today's own parts, for a next button
  night: { menu: "home", section: "night" },
  batch: { menu: "home", section: "batch" },
  single: { menu: "home", section: "single" },
};

/** Every old page id and the place it lands on now, for the tests and the notes. */
export const OLD_PAGES: Record<string, Place> = MOVED;

/** Where a link goes: a page of today, an old page id, or a top menu. Unknown: Today. */
export function placeOf(id: string, editor: boolean = EDITOR): Place {
  const pages = pagesFor(editor);
  const page = pages.find((p) => p.id === id);
  if (page) return { menu: page.menu, page: page.id };
  if (id === "home" || id === "videos") return { menu: id };
  const moved = MOVED[id];
  if (moved && (!moved.page || pages.some((p) => p.id === moved.page))) return moved;
  if (menusFor(editor).some((m) => m.id === id) && pages.some((p) => p.menu === id)) return { menu: id as MenuId, page: pages.find((p) => p.menu === id)!.id };
  return { menu: "home" };
}
