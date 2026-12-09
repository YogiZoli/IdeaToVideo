# IdeaToVideo build plan

Goal: one app, two engines (Script and Recorded), channel presets, 0 USD per
video at runtime, fully copyright clean. ITV must not depend on Claude at
runtime: any AI key works, the default is the free Gemini model, render is
local.

**How to use this file.** Every session reads this file first, does only the
next phase with the status "todo", marks it done, and writes what comes next
under "Next step" at the bottom. Read the repo before writing code. Reuse
everything that exists, never rebuild what is already there.

## Clean room rules (valid for every phase)

- Build only from the specs in this file and your own knowledge. Never open,
  read or copy any third-party skill, code, prompt, style sheet or image,
  including the editor and faceless skills in Zoltan's `.claude\skills` folder
  and any "Vox" files in Downloads.
- One exception (Zoltan, 2026-11-09, DECISIONS 184): the skills `/edit`,
  `/edit-v1` and `/edit-v2` in `.claude\skills` may be read and their ideas and
  features used in RecCut, if they carry no license that forbids it. Own
  code only, never their files, names, branding, author's name, logos, sample
  media, fonts or other assets. Every other skill stays under the rule.
- Own preset names and own color palettes. No brand names, channel names or
  trademarks anywhere in the app or the output. Never use "Vox" or any other
  brand name in the app, titles or descriptions.
- Fonts: OFL licensed only, bundled with the app.
- Bundled models and libraries: MIT, Apache 2.0, BSD or OFL only. No GPL, no
  non-commercial licenses.
- External images and video: CC0 or Public Domain, from Openverse (license
  filter cc0 and pdm), Wikimedia Commons (PD and CC0 only), Library of Congress
  ("no known restrictions"), the Prelinger Archives on the Internet Archive
  (only an item that itself says public domain or CC0), NASA media or other US
  federal government works. Maps: Natural Earth, bundled.
- Two named exceptions to CC0 or PD: Pixabay (logged as "free license, not CC0")
  and Kie AI outputs (logged with model and prompt). No Pexels anywhere.
- Never use a source that requires attribution or a credit line. Sources that ask
  for attribution are rejected. Nothing about sources ever goes into the YouTube
  description.
- Every external asset, from any source, is logged in the project's
  `assets_license.json`: source URL or model name, license or terms, author,
  prompt (for AI), cost, date. Anything else without a clear license is rejected.
- AI prompts never name a real person, brand, logo, character or artist.
- Never show a recognizable real person. People and characters are drawn by
  code.
- Music and sound effects: synthesized by code, or Zoltan's own files in a
  per-channel folder. Never download music.
- Voice per channel: Zoltan's ElevenLabs clone, or local Kokoro TTS as the
  free default. Word-level timestamps from a local speech model, so every
  scene change lands on the right word.
- Avatar: HeyGen API, engine `avatar_iii` only, transparent output composited
  1:1 with no mask, resize or reposition.
- Long form 16:9 and Shorts 9:16 (Zoltan, 2026-11-18, DECISIONS 188; until then 16:9 only). Never publish
  automatically.
- Build the Windows installer locally. Never trigger GitHub Actions (billing).

## Housekeeping rules (valid for every phase)

- After every phase: delete old build outputs, keep only the newest installer.
- Models download once into one shared models folder, never per project.
- All code stays cross-platform for a later macOS build: no Windows-only paths or
  commands, use path joins, platform-specific parts behind a small adapter.

## The preset engine (the contract every preset follows)

A style preset is three things in one folder, `runner/presets/<id>/`:

1. **Style sheet:** `preset.json` holds the JSON tokens (colors, fonts, shape,
   texture). A style sheet PNG is rendered by code from those tokens.
2. **Scene templates:** 8 to 15 parameterized templates. Each one declares its
   parameters (type, word limit, required or not) and when it fits.
3. **Shot rules:** pacing, cut frequency, camera, character behaviour, sound.

At runtime the LLM only outputs scene JSON that fills the templates. The
prompt stays small and every answer is checked, repaired once, and otherwise
filled by a rule without AI, so a small free model handles it reliably.

A channel is an Identity plus one locked recipe (`<identity>/recipe.json`):
engine, style preset, voice, avatar on or off, music on or off, target length.

## Phases

### Phase 1: Channel Presets and preset engine

Status: done (2026-11-02, DECISIONS 132 to 136)

- On start Zoltan picks a channel. Each channel has one locked recipe: engine,
  style preset, voice, avatar on/off, music on/off, target length. Then one
  screen: idea or script in, video out, through the existing preview step,
  render, Publishing Card, Thumbnail Maker and PDT export.
