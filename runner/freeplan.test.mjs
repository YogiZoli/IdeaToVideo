// The free scene plan (first video fixes, part 5, DECISIONS 212): with no AI the rule-made plan
// mixes the preset's kinds, never puts the same card twice in a row, and never shows the same
// words in two scenes. The script: the shape of lesson 1 of ZG C2C, in our own words.
import test from "node:test";
import assert from "node:assert/strict";
import { loadPreset, resolveTemplates } from "./presets/index.mjs";
import { mendPart, shownKey, stepsIn } from "./gates/scenes/templates.mjs";
import { registerPacks } from "./packs/index.mjs";

await registerPacks(null);

const s = (n, text, dur = 4) => ({ id: `S${n}`, text, dur, start: (n - 1) * dur, end: n * dur, words: text.split(" ").length });
const SCRIPT = [
  "GoHighLevel is the workhorse of a coaching business.",
  "Most coaches pay for five tools, but one platform does the same job.",
  "The workhorse handles email, calendars, funnels and payments.",
  "It saves time because every lead lands in one place.",
  "Do you know where your leads go today?",
  "First you build the funnel, then you add the calendar, next the emails, finally the payments.",
  "Use one login instead of five passwords.",
  "Coaches lose 30% of their leads in the first week.",
  "The workhorse handles email for you.",
  "A clear system turns visitors into clients.",
  "The workhorse handles the follow up too.",
  "Before GoHighLevel, everything was spread out.",
  "Before GoHighLevel, the calendar lived in another app.",
  "Automation means you answer leads in seconds.",
  "Your courses, your community and your payments live together.",
  "That is why so many course creators switch.",
];

for (const id of ["motion-frames", "explainer-3d"]) {
  test(`${id}: the free plan mixes kinds and never repeats`, () => {
    const templates = resolveTemplates(loadPreset(id));
    const part = SCRIPT.map((t, i) => s(i + 1, t));
    const { scenes } = mendPart({ answer: null, part, templates, pace: loadPreset(id).shotRules?.pacing, title: "What Is GoHighLevel?", atStart: true });
    assert.ok(scenes.length >= 8, `${scenes.length} scenes`);
    for (let i = 1; i < scenes.length; i++) {
      assert.notEqual(scenes[i].component, scenes[i - 1].component, `scene ${i + 1} repeats the card before it`);
      if (scenes[i].template) assert.notEqual(scenes[i].template, scenes[i - 1].template, `scene ${i + 1} repeats the template before it`);
    }
    const keys = scenes.map((sc) => shownKey(sc.vars)).filter(Boolean);
    assert.equal(new Set(keys).size, keys.length, `the same words twice: ${keys.join(" | ")}`);
    const kinds = new Set(scenes.map((sc) => sc.template ?? sc.component));
    assert.ok(kinds.size >= 6, `only ${kinds.size} kinds: ${[...kinds].join(", ")}`);
    const text = ["statement", "highlight", "word", "title", "chapter"];
    const shapes = scenes.filter((sc) => sc.template && !text.includes(sc.template));
    assert.ok(shapes.length >= 4, `only ${shapes.length} scenes are not text cards: ${scenes.map((x) => x.template).join(", ")}`);
  });
}

test("steps a voice counts out are found", () => {
  assert.deepEqual(stepsIn("First you build the funnel, then you add the calendar, next the emails, finally the payments."), ["you build funnel", "you add calendar", "emails", "payments"]);
  assert.equal(stepsIn("Just one thing."), null);
});
