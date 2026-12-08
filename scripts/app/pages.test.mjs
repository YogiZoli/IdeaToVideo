// Settings sub-pages: every onboarding step (except the Planner import, which
// has no fields yet) is on exactly one page, so nothing is lost or doubled.
// The App's pages hold only the App's AI step; every other step belongs to an
// Identity (docs/identity.md 2). The top menu (DECISIONS 119).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SETTINGS_PAGES, SUB_PAGES, MENUS, firstPage, menuOf, menusFor, pagesFor, placeOf, OLD_PAGES } from "../../app/src/lib/pages.ts";
import { IMPORTS, EXPORTS, transfersFor } from "../../app/src/lib/transferList.ts";
import { ofApp } from "../../app/src/lib/split.ts";

test("every step is on exactly one Settings page", () => {
  const src = fs.readFileSync(new URL("../../app/src/lib/steps.ts", import.meta.url), "utf8");
  const ids = [...src.matchAll(/\{ id: "(\w+)", title:/g)].map((m) => m[1]).filter((id) => id !== "import" && id !== "landing");
  assert.ok(ids.length >= 11);
  const onPages = SETTINGS_PAGES.flatMap((p) => p.steps);
  assert.deepEqual([...onPages].sort(), [...ids].sort());
  assert.equal(new Set(SETTINGS_PAGES.map((p) => p.id)).size, SETTINGS_PAGES.length);
});

test("the App's pages hold only the App's AI step", () => {
  const appSteps = SETTINGS_PAGES.filter((p) => p.scope === "app").flatMap((p) => p.steps);
  assert.deepEqual(appSteps, ["ai"]);
  assert.ok(SETTINGS_PAGES.some((p) => p.scope === "identity" && p.steps.includes("name")));
});

test("the top menu of 2026-12-07 (DECISIONS 202): Today first, two levels, Wizards has exactly three", () => {
  assert.deepEqual(MENUS.map((m) => m.title), ["Today", "Identity", "Wizards", "Playlist", "ONE Video", "Publishing", "Settings"]);
  assert.equal(MENUS[0].id, "home", "Today is still home in the code");
  assert.ok(!MENUS.some((m) => m.id === "edit"), "Video Recording Editing is RecCut now");
  assert.deepEqual(MENUS.filter((m) => m.drop).map((m) => m.id), ["identity"], "Identity opens as a short list of its pages");
  for (const m of ["playlist", "publishing", "wizards", "identity", "settings"]) {
    const n = SETTINGS_PAGES.filter((p) => p.menu === m).length;
    assert.ok(n >= 1 && n <= 7, `${m}: ${n} pages`);
  }
  const of = (m) => SETTINGS_PAGES.filter((p) => p.menu === m).map((p) => p.title);
  assert.deepEqual(of("identity"), ["Recipe", "Goal", "YouTube Channel", "Voice and avatar", "Footage", "Manage Identity"]);
  assert.deepEqual(of("wizards"), ["Design", "Motion", "Scenes"]);
  assert.deepEqual(of("playlist"), ["Keyword Research", "Playlist Planner", "Create Playlist File"]);
  assert.deepEqual(of("publishing"), ["Thumbnail", "PDT Connection"]);
  assert.deepEqual(of("settings"), ["Health check", "Connections", "Import & Export", "Folders", "Backup", "Account Plan", "Legal"]);
  assert.equal(firstPage("identity"), "recipe");
  assert.equal(firstPage("wizards"), "look");
  assert.equal(firstPage("settings"), "health");
  assert.equal(menuOf("connections"), "settings");
  assert.equal(menuOf("planner"), "playlist");
  // the YouTube Channel page holds the wizard's fields; Voice and avatar both steps
  assert.deepEqual(SETTINGS_PAGES.find((p) => p.id === "voice").steps, ["narrator", "heygen"]);
  assert.ok(SETTINGS_PAGES.find((p) => p.id === "channel").steps.includes("audience"));
  // the landing page fields are the Identity's goal (DECISIONS 207): no page shows them
  assert.ok(!SETTINGS_PAGES.some((p) => p.steps.includes("landing")), "landing lives on Identity, Goal");
});

test("every old page id lands on its new place, and every page of today on itself (DECISIONS 202)", () => {
  // the table the next buttons of Phase 11 item 2 use
  const expect = {
    brandchannel: { menu: "identity", page: "channel", section: "wizard" },
    cta: { menu: "identity", page: "recipe", section: "cta" },
    dictionary: { menu: "identity", page: "recipe", section: "dictionary" },
    avatar: { menu: "identity", page: "voice", section: "heygen" },
    photos: { menu: "publishing", page: "thumbnail" },
    landing: { menu: "identity", page: "goal" },
    edit: { menu: "home", section: "reccut" },
    today: { menu: "home" },
    night: { menu: "home", section: "night" },
    batch: { menu: "home", section: "batch" },
    single: { menu: "home", section: "single" },
  };
  for (const [id, place] of Object.entries(expect)) assert.deepEqual(placeOf(id, false), place, id);
  assert.deepEqual(Object.keys(OLD_PAGES).sort(), Object.keys(expect).sort(), "one table, nothing else");
  // every page id of before 2026-12-07 still lands on a page that exists
  const before = ["planner", "research", "courses", "thumbnail", "pdt", "brandchannel", "cta", "look", "motion", "scenes", "channel", "voice", "avatar", "footage", "dictionary", "identity", "health", "connections", "transfer", "folders", "backup", "plan", "legal"];
  for (const id of before) {
    const p = placeOf(id, false);
    assert.ok(p.page && SETTINGS_PAGES.some((x) => x.id === p.page && x.menu === p.menu), id);
  }
  for (const p of SETTINGS_PAGES) assert.deepEqual(placeOf(p.id, false), { menu: p.menu, page: p.id });
  assert.deepEqual(placeOf("home", false), { menu: "home" });
  assert.deepEqual(placeOf("videos", false), { menu: "videos" });
  assert.deepEqual(placeOf("wizards", false), { menu: "wizards", page: "look" });
  assert.deepEqual(placeOf("no-such-page", false), { menu: "home" }, "an unknown id lands on Today");
  // RecCut keeps its own photos page; an IdeaToVideo only page lands on its Home there
  assert.deepEqual(placeOf("photos", true), { menu: "identity", page: "photos" });
  assert.deepEqual(placeOf("cta", true), { menu: "home" });
  // every section a link names is drawn with that id
  const src = ["../../app/src/lib/Settings.svelte", "../../app/src/routes/+page.svelte", "../../app/src/lib/channels/ChannelStudio.svelte"].map((f) => fs.readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  for (const p of Object.values(expect)) if (p.section && p.section !== "heygen") assert.ok(src.includes(`id="sec-${p.section}"`), p.section);
  assert.ok(src.includes('id="sec-{s.id}"'), "every setup step's card can be scrolled to (heygen)");
});

test("a big page has its parts as sub links (DECISIONS 168), and a link to another page goes to one that exists", () => {
  assert.deepEqual(SUB_PAGES.connections.map((s) => s.title), ["AI Apps", "AI Services", "Which AI for which job", "Remove all keys"]);
  assert.deepEqual(SUB_PAGES.footage.map((s) => s.title), ["Your footage", "AI B-roll", "Stock photos and videos", "Free images"]);
  for (const subs of Object.values(SUB_PAGES)) for (const s of subs) if (s.page) assert.ok(SETTINGS_PAGES.some((p) => p.id === s.page), s.page);
});

test("a video from a script starts on Today; a recording in RecCut, one line (DECISIONS 172, 184, 202)", () => {
  const page = fs.readFileSync(new URL("../../app/src/routes/+page.svelte", import.meta.url), "utf8");
  assert.match(page, /part="today"/);
  assert.equal(page.match(/Open RecCut\./g).length, 1, "one line about RecCut");
  assert.match(page, /Edit a recording\? Open RecCut\./);
  assert.match(page, /<NewRecording/);
  const studio = fs.readFileSync(new URL("../../app/src/lib/channels/ChannelStudio.svelte", import.meta.url), "utf8");
  assert.doesNotMatch(studio, /recorded-video-new/, "IdeaToVideo starts no recording");
  const editor = fs.readFileSync(new URL("../../app/src/lib/channels/RecipeEditor.svelte", import.meta.url), "utf8");
  assert.doesNotMatch(editor, /<span class="label">Direction<\/span>/, "the recipe asks no Direction");
  assert.doesNotMatch(editor, /name="engine"/);
});

test("Today's order, the recipe on Identity, and Manage Identity keeps its four parts (DECISIONS 175, 179, 202)", () => {
  const page = fs.readFileSync(new URL("../../app/src/routes/+page.svelte", import.meta.url), "utf8");
  const order = ["<TodayVideo", "<Home ", "<NightShift", 'part="today"'].map((x) => page.indexOf(x));
  assert.ok(order.every((x, i) => x >= 0 && (i === 0 || order[i - 1] < x)), `Today's video, the latest videos, the Night shift, a single video and the week batch (${order})`);
  assert.ok(page.indexOf("<IdentityMenu") < page.indexOf("{#each MENUS"), "the Identity switch comes first");
  const home = fs.readFileSync(new URL("../../app/src/lib/Home.svelte", import.meta.url), "utf8");
  assert.doesNotMatch(home, /<ChannelsBoard/);
  const health = fs.readFileSync(new URL("../../app/src/lib/HealthCheck.svelte", import.meta.url), "utf8");
  assert.match(health, /<VideoNeeds/, "what a video needs lives on the Health check");
  const s = fs.readFileSync(new URL("../../app/src/lib/channels/ChannelStudio.svelte", import.meta.url), "utf8");
  assert.doesNotMatch(s, /<h2>Identity<\/h2>/, "Today has no Identity section (DECISIONS 179)");
  assert.ok(s.indexOf('part === "recipe"') < s.indexOf("The recipe of"), "the recipe card only on Identity, Recipe");
  assert.match(s, /Make a single video now/);
  assert.match(s, /id="sec-batch"/);
  const today = fs.readFileSync(new URL("../../app/src/lib/TodayVideo.svelte", import.meta.url), "utf8");
  assert.match(today, /goto\("recipe"\)/, "a fresh Identity is led to its recipe");
  const menu = fs.readFileSync(new URL("../../app/src/lib/IdentityMenu.svelte", import.meta.url), "utf8");
  // the switch lists the Identities and one New Identity, which opens the one dialog (DECISIONS 187)
  assert.equal(menu.match(/role="menuitem"/g).length, 2, "the Identities and New Identity");
  assert.ok(menu.includes("act(create)}>New Identity<"), "New Identity is in the switch");
  const settings = fs.readFileSync(new URL("../../app/src/lib/Settings.svelte", import.meta.url), "utf8");
  for (const h of ["New Identity", "Duplicate", "Export and import", "Delete"]) assert.ok(settings.includes(`<h2>${h}</h2>`), h);
  assert.doesNotMatch(settings, /saveSettings\(null, identityFromConfig\(cleanConfig\(c\), null, null\)\)/, "no second way to make an Identity on the page itself");
  assert.match(settings, /<IdentityTransfer/);
  assert.match(settings, /part="recipe"/);
  assert.match(settings, /<CtaPage/);
  assert.match(settings, /<DictionaryPage/);
});

test("Import & Export lists everything, and every Open goes to a page that exists (DECISIONS 175, 202)", () => {
  assert.ok(IMPORTS.length >= 10 && EXPORTS.length >= 10);
  for (const r of [...IMPORTS, ...EXPORTS]) {
    assert.ok(r.what && r.files && r.where, r.what);
    if (r.page) {
      const p = placeOf(r.page, false);
      assert.ok(p.menu === "home" ? !!p.section : SETTINGS_PAGES.some((x) => x.id === p.page), r.page);
    }
    assert.doesNotMatch(r.where, /^Home|Wizards, (CTA|YouTube)|Channel & Audience/, `${r.what}: an old place name`);
  }
  assert.equal(new Set(IMPORTS.map((r) => r.what)).size, IMPORTS.length);
  assert.equal(new Set(EXPORTS.map((r) => r.what)).size, EXPORTS.length);
});

test("nothing asks the user to turn on Advanced any more (DECISIONS 168)", () => {
  const page = fs.readFileSync(new URL("../../app/src/routes/+page.svelte", import.meta.url), "utf8");
  assert.doesNotMatch(page, /Advanced/);
  assert.doesNotMatch(page, /type="checkbox"/);
  const bar = fs.readFileSync(new URL("../../app/src/lib/Advanced.svelte", import.meta.url), "utf8");
  assert.match(bar, /label = "More"/);
});

test("setup's preset list is the shipped one (library/presets.map.json)", async () => {
  // catalog.ts imports without extensions (Vite style), so read its text
  const src = fs.readFileSync(new URL("../../app/src/lib/catalog.ts", import.meta.url), "utf8");
  const block = src.slice(src.indexOf("export const PRESETS"), src.indexOf("];", src.indexOf("export const PRESETS")));
  const PRESETS = [...block.matchAll(/\{ id: "([a-z-]+)", label: "([^"]+)" \}/g)].map((m) => ({ id: m[1], label: m[2] }));
  const map = JSON.parse(fs.readFileSync(new URL("../../library/presets.map.json", import.meta.url), "utf8"));
  const shipped = Object.keys(map).filter((k) => !k.startsWith("$"));
  assert.deepEqual(PRESETS.map((p) => p.id), shipped);
  for (const p of PRESETS) assert.equal(p.label, map[p.id].label);
});

test("RecCut's menu is short, and its own Import & Export lists the recording (DECISIONS 184)", () => {
  assert.deepEqual(menusFor(true).map((m) => m.title), ["Home", "Identity", "Publishing", "Settings"]);
  const pages = pagesFor(true);
  const of = (m) => pages.filter((p) => p.menu === m).map((p) => p.title);
  assert.deepEqual(of("identity"), ["Footage", "Thumbnail photos"]);
  assert.deepEqual(of("publishing"), ["Thumbnail", "PDT Connection"]);
  assert.deepEqual(of("settings"), ["Connections", "Health check", "Backup", "Import & Export", "Legal"]);
  const ed = transfersFor(true);
  assert.ok(ed.imports.some((r) => r.what === "A recording to edit"));
  assert.ok(ed.exports.some((r) => /cleaned voice/.test(r.what)));
  assert.ok(!transfersFor(false).imports.some((r) => r.what === "A recording to edit"), "the recording row left IdeaToVideo");
  for (const r of [...ed.imports, ...ed.exports]) if (r.page) assert.ok(pages.some((p) => p.id === r.page), r.page);
  assert.equal(placeOf("photos", true).page, "photos");
  assert.ok(pagesFor(false).some((p) => p.id === "footage"), "Footage stays in IdeaToVideo");
});

test("each app lists only its own videos (DECISIONS 184)", () => {
  const rec = { recipe: { engine: "recorded" } };
  const script = { recipe: { engine: "script" } };
  const old = { recipe: null };
  assert.deepEqual([rec, script, old].filter(ofApp(true)), [rec]);
  assert.deepEqual([rec, script, old].filter(ofApp(false)), [script, old]);
});