- Move the Motion Wizard and the other start wizards behind an "Advanced"
  toggle. Do not delete them.
- "Week batch": generate 7 scripts for the selected channel in one run and
  queue them.
- Preset engine: a style preset = style sheet (JSON tokens plus a style sheet
  PNG rendered by code) + a library of 8 to 15 parameterized scene templates +
  shot rules (pacing, cut frequency, camera, character behaviour, sound). At
  runtime the LLM only outputs scene JSON that fills the templates; a small
  free model must handle it reliably.
- Asset license module and the free voice option, as in the rules.
- Preset 1 = the current HyperFrames motion graphics with Zoltan's zg-frames
  library, unchanged, as the default.

### Phase 1b: B-roll engine

Status: done (2026-11-02, DECISIONS 137). Not tried yet: a real paid clip (it needs
Zoltan's yes on the Preview tab) and a real AI on the plan and the frame check.

Moving video, not just stills, shared by every style preset and the Recorded
engine. For each scene that needs B-roll, the cheapest source that fits, in this
order:

a) Public Domain or CC0 video: Prelinger Archives on the Internet Archive, NASA
   media, Wikimedia Commons (PD and CC0 only).
b) Free animation of a still: a CC0 or Public Domain photo, depth estimated locally
   with Depth Anything V2 Small (Apache 2.0, downloaded once), a 2.5D parallax
   camera move (push in, drift, orbit) as a 4 to 6 second clip. Local, 0 USD.
c) Pixabay video and images, through the integration and key ITV already has.
   Logged as "free license, not CC0".
d) AI video via Kie AI (paid): image-to-video or text-to-video, 4 to 6 second clips,
   only for hero moments. The cheapest suitable model, its cost per clip in the UI.
   Prompts never name a real person, brand, logo, character or artist.

Budget for d): off by default. Per channel: a toggle, a max USD per video, a max
USD per month. The preview step shows which scenes would use paid clips and the
total cost; nothing is spent until Zoltan approves.

**Kie AI's terms on commercial use of outputs (read 2026-11-02).** The Terms of
Use (kie.ai/terms-of-use, NEXUSAI SERVICES LLC, last updated 2026-10-26) do **not**
say who owns AI-generated outputs and do not address their commercial use. They
cover "User Content", of which the user keeps ownership, granting a worldwide,
non-exclusive, royalty-free license to operate and improve the services; content
must not infringe third-party rights. They do not mention the terms of the
third-party models Kie AI resells. The only statement on commercial use is
marketing copy on the Seedance 1.0 page (kie.ai/bytedance/seedance-v1): a
"Commercial use" tag and "Fully licensed for business use". So: allowed according
to the product page, not granted in the terms. **Open for Zoltan:** ask
support@kie.ai for written confirmation before a paid clip goes into a monetized
video. The ledger records model, prompt, cost and date for every clip.

**The model:** Seedance 1.0 Lite (`bytedance/v1-lite-text-to-video`,
`bytedance/v1-lite-image-to-video`). Kie AI's price list, 2026-11-02: 2, 4.5 and 10
credits a second at 480p, 720p and 1080p, 1 credit is about 0.005 USD, a failed task
is not charged. A 5 second clip: 0.05, 0.12 (the default, 720p; exactly 0.1125,
shown rounded up) and 0.25 USD. The cheapest per second on that list that gives a
16:9 clip of about 5 seconds.

**Built on what was there:** `runner/broll/engine.mjs` uses the same `broll.json`
plan, order file (`pending.json`), footage library and scene table `footage` list
as the Scenes tab's panel. A parallax clip is a HyperFrames composition rendered by
the engine (about 70 s a clip on this computer), never a frame engine of our own.
**Where it runs:** the recipe's new B-roll switch (a new channel: on; a recipe locked
before this phase keeps what it had: off), between the scene plan and the build.

### Phase 2: Recorded engine

Status: done (2026-11-02, DECISIONS 138 to 141). Not tried yet: a real AI on the plan
(the rule only), a long recording, a real side-angle take with a separate front take, and
Hungarian speech. A smooth cursor only where nothing else on the screen travels.

Own implementation, never read or copy third-party editing skills. Input: a camera
file, a screen file, both, or one combined file. Local transcription with word
timestamps, checked against the video. Cut silences, filler words and repeated takes
(keep the last good take). Presets:

- Talking head: my face is the main picture; B-roll from the Phase 1b engine on things
  I name; big words on screen; chapter titles; optional person cut-out so a big word
  can sit behind my head (Apache or MIT licensed segmentation model).
- Screen recording: the screen is the main picture; zoom to clicks and cursor, smooth
  cursor; optional small face bubble from a separate camera file.
- Screen share: camera and screen files; layout switches between full face, split, and
  big screen with a small face, about every 8 seconds, timed to my sentences.
- Profile Silhouette: a side-angle take turned into a dark silhouette with a thin rim
  light on a flat color background that changes at story beats; a front take supplies
  the voice.

No transition sounds. Output goes into the same preview step and publishing tail
(Publishing Card with chapter timestamps from the real final length, Thumbnail Maker,
PDT export).

### Phase 3: Direction, Research and Shot map

Status: done (2026-11-02, DECISIONS 142 to 147). Not tried yet: a real AI on the brief and on notes
(a stand-in answered, so Google Search grounding has not run against the real service), a real paid
picture, a real Google Flow clip, drag and drop in the installed app (the button path is tested).

**Start screen, three choices with per-channel defaults in the recipe:**

1. Direction: "Script to video" or "Edit a recording" (Recorded engine).
2. Text (Script to video only): empty means I give only a topic or idea. If I paste
   text, I mark it "Finished script, use as is" or "Notes, turn into a script" (typical:
   a cleaned transcript from my phone app). Notes mode keeps my ideas, opinions, stories
   and way of speaking, reorganized into the channel's script structure, and never adds
   claims I did not make unless research is on.
3. Research: on or off. Web research with the configured LLM (free Gemini with Google
   Search grounding where available). Output a research brief: key facts, numbers,
   dates, 3 to 8 sources. With my notes: check my claims, flag errors, add missing
   facts. The brief is shown and editable before the script; one click continues.
   Sources go into the Publishing Card for my own checking only.

**Not in this phase, on purpose:** no audio upload, no inbox folder, no memo-as-narration.

**Week batch** works with every mode (7 pasted notes give 7 scripts).

**Shot map, a new stage after voice:** split sentences into shots, pin every element's
entrance to the exact word where it is spoken (word timestamps), choose graphic or
B-roll per shot, camera move, shot length, transitions, and mark hero moments. My
existing per-sentence HyperFrames catalog block choices stay as overrides; the shot map
fills everything else.

**Hero moments are fully automatic, cheapest first, within the existing budget rules:**
free sources (Public Domain, Pixabay, local 2.5D parallax), then a Kie AI image animated
with local 2.5D parallax, then Kie AI video only if the channel budget allows. Add the
"Kie AI image plus local 2.5D parallax" tier to the B-roll engine.

**Optional manual fallback, off by default:** a "Google Flow" slot. When I switch it on
for a shot, ITV writes a ready Flow prompt with a copy button and the exact clip length;
I drop the mp4 back into that shot. Log it as "Google Flow (Veo), own generation".

**Pipeline order:** Direction, Research (optional), Script, Voice with word timestamps,
Shot map, Preview and approval (shows paid costs), B-roll and assets, Render, Publishing
Card, Thumbnail, PDT export.

### Phase 4: Preset "3D Explainer" (one strange question per video)

Status: done (2026-11-03, DECISIONS 148 to 151). Not tried yet: a real AI on the plan and on the
script's one strange question (the rule and stand-ins only), and a video over a minute.

Simple 3D scenes rendered with three.js inside the composition: soft-shaded
objects, cutaway views, scale comparisons, bright clean materials, smooth camera
moves.

### Phase 5: Preset "Stick World" (what-if stories)

Status: done (2026-11-03, DECISIONS 152 to 154). Not tried yet: a real AI on the plan and on the
script's short "you" sentences (the rule and a pasted script only), Hungarian on this preset, a video
over 61 seconds. A sentence under 2 seconds shares a shot with the next one (DECISIONS 153).

Light plain background, black stick figures, the hero marked by one
accent-colored item of clothing. Camera nearly still. Characters blink every
3.5 to 4 seconds, feet stay planted when walking. One short sentence per shot,
the narrator talks to "you". Big readable text for key numbers.

### Phase 6: Preset "Archive Collage" (documentary collage explainer)

Status: done (2026-11-03, DECISIONS 155 to 157). Not tried yet: a real AI on the plan and on the
script's places and years (the rule and a pasted script only), Hungarian on this preset (only the finding
of places is tested), a video over 69 seconds. Cutouts are drawn by code, no real photo is halftoned (DECISIONS 155).

Aged paper and map texture as the stage. Halftone black-and-white cutouts
(objects, places, code-drawn generic figures) with a rough light keyline and an
offset accent stroke. Giant stat numbers as hero elements. Map pins and route
lines on Natural Earth maps. Torn paper edges, print grain, matte finish. One
hot accent only for strokes, underlines and arrows; one secondary accent used
rarely. Layers at different depths with real parallax. Motion: spring pop-ups
with slight overshoot, staggered entrances, ticking counters, underline swipes,
one slow camera drift per scene, and a rare "alert" beat where the whole frame
floods to the accent color.

### Phase 7: Preset "Night Case File" (true story documentary)

Status: done (2026-11-03, DECISIONS 158 to 160). Not tried yet: a real AI on the plan, on the brief and on the
script (the rule, a pasted script and a stand-in brief only), Hungarian on this preset (only the finding of forbidden
words is tested), a video over 60 seconds. Captions, if a channel has them on, still show what the voice says (DECISIONS 159).

Dark blue-black scenes, faceless figures glowing in one accent color, rooms and
streets built from simple shapes. Never show weapons, blood or violence: events
are implied by light flashes and sound. Date and place stamps, evidence board
scenes. Scripts are fact-checked and a sources list goes into the Publishing
Card.

### Phase 8: Preset "Soft Clay Chronicle" (warm history documentary)

Status: done (2026-11-03, DECISIONS 161 to 163). Not tried yet: a real AI on the plan, on the brief and on the script (the rule and a pasted
script only), Hungarian on this preset (only the finding of things and dates is tested), a video over 63 seconds.

three.js scenes with a matte, hand-made clay look: rounded faceless figures,
subtle fingerprint texture, warm lamp light, old map table surfaces, a soft glow
on the object the story is about, a small date label in a corner.

### Phase 9: macOS build, done on a Mac with Claude Code, no CI.

Status: todo

## Open decisions for Zoltan (found in Phase 1, nothing changed yet)

The rules above are stricter than what ITV already ships. These were not
touched, because each one changes how every video is made. The channel flow
avoids them where it can; the rest waits for his decision.

| What | Rule it meets | Where it stands |
|---|---|---|
| FFmpeg, the BtbN GPL build (libx264) | no GPL | Shipped next to the app, run as a separate program. Without GPL means another H.264 encoder (OpenH264 or the graphics card), a change to every render. |
| GSAP, its own "no charge" license | MIT, Apache, BSD or OFL only | The engine needs it. docs/gsap-license-question.md has the earlier decision. |
| libvips through sharp (LGPL), inside the engine | MIT, Apache, BSD or OFL only | Comes with HyperFrames, not used by ITV directly. |
| Non-OFL fonts | OFL only | **Closed (audit, 2026-11-03):** all 36 families checked on Fontsource, all OFL-1.1. Every new preset must list only OFL fonts in its tokens. |
| The registry component `vox-annotate` | never "Vox" or any other brand name in the app | **Closed (audit, 2026-11-03):** the title it shows is now "Annotated keyword". Its internal id stays, the registry finds the files by it. |
| Unsplash, HeyGen AI B-roll, ElevenLabs Music | allowed sources, no attribution, music, 0 USD | Still in the paths of a video from the Videos list (the Advanced toggle is gone, DECISIONS 168). Unsplash's API terms ask for a credit to the photographer, so the new attribution rule rejects it for channel videos. A channel video's build refuses Unsplash; HeyGen clips are logged with model and prompt. Pixabay and Kie AI are allowed now (Phase 1b). |
| Kie AI's terms say nothing about who owns the output | clean licensing | Only the product page says "Fully licensed for business use". See Phase 1b: ask Kie AI in writing before a paid clip goes into a monetized video. |
| Prelinger and other old film can show real people | never a recognizable real person | Filtered by words, and with an AI key the AI looks at the frame. Without a key no old film is used. The Preview tab still asks Zoltan to look at each clip. |
| Paid thumbnail pictures (Seedream 5.5 through OpenRouter by default, Kie AI, Gemini) | 0 USD | A choice on Publishing, Thumbnail, priced before (about 2 cents a picture). With no key or no credit the free maker draws them and each picture says so. Every paid picture is in the ledger (DECISIONS 214). Kie AI's output terms: the same open question as its clips. |

Other findings:

- The Library of Congress puts a Cloudflare bot check in front of its JSON, so
  the app's search gets a 403 and says so. Decide whether to keep it as a source
  (its images often sit on Wikimedia Commons too). Openverse's server gave a 504
  on 2026-11-02 in a browser too: try it again before a preset relies on it.

- The block `rail` in Zoltan's zg-frames library lands its last stop after the
  scene ends in any scene over 4.2 s (`autoRail`: 1.5 x length minus 2.1). The
  preset uses `grid-card-assemble` for steps instead. The canon was not changed.
- The block `highlighter` has a fixed second line ("in front of the slow step")
  that no variable reaches. The preset uses `marker-highlight` instead.
- Preset 1 uses the zg-frames blocks when the channel has the pack, which
  DECISIONS 130 had stopped planning. The Scenes tab's catalog plan is unchanged.

## What later phases reuse

- A preset is one folder: `runner/presets/<id>/preset.json`, checked by
  `checkPreset`. The contract is in `runner/presets/index.mjs`.
- `use` names what draws a template: a bundled component, or `<pack>:<block>`.
  A preset brings its own pack in `runner/presets/<id>/pack/` (`pack.json`, `blocks/`, `shared/`).
  `builtinPacks` finds it; it is never offered to another channel. `runtime: ["three"]` and `script`
  in `pack.json` put libraries and shared code on the root page (`packScripts`).
- A preset with its own palette: tokens without `from: "brand"`. `presetLook` gives the build those
  colors and fonts, plain cuts and no 2D camera; the channel's captions stay.
- `scripts/preset-blocks.mjs` writes a pack's thin blocks, manifest and templates from one list, so they
  cannot disagree. A preset needs only a short file with its list, as `make-stick-blocks.mjs`. A pack's
  `camera` is what the Shot map tab says about its camera.
- Drawing in 3D (Phase 8 too): `runner/presets/explainer-3d/pack/shared/world3d.js`. One renderer per
  page, each scene copies its frame to its own canvas, every frame comes from one tween's value, so
  any seek gives the same picture.
- Drawing on a 2D canvas (Archive Collage, Night Case File): `runner/presets/stick-world/pack/shared/stick.js`.
  The same one tween and scene eviction, no three.js. Its `figure` draws a jointed person, `gait` and `route`
  walk with planted feet from the distance alone, `eyesAt` blinks on the video's own clock (the host's
  `data-start`). Faces are two eyes at most.
- Paper, torn edges, halftone cutouts and maps on a 2D canvas: `runner/presets/archive-collage/pack/shared/collage.js`.
  `sticker` turns any gray drawing into print dots with a keyline; `cameraAt` and `layerAt` give each layer its own
  move, and the paper is one picture behind every canvas, so a cut never shows an empty frame.
- Another look on the 3D renderer: `ITV3D.kit.blockOf({ kinds, style, host, dress, always })` in `world3d.js`, as `pack/shared/clay.js` does. List `world3d.js` before your file in `script`.
- A small label that follows what the voice said: `dateLabel` on a pack and `carriedDates` in `runner/gates/scenes/when.mjs`; `extra` on a block in `make-*-blocks.mjs` names a value only the build fills.
- Maps (Night Case File's places too): `pack/shared/map-data.js` and `places.json`, written by `scripts/make-map.mjs` from
  Natural Earth. A template parameter of type `place` takes a name the maps have (`placesIn`, `cleanParams`); the list
  never goes into a prompt. A pack's `script` can be a list of files.
- Words that never go on screen: `never` in `preset.json` (`neverIn`, `offScreen`). A required text with one sends the rule to
  another template; `fallback: true` on a template means it needs no words, so a sentence always has a picture.
- A sound made by code on a scene: `sound: { kind, at }` on a block (`soundPlan` in `assemble.mjs`, `synthHit` in `synth.mjs`).
- A promise of fact-checking: `factChecked: true` in `preset.json`. Research stays on, the card says so when it has no sources.
- `defaults.research` and `defaults.mood` in `preset.json`: what the recipe editor sets when this style is chosen.
- A date, a time or a year in a sentence: `whenIn`. A text parameter with `said: true` must have only digits the voice says.
- `rare: { every: N }` on a template: `spaceRare` keeps it N scenes apart over the whole plan.
- `assets` in `preset.json`: what a preset bundles from outside, logged in every video's `assets_license.json` at the build.
- `ruleParams` in `runner/gates/scenes/templates.mjs` knows the shared template ids (title, chapter,
  statement, word, highlight, question, number, percent), whatever preset they are in. A preset adds
  its own rule in `ownRule`, and `ruleFirst` on a template makes a rule try it before the rotation, in the
  order of the template list. A preset's block may state a word limit over the general 6 (`checkScenes`).
- A template parameter of type `object` picks from the preset's `objects` list: the AI names one, a
  rule finds it in the sentence, anything else falls back to the list's first, neutral one.
- `scriptNote` and `ideaNote` in `preset.json`: the shape of a preset's videos, told to the script
  writer and the week batch (Phase 5's "you" narrator, Phase 7's fact-checking).
- `defaults.broll` in `preset.json`: the recipe editor's B-roll switch when this style is chosen.
- B-roll for any preset or engine: `planAuto`, `findFree`, `findPixabay`,
  `finishFind`, `approvePaid` in `runner/broll/engine.mjs` need only sentences,
  scene rows and an Identity. A preset that must not have B-roll: the recipe's switch.
- Local speech to words: `transcribeFile` in `runner/recorded/transcribe.mjs` (Whisper Base,
  ONNX, word times). The Shot map (Phase 3) gets its word times from the voice as before.
- Person cut-out: `personMasks` and `cutoutClip` in `runner/recorded/matte.mjs`. VP9 with
  alpha renders through the engine, so a preset can stack a picture behind a person.
- A preset of the Recorded engine: `recorded` in its `preset.json` says which files it takes and
  what it adds; `recordedHtml` in `runner/recorded/compose.mjs` draws it.
- Publishing Card sources (Phase 7 too): `researchSources` in `video-publishing-card/1`, filled from
  `research.json` by `briefForCard` in `runner/research/index.mjs`.
- Fact-checked scripts (Phase 7): a video with `start.research` on goes through the Research tab first.
- A shot on its word for any script preset: `makeShotMap` in `runner/shots/index.mjs` works on any
  preset's rule-fillable templates; rows carry `at`, `cut`, `camera`, and `sceneTimes` honours them.
- A cheap paid picture moved in 2.5D: `kie-z-image-parallax` in `runner/generate/index.mjs`.

## Reliability audit (2026-11-03, outside the phases)

`docs/AUDIT_REPORT.md`: what was found, fixed and left open. The rules it added are in `CLAUDE.md`, and `npm run audit` tests them
without spending anything. It changed one rule of Phase 7: research stays on for a fact-checked style, but no AI no longer stops
it: an empty brief says nothing was checked, and the Publishing Card says `unchecked`.

## Menu and steps (2026-11-04, outside the phases)

Zoltan walked through the app and asked for a new order (DECISIONS 168 to 171). It changes Phase 1's Advanced toggle: there is no toggle any more, every menu is always there. Top menu: Home, Videos, Video Recording Editing, Playlist, Publishing,
Wizards, Identity, Settings (`app/src/lib/pages.ts`); Video Recording Editing starts a video from a recording (DECISIONS 172, 173). Every script video has eight steps: Research, Script, Voice and music, Scenes, Shot map, Avatar, Preview, Your video (`app/src/lib/tabs.ts`). On screen the Shot map is called Scene Timing since DECISIONS 180. The Thumbnail is on the Publishing menu and can be made before the video.

Changed on 2026-11-05 (DECISIONS 175): top menu Home, ONE Video, Identity, Wizards, Playlist, Publishing, Video Recording Editing, Settings, on one row. Home: Today's video, Latest videos, Identity, The recipe, A new video, Week batch. Playlist: Keyword Research first, then the Planner, which reads what it found.

## Night shift (2026-11-05, outside the phases)

Home, Night shift: pick videos of the active Identity, a whole playlist or a week's batch, press Start. One at a time, each to the finished MP4, with the app open. `app/src/lib/videoRun.ts` holds a video's steps, shared with `ProjectView`; `night.svelte.ts` runs them; `<videos folder>/night-shift.json` holds the shift, so a restart goes on. DECISIONS 182.

## YouTube Brand Channel Wizard (2026-11-04, outside the phases)

The first page of Wizards: 13 questions for the active Identity, "Write it with AI" on the texts, a kit to copy, the Identity's fields after a preview, the same Evergreen Traffic Card as the Import. `docs/wizards/brand-channel.md`, DECISIONS 174. For later: `kit.mjs` makes every text with no AI, `cardMarkdown` writes a card of version 1.

## RecCut (2026-11-09, outside the phases)

Status: done (DECISIONS 184). Editing a recording is its own app, RecCut, built
from this repo with its own installer. It reads the same Identities. What did you
record: six kinds, the bubble in one file marked once and pinned, the AI avatar
bubble (paid, approved first, or a clip from HeyGen, or a lip sync clip from any
tool). IdeaToVideo keeps only the script side; its Footage stays.

## Phase 10: the fix plan of 2026-11-19 (docs/FIX_PLAN_2026-11-19.md)

After a real, time-critical run on 2026-11-18 (one 1-minute video for a class, in under an hour), the
app could not deliver; plain code outside the app could. Nine items; 1 to 4 are the must-haves, in order.

| Item | What | Status |
|---|---|---|
| 1 | Identity: the top bar (menu first, the switch on the right, fixed width), rename only the display name, one New Identity dialog | done (DECISIONS 187) |
| 2 | Shorts 9:16: Format in the recipe and on each video, a 9:16 layout for every preset, 15 to 90 s, the avatar framed 9:16, the Short's Publishing Card | done (DECISIONS 188) |
| 3 | Khmer and three languages per video: voice, captions, screen; translation on the Script tab; the voice capability table; Noto Sans Khmer | done (DECISIONS 189, 194, 195) |
| 4 | A stuck AI call never blocks a video: 90 s per try, the next key once, then the rule-made plan; Stop frees the queue; the Autopilot banner leaves | done (DECISIONS 190) |
| 5 | The rule-made plan must look good (icons, changing layouts, characters, kinetic text, captions, motion) | done (DECISIONS 191) |
| 6 | A "Free only" switch on the recipe and the video | done (DECISIONS 192) |
| 7 | Script tab: a pasted finished script opens with the paste box and "Approve and continue" | done (DECISIONS 193) |
| 8 | Voice: choose the provider per video; Google Cloud (default) and Azure (Khmer) added | done (DECISIONS 194) |
| 9 | The content language list with which voices can speak each | done (DECISIONS 195) |

A Khmer narration: Azure speaks it (DECISIONS 194). HeyGen speaks it only inside an avatar video; taking
the voice from an avatar video's sound is not built (Zoltan, 2026-11-19: not now).

Phase 10 is done. Next: Zoltan tries a Khmer Short with the Azure voice in the installed app.

## Phase 11: the strategy of 2026-12-07 (DECISIONS 200)

Zoltan's goal: publish every day with full confidence, always knowing the next step, making only strategic
decisions. One channel, one goal. Items in order; each one is its own session. Order changed the same day (DECISIONS 201):
daily use first, new builds later. Order changed again on 2026-12-08 (DECISIONS 208): the goal, Instagram, the Night shift, cloud render.

| Item | What | Status |
|---|---|---|
| 1 | **Menu.** Identity is the main menu (Recipe, YouTube Channel, Voice and avatar, Footage, Manage Identity); Wizards keeps Design, Motion, Scenes; Home becomes Today (Today's video, latest videos, the Night shift card as it is); the recipe's Direction choice leaves, one line points to RecCut. Prompt: `reports/prompts/ITV-menu-prompt.md`. Done 2026-12-07 (DECISIONS 202): old page ids land through `OLD_PAGES` and `placeOf` in `app/src/lib/pages.ts`. | done |
| 2 | **The next step is always obvious, above all Keyword Research to Playlist.** Keyword Research, Planner, the created videos and Today's video lead the user by themselves: every page ends with one main next button and says where its result went; a first time guide; the ZG C2C case (22 prepared GoHighLevel videos with no script) must read as "next: write the script of lesson 1". Ad hoc single videos stay. Prompt: `reports/prompts/ITV-next-step-prompt.md`. Done 2026-12-07 (DECISIONS 203, 204): the logic is `app/src/lib/nextStep.ts`, the guide over the Playlist pages, one Next card per page, the playlist overview on ONE Video, `scriptApproved` in `project.json` (set only by the Script tab's Approve). | done |
| | **Pause: daily production runs by hand** on items 1 and 2 before anything below starts (DECISIONS 201). | |
| | **Hand made tests and their fixes** (`reports/prompts/ITV-first-video-fixes-prompt.md`): Zoltan makes the first videos by hand, the fixes they show come first. First round done 2026-12-08 (DECISIONS 209 to 212): the render streams with a true bar, the AI chain skips dead keys with DeepSeek first, the free scene plan mixes the preset's shapes, Edit and Update without AI on the Preview, the avatar cut to its words at every call place, Delete a video to the recycle bin. Open from it: the free plan does not yet put the face or B-roll between its cards. | first round done |
| 3 | **The Identity's goal.** One goal per Identity in `<identity>/goal.json` (free lead magnet, paid offer, affiliate link or just subscribe; a name, the link, what the viewer gets, an optional comment keyword), on Identity, Goal. Every video uses it by itself: the script's last call, the description's first link, the Publishing Card's new pinned comment, the keyword replies in comments.txt. A video may set its own on its Script tab. The old Settings landing page fields moved into it once. Prompt: `reports/prompts/ITV-identity-goal-prompt.md`. Done 2026-12-08 (DECISIONS 207, 208): `runner/goal/`, `app/src/lib/goal/`. | done |
| 4 | **Instagram track.** Every Short is also an Instagram Trial Reel from the same 9:16 MP4: its Publishing Card gets an Instagram block (caption with the affiliate line first for an affiliate goal, the goal's comment keyword, the DM text, the ManyChat Bot Fields, a cover, the Trial Reel checklist, warnings for Instagram's limits); a 16:9 video one quiet line; the handle and account type on Identity, Goal. Text only, nothing posted. Prompt: `reports/prompts/ITV-instagram-track-prompt.md`. Done 2026-12-08 (DECISIONS 216): `runner/instagram/`, `app/src/lib/InstagramBlock.svelte`. | done |
| 5 | **Night shift with the script approved gate.** The Night shift takes only videos whose script Zoltan approved himself (`scriptApproved`), checked when picked and again right before the run; it never writes a script. Any format, not Shorts first (DECISIONS 217 replaces that line of 200): every approved video is ticked, 16:9 and 9:16 alike, with its format, length and time; the card says how many run, how long, how many wait for an approval and the ElevenLabs credits; a paid service out of quota makes that video wait and the night goes on; the morning list adds "N videos were skipped: their script is not approved yet." Prompt: `reports/prompts/ITV-night-shift-prompt.md`. Done 2026-12-09 (DECISIONS 217, 218): `runShift` and `planLines` in `app/src/lib/night.ts`, `nightNeeds` in `runner/channels/night.mjs`. | done |
| 6 | **Cloud render.** One measured test render (HyperFrames' official cloud on HeyGen, and boat.dev), then a render adapter with a swappable provider; the computer can be off after the upload. Not Railway, not Tella. Not urgent. | later |

## Later (Zoltan's list, 2026-11-05, nothing of it is built)

In the order he liked them. Each one starts only when he says so.

1. **Inbox.** Google Drive's local folder is watched, no Drive login. **One folder per file type, not one big folder (his choice):** `G:/My Drive/IdeaToVideo Inbox/<Identity>/Audio`, `/Video`, `/Text`. Audio is written out on this computer and becomes notes for a script video, text becomes notes, video goes to the recording engine. Wait until a file stops growing. The original moves to `Done`, never deleted. Everything stops at the Preview. Hungarian speech has not been tried yet. Feeds the night shift. The path needs an adapter, the Mac has another one.
2. **Morning list across Identities.** On top of Home, instead of Today's video: one row per Identity with what waits. A click switches to that Identity. Reuses the runner's `channel-board`.
3. **A documentary style for recordings,** the app's own preset, chosen once in Kind of recording, so editing stays one button. Never separate tool buttons. Built from its own spec, not from any skill. Real material found online is allowed for it (DECISIONS 179).

4. **More music moods.** Moved here from Phase 11 on 2026-12-08 (DECISIONS 208): it waits until Zoltan asks for it.
5. **Hand a finished video to the GHL Social Planner** (Zoltan, 2026-12-09, an idea only). After Zoltan approves it, the MP4, the caption and the platforms go to GoHighLevel's Social Planner as a draft or a scheduled post, through its API; GoHighLevel posts it to every connected platform, its own approval workflows (Social Post, Approval Requested, Approved, Rejected, Published, Failed) stay in charge. No new tool, no recurring cost, nothing posted without his approval. Not Blotato, not n8n, not Make.

**Held, not decided (2026-12-09):** the hook versions prompt (`reports/prompts/ITV-hook-variants-prompt.md`) may belong to a separate Instagram app rather than to ITV; it waits for Zoltan's decision.

**Not for this app, or not now:** the numbers of published videos and the check before publishing belong to the PDT, and publishing regularly comes first. A cost and time log: later. A learning style: not needed for now.

## Next step

Phase 11 item 5 is done (DECISIONS 217): Zoltan tries the Night shift on one long lesson and one or two Shorts with
approved scripts, in the installed app. Held, not decided: the hook versions prompt
(`reports/prompts/ITV-hook-variants-prompt.md`), which may belong to a separate Instagram app. Later, only when Zoltan
says so: item 6, cloud render. Phase 9 (macOS build on a Mac) stays open.
