# IdeaToVideo (ITV) and RecCut: factual inventory of the codebase (state on 2026-12-07)

Base folder for every source below: `C:/Users/gdp/projects/IdeaToVideo/` (repo `main`, last commit `cf29ec3`, 2026-12-01). Line numbers are as read on 2026-12-07. "D NNN" means entry NNN in `DECISIONS.md`. Sources are repo files, so links are file paths.

Note on freshness: the newest code change is DECISIONS 199 (commit `9f18cef`, 2026-12-01, "Free only everywhere, Shorts shown 9:16, recipe languages, Azure removed"). Entry 199 is NOT written in `DECISIONS.md` (it ends at 198) and `STATUS.md` was last updated 2026-11-19. Facts about 199 below come from the commit diff and `runner/recipe-complete.test.mjs`.

## 1. Top menu and every page of IdeaToVideo and of RecCut, as on screen today

### Takeaway
IdeaToVideo has 7 top menus (Home, ONE Video, Identity, Wizards, Playlist, Publishing, Settings) with 23 sub pages; RecCut has 4 menus (Home, Identity, Publishing, Settings) with 9 sub pages. Both are one Svelte source switched by `VITE_ITV_APP=editor` at build time.

### Cited Findings
- One flag decides which app is built: `EDITOR = import.meta.env.VITE_ITV_APP === "editor"` (Source: [app/src/lib/pages.ts:11-13](app/src/lib/pages.ts)).
- IdeaToVideo top menu, in order: Home, ONE Video, Identity, Wizards, Playlist, Publishing, Settings; "Video Recording Editing" was removed because it is RecCut now (Source: [app/src/lib/pages.ts:29-38](app/src/lib/pages.ts); D 184).
- IdeaToVideo pages per menu (Source: [app/src/lib/pages.ts:40-82](app/src/lib/pages.ts)):
  - Playlist: Keyword Research, Playlist Planner, Create Playlist File (all scope Identity).
  - Publishing: Thumbnail (Identity), PDT Connection (App).
  - Wizards: YouTube Brand Channel Wizard, CTA, Design (code id `look`, setup step `brand`), Motion, Scenes (all scope Identity).
  - Identity: YouTube Channel & Audience (steps audience, brandVoice, profile, youtube, landing, language), Audio Voice, AI Avatar, Footage, Dictionary, Manage Identity.
  - Settings: Health check, Connections, Import & Export, Folders, Backup, Account Plan, Legal (all scope App).
- Sub pages: Connections has AI Apps, AI Services, Which AI for which job, Remove all keys; Footage has Your footage, AI B-roll, Stock photos and videos, Free images (in RecCut only Your footage) (Source: [app/src/lib/pages.ts:111-124](app/src/lib/pages.ts)).
- Each menu has a one line note: Playlist "The plan of a whole channel, not of one video"; Wizards "For every video of this Identity"; Identity "Only for this Identity"; Settings "For the whole app, every Identity" (Source: [app/src/lib/pages.ts:126-132](app/src/lib/pages.ts)).
- IdeaToVideo Home, top to bottom: TodayVideo, Home (Latest videos, 5 newest), the line "To edit a recording, open RecCut.", ChannelStudio (The recipe card, A new video card, Week batch), NightShift (Source: [app/src/routes/+page.svelte:294-298](app/src/routes/+page.svelte); [app/src/lib/Home.svelte:14-41](app/src/lib/Home.svelte); [app/src/lib/channels/ChannelStudio.svelte:192-300](app/src/lib/channels/ChannelStudio.svelte)).
- The Identity switch is a dropdown in the top bar (right side, max 220 px), only lists and switches; add, duplicate, export, delete live on Identity, Manage Identity (Source: STATUS.md lines 42, 93; D 179, D 187).
- ONE Video page (Projects.svelte): the list of videos, "New ONE Video" form, "Restore from backup", and per course/playlist a lesson list with "Export Course Content Structure" (Source: [app/src/lib/Projects.svelte:160-261](app/src/lib/Projects.svelte)).
- A script video has 8 tabs: 1 Research (optional), 2 Script, 3 Voice and music, 4 Scenes, 5 Scene Timing (code `shots`), 6 Avatar (only counts with a HeyGen key), 7 Preview, 8 Your video (Source: [app/src/lib/tabs.ts:20-29](app/src/lib/tabs.ts); D 169, D 180).
- A recorded video has 3 tabs: Recording, Preview, Your video (Source: [app/src/lib/tabs.ts:32-36](app/src/lib/tabs.ts)).
- RecCut menu: Home, Identity, Publishing, Settings. Pages: Identity: Footage, Thumbnail photos; Publishing: Thumbnail, PDT Connection; Settings: Connections, Health check, Backup, Import & Export, Legal (Source: [app/src/lib/pages.ts:86-102](app/src/lib/pages.ts)).
- RecCut Home: "Today's recording", Latest videos, A new recording with "What did you record?" (Source: [app/src/routes/+page.svelte:289-291](app/src/routes/+page.svelte); [app/src/lib/editor/NewRecording.svelte:73-77](app/src/lib/editor/NewRecording.svelte)).
- Both apps show in the top bar whether a job runs and whether the lid may close (`lidState`), and a "Go on from where it stopped" button (Source: reccut/DECISIONS.md entry 7; STATUS.md line 53).
- The Thumbnail is not a video tab; it is Publishing, Thumbnail, for any video at any time, even before the video (Source: STATUS.md line 163; D 169).

### Inferences
- The menu has been reorganised at least four times in one month (D 119, 168, 175, 179, 184), so the page structure is still fluid and cheap to change (pure data in `pages.ts`).
- Home in IdeaToVideo carries six distinct jobs (today's work, recent list, recipe, new video, batch, night shift), which is where most of the product's daily flow is concentrated.

### Gaps
- No screenshot inventory of the installed app was made; layout claims come from code and STATUS, not from clicking the installed window (STATUS itself says the installed window was mostly not clicked).

## 2. What an Identity is, what is stored per Identity, and what is global

### Takeaway
An Identity is a folder under the app data `identities/<id>/` holding brand, audience, voice, avatar, the locked recipe, wizard outputs, keyword research and the Traffic Card. App level (global) holds UI, default AI provider and model, projects folder, the active Identity, backup, the plan tier, caches and keys (Identity can override keys and AI).

### Cited Findings
- Rule: what affects the look, voice, content or goal of a video is Identity; what concerns the machine, payment or work mode is App (Source: [docs/identity.md:17-44](docs/identity.md)).
- App level: UI language, projects root, active Identity, plan tier and Identity limit (in code, not config), default AI provider and model, keys (default), autopilot, caches (Chrome, engine, voice samples, avatar previews), backup folder (Source: [docs/identity.md:19-29](docs/identity.md)). The real `config.json` holds: activeIdentity, backup, defaults, llm, onboarded, projectsDir, schema, ui (read from the user's app data folder 2026-12-07).
- AI per job: `llm.perStep` with separate provider/model for steps such as script, scenes, texts (observed in config.json `llm.steps`); on screen "Which AI for which job" (Source: [app/src/lib/pages.ts:115](app/src/lib/pages.ts)).
- Keys live in the OS keychain, service `ideatovideo.<provider>`, App account `default`, an Identity may have its own key that wins (Source: [docs/identity.md:88-105](docs/identity.md)). Allowed key names: gemini, openrouter, claude, openai, deepseek, grok, elevenlabs, googlecloud, heygen, kie, vidiq, pixabay, unsplash, publishing ("azure" removed in D 199) (Source: [app/src-tauri/src/keys.rs:15-30](app/src-tauri/src/keys.rs)).
- `identity.json` schema top level: schema, id, name, folder, createdAt, llm, brand, channel, narrator, avatar, research, defaults. `channel` = audience, brandVoice, profile, youtubeUrl, landingUrl, ctaText, contentLanguage, humanize; `defaults` = scriptTemplate, targetLengthMin; `brand` = preset, logo, overrides; `narrator` = provider, voice; `avatar` = enabled, lookId, engine, style, position, size (Source: [runner/schema/identity.schema.json](runner/schema/identity.schema.json)).
- So the YouTube channel link is `channel.youtubeUrl` (0 or 1 channel per Identity), the CTA link is `channel.landingUrl` plus `channel.ctaText` (Source: same schema; [docs/identity.md:30-33](docs/identity.md); CLAUDE.md "one Identity has 0 or 1 YouTube channel").
- Files observed in a real Identity folder: `identity.json`, `recipe.json`, `keyword-research.json`, `traffic-card.md`, `traffic-card.wizard-original.md`, `channel-wizard.json`, `brand/` (`brand-identity-card.json`, `FRAME.md`), `motion.json`, `scenes.json`, `packs/` (e.g. a block pack), `cta.json`, `cta-last.json`, `segments/segments.json`, `dictionary.json`, `footage/`, `music/`, `photos/`, `stylesheets/<preset>/`, `icons-used.json`, `scene-history.json`, `last-used.json` (listing of the user's app data folder, 2026-12-07).
- `keyword-research.json` keys: seeds, keywords, failed, creditsUsed, at (observed); the Planner reads it (Source: CLAUDE.md "`<identity>/keyword-research.json`"; D 175).
- `cta.json` (schema `cta-profile/1`): slots (start/middle/end comment keywords, default GUIDE, COURSE, TRIGGER), modes per slot (e.g. `heygen` avatar or `segment` own clip), offers (the spoken text per keyword), endScreen (observed; D 127 names GUIDE, COURSE, TRIGGER as defaults).
- `motion.json` keys: transition, background, camera, pace, spokenWord, captions, scenes; `scenes.json` keys: preset, mix, off, icons, pictures (observed; [docs/wizards/motion.md](docs/wizards/motion.md); [app/src/lib/scenes/ScenesWizard.svelte:1-27](app/src/lib/scenes/ScenesWizard.svelte)).
- Identity export: one `<Name>.identity.zip` with identity.json and the folder files, never a key, videos not included (Source: [docs/identity.md:253-271](docs/identity.md)).
- Plan tiers: Solo (1 Identity) and Agency (unlimited) in `edition.rs`; today the build is Agency, Solo only reachable in debug builds until a licence file (Source: [app/src-tauri/src/edition.rs:42-63](app/src-tauri/src/edition.rs); [docs/identity.md:131-148](docs/identity.md); [app/src/lib/edition.ts:17-26](app/src/lib/edition.ts)).
- Videos are not inside the Identity folder: they sit in the projects folder (`projectsDir`); each video keeps a copy of the recipe in its `project.json` (Source: [runner/channels/recipe.mjs:4-6](runner/channels/recipe.mjs)).
- RecCut reads IdeaToVideo's settings, Identities folder and data folder; only `editor.json` is its own (Source: reccut/DECISIONS.md entry 2; D 184).

### Inferences
- The Identity folder already behaves like a portable "channel kit" (zip export), which is the natural unit for a template marketplace or done-for-you service.
- Licensing tiers exist in code but are not enforced in release builds; any paid plan needs that licence work (phase 4) first.

### Gaps
- No license server, payment or account system exists in the repo (only the tier switch); not verified beyond `edition.rs`.

## 3. The recipe: every field, its values, where it is shown and edited

### Takeaway
`<identity>/recipe.json` (schema `channel-recipe/1`) locks how every video of an Identity is made: Direction, Style, Voice, Avatar, Music, B-roll, Languages, Format, Free only, Length, Start. It is shown as tiles on Home and edited only through "Change the recipe" on Home (plus the New Identity dialog, which opens it); a few fields can be overridden per video.

### Cited Findings
- Fields saved by `normalizeRecipe` for a script recipe: schema, engine, preset, voice {provider, voice, name}, avatar {on, lookId, name, engine "avatar_iii", layout "overlay"}, music {on, source, mood}, broll {on}, targetLengthMin, format, shortSeconds (Shorts only), freeOnly, languages {source, voice, captions, screen}, start {text, research}, directions {script, recorded} (Source: [runner/channels/recipe.mjs:104-121](runner/channels/recipe.mjs)).
- Direction (engine): "Script to video" or "Edit a recording"; `ENGINES_READY = ["script","recorded"]` (Source: [runner/channels/recipe.mjs:25](runner/channels/recipe.mjs); [app/src/lib/channels/RecipeEditor.svelte:158-165](app/src/lib/channels/RecipeEditor.svelte)). The editor still shows this radio in IdeaToVideo although recordings moved to RecCut (the row is unconditional at lines 158-165).
- Style: a select of presets of the chosen engine, with description, template count and a "Show the style sheet" button (Source: [app/src/lib/channels/RecipeEditor.svelte:167-177](app/src/lib/channels/RecipeEditor.svelte)). Script styles: Motion Frames (default), 3D Explainer, Stick World, Archive Collage, Night Case File, Soft Clay Chronicle; recorded: Talking Head, Screen Recording, Screen Share, Profile Silhouette (Source: `runner/presets/*/preset.json`; `DEFAULT_PRESET = "motion-frames"` [runner/presets/index.mjs:21](runner/presets/index.mjs)).
- Choosing a style applies its `defaults`: Archive Collage, 3D Explainer, Stick World turn B-roll off; Night Case File: B-roll off, research on (forced, `factChecked`), mood dark; Soft Clay: B-roll off, research on (not forced), mood warm (Source: preset.json `defaults` of each; [app/src/lib/channels/RecipeEditor.svelte:79-80](app/src/lib/channels/RecipeEditor.svelte)).
- Voice kinds: `gemini` "Gemini (free with your Gemini key, no card; speaks Khmer)", `googlecloud` "Google Cloud (free up to a monthly amount, needs a card)", `kokoro` "Free voice on this computer (Kokoro, English only)", `elevenlabs` "My ElevenLabs voice" (Source: [runner/channels/recipe.mjs:23](runner/channels/recipe.mjs)). Gemini default voice Kore (Source: [app/src/lib/channels/RecipeEditor.svelte:89](app/src/lib/channels/RecipeEditor.svelte)); model `gemini-3.8-flash-tts`, 30 voices, free tier 10 requests a day, a Short is now one request, an 8 minute video about 3 (D 197, D 198). Azure removed in D 199 (commit `9f18cef`; `runner/recipe-complete.test.mjs:40`). A new Identity's default recipe voice is Kokoro unless the Identity has an ElevenLabs narrator (Source: [runner/channels/recipe.mjs:44-58](runner/channels/recipe.mjs)).
- Saving checks the voice speaks the voice language; Kokoro is refused for a non English voice language (Source: [runner/channels/recipe.mjs:87-92](runner/channels/recipe.mjs)).
- Avatar: checkbox On (needs a HeyGen key) and a look select; "HeyGen Avatar III, transparent, laid over the video as it comes: never cut, resized or moved. Uses your HeyGen credits; the price is asked first." (Source: [app/src/lib/channels/RecipeEditor.svelte:215-226](app/src/lib/channels/RecipeEditor.svelte)). Estimate 0.0167 to 0.0667 USD per second (Source: [runner/providers/avatar/heygen.mjs:18-20](runner/providers/avatar/heygen.mjs)).
- Music: On/off, source "Made by code, free" (`synth`) or "My own files" (`own`, files in `<identity>/music/`), mood select for synth (Source: [runner/channels/recipe.mjs:24,30-37](runner/channels/recipe.mjs); [app/src/lib/channels/RecipeEditor.svelte:250-266](app/src/lib/channels/RecipeEditor.svelte)).
- Moods are exactly calm (default), warm, dark, bright, each a hard coded 4 chord loop with root, bpm and pulse in `synth.mjs`; "The moods are plain chord loops, nothing borrowed" (Source: [runner/providers/music/synth.mjs:1-19](runner/providers/music/synth.mjs)). Why only those: the rule "Music and sound effects: synthesized by code, or Zoltan's own files. Never download music" (Source: CLAUDE.md, Clean room), and only four loops were written.
- B-roll: checkbox "On: moving footage under the sentences that name something you can see"; free order: public domain film, a free still moved in 2.5D on this computer, Pixabay; when on, the PaidClips panel (paid Kie AI clips) appears (Source: [app/src/lib/channels/RecipeEditor.svelte:270-279](app/src/lib/channels/RecipeEditor.svelte)).
- Languages (D 199): four selects, voice, captions, on screen, "The script is written in"; differing languages are translated and reviewed on the Script tab (Source: [app/src/lib/channels/RecipeEditor.svelte:281-298](app/src/lib/channels/RecipeEditor.svelte); [runner/channels/recipe.mjs:124-131](runner/channels/recipe.mjs)). 27 content languages incl. Khmer (D 195).
- Format: "Long form 16:9 (1920x1080)" or "Short 9:16 (1080x1920)" (Source: [app/src/lib/channels/RecipeEditor.svelte:300-306](app/src/lib/channels/RecipeEditor.svelte)).
- Free only: "Never use a paid service: no AI scene plan, no AI picture check, no HeyGen. The free way is used and the Preview tab says what was skipped." (Source: [app/src/lib/channels/RecipeEditor.svelte:307-312](app/src/lib/channels/RecipeEditor.svelte)). The script and B-roll search still use an AI key when present (D 192). D 199 makes it hold on the Scenes tab (plans by rule) and Preview (no AI picture check offered) (commit `9f18cef`, SceneGate.svelte and PreviewGate.svelte).
- Length: long form 1 to 30 minutes (default 8 or the Identity's default); Short 15, 30, 45, 60 or 90 seconds (default 60) (Source: [runner/channels/recipe.mjs:98-102](runner/channels/recipe.mjs); [runner/shorts/index.mjs:11-12](runner/shorts/index.mjs)).
- Start: "A pasted text is notes: turn it into a script" or "A pasted text is a finished script: use it as it is", plus "Research on" (locked on for a fact checked style) (Source: [app/src/lib/channels/RecipeEditor.svelte:327-336](app/src/lib/channels/RecipeEditor.svelte); [runner/channels/recipe.mjs:40-41](runner/channels/recipe.mjs)).
- Recorded side of the recipe asks only Style, Music, B-roll (if the preset allows), "A big word sits behind your head" (cut out), "Smooth cursor" (Source: [app/src/lib/channels/RecipeEditor.svelte:229-247](app/src/lib/channels/RecipeEditor.svelte); [runner/channels/recipe.mjs:66-81](runner/channels/recipe.mjs)).
- Where shown: Home's "The recipe of <Identity>" card with tiles (Style, Voice, Avatar, Music, B-roll, Languages, Free only, Length) and a primary "Change the recipe" button; each tile also opens the editor; a cost line under it (Source: [app/src/lib/channels/ChannelStudio.svelte:192-210](app/src/lib/channels/ChannelStudio.svelte); [app/src/lib/channels/channels.ts:108-165](app/src/lib/channels/channels.ts)). New Identity: "Create switches to it, and opens its recipe on Home" (STATUS.md line 42; D 187).
- Per video overrides: Home's "A new video" card has Format, Free only, Short length, Research (Source: [app/src/lib/channels/ChannelStudio.svelte:254-259](app/src/lib/channels/ChannelStudio.svelte)); the Voice tab picks the voice service per video, recipe unchanged (D 194). A video from the ONE Video list copies the recipe since D 196.
- Cost line logic: 0 USD when voice is free, avatar off and AI is Gemini; otherwise lists ElevenLabs credits, HeyGen credits, AI key credits (Source: [app/src/lib/channels/channels.ts:156-165](app/src/lib/channels/channels.ts)).

### Inferences
- The recipe is the product's core abstraction ("one channel, one way to make videos"); most fields are binary or a short enum, so it is a good candidate for a guided onboarding or a cloud side template.
- The mood list is a technical artefact (four hand written chord loops), not a product decision; more moods mean more code or own files.

### Gaps
- A recipe saved before D 199 has no `languages` field (observed in a real recipe.json); how old recipes get languages is via `cleanLanguages` defaults, not tested here.

## 4. The six styles: separate render styles or a shared motion graphics base? What a preset is, style sheets, adding a style

### Takeaway
The shared base is the pipeline and the render engine (HyperFrames HTML plus GSAP, rendered by headless Chrome), not Motion Frames. Motion Frames is one preset built from the HyperFrames registry and the Identity's block pack and brand; the other five each ship their own drawing pack (2D canvas or three.js) with their own colours and fonts, and ignore the Identity's Design and most of its Motion profile.

### Cited Findings
- A preset = one folder `runner/presets/<id>/` with `preset.json`: style sheet tokens (colours, fonts, shape, texture), 8 to 15 parameterised scene templates, shot rules (pacing, cutFrequency, camera, characters, sound). "Adding a preset is adding a folder; nothing else changes." (Source: [runner/presets/index.mjs:1-9,20-25](runner/presets/index.mjs); [docs/BUILD_PLAN.md:64-79](docs/BUILD_PLAN.md)).
- At runtime the LLM only outputs scene JSON that fills the templates; it is checked, repaired once, else filled by a rule without AI (Source: [docs/BUILD_PLAN.md:74-76](docs/BUILD_PLAN.md)).
- Motion Frames: "The motion graphics this app already makes: the channel's Brand colours and font, its Motion profile, and its own scene library", tokens `from: "brand"`, 13 templates, each `use` names the Identity block pack first (e.g. `zg-archetypes:hero`) then a bundled registry component (e.g. `titlecard-calm`), camera "The channel's Motion profile decides it" (Source: runner/presets/motion-frames/preset.json, read via node).
- The other five have their own pack (`pack/pack.json` plus `shared/*.js`): 3D Explainer three.js `world3d.js` (14 blocks); Stick World 2D canvas `stick.js` (14); Archive Collage 2D canvas `collage.js` plus Natural Earth `map-data.js` (15); Night Case File `nightfile.js` plus the map data (15); Soft Clay three.js `world3d.js` plus `clay.js` plus map data (15) (Source: `runner/presets/<id>/pack/pack.json`, read via node).
- `presetLook`: for any script preset whose tokens are not `from: "brand"`, the build uses the preset's own colours and fonts, plain cuts and no 2D camera; only the channel's captions and spoken word highlight stay from the Motion profile (Source: [runner/presets/index.mjs:96-107](runner/presets/index.mjs); D 149).
- "Your Motion wizard does not apply to this preset, because the camera belongs to the scene. Your captions do." (3D Explainer, STATUS.md line 359).
- Render engine pinned: hyperframes 0.8.181, gsap 3.15.0, @hyperframes/shader-transitions 0.8.181, three 0.180.0 ([engine/package.json](engine/package.json)); "the HyperFrames engine (the only render engine, DECISIONS 18)".
- Style sheet PNG: "rendered by code from its JSON tokens. A one-frame HyperFrames composition, photographed by the engine's own snapshot"; a `from: "brand"` preset takes the channel's Brand colours and fonts (Source: [runner/presets/stylesheet.mjs:1-5](runner/presets/stylesheet.mjs)). Shown by "Show the style sheet" in the recipe editor; cached per Identity in `stylesheets/<preset>/` (observed).
- Adding a style today is a developer task: a new folder, `checkPreset` validation, and for an own look a pack written by `scripts/preset-blocks.mjs` from a short list file (e.g. `make-stick-blocks.mjs`) (Source: [docs/BUILD_PLAN.md:318-330](docs/BUILD_PLAN.md); [runner/presets/index.mjs:27-50](runner/presets/index.mjs)). No UI to add a style exists (no page in `pages.ts` does it).
- Each new style took one build phase (phases 4 to 8, one a day on 2026-11-02/03) with its own e2e test (Source: STATUS.md lines 204-377).
- Shorts: all six styles get one shared vertical layer (`runner/shorts/vertical.mjs`, `build.mjs`), skinned per style (glass card for Motion Frames, turning cube for 3D, waving stick figure, torn paper, case file, clay shapes), because the packs draw on a fixed 1920x1080 stage (D 188).

### Inferences
- Commercially, "6 styles" are six real visual engines sharing one pipeline; Motion Frames is the only brandable one (Design wizard applies), the others are fixed looks.
- A "style marketplace" would need either a no-code template authoring tool (does not exist) or developer built packs.

### Gaps
- Exact share of code reused between packs (world3d.js is reused by Soft Clay; map-data.js by three presets) is known; the size of each pack in lines was not measured.

## 5. The wizards: list, what each does in plain terms, outputs, Motion vs Scenes

### Takeaway
Five wizards on the Wizards menu: YouTube Brand Channel Wizard (prepares the YouTube channel itself), CTA (comment keyword calls), Design (colours, fonts, shapes, logo), Motion (how scenes change and move), Scenes (what kinds of things are on screen). Motion is "how it moves"; Scenes is "what is on screen".

### Cited Findings
- On screen descriptions (WizardMap): Brand Channel "The channel itself: 13 questions, then the name ideas, the texts and the image prompts you paste into YouTube"; CTA "What it asks for: The keyword viewers comment, and who says it"; Design "How it looks: Colors, fonts and shapes"; Motion "How it moves: The change from one scene to the next, the background behind them, the camera"; Scenes "What is on screen: Words, icons, pictures or video, and which kinds of scene" (Source: [app/src/lib/wizard/WizardMap.svelte:8-14](app/src/lib/wizard/WizardMap.svelte)).
- YouTube Brand Channel Wizard: 13 questions (one per screen), optional Keywords screen (vidIQ deep research, one call per typed search, up to 20), Your kit (channel name ideas, tagline, channel description, about text, links, banner and logo image prompts, Channel keywords up to 500 chars, checklist), Preview and save into the Identity's fields and `traffic-card.md` (Evergreen Traffic Card v1), download .md. Never touches YouTube, makes no picture (Source: [docs/wizards/brand-channel.md](docs/wizards/brand-channel.md); [app/src/lib/channelwizard/ChannelWizard.svelte:55,212-216](app/src/lib/channelwizard/ChannelWizard.svelte); D 174, D 183). It is the in app version of the web lead magnet `yt-band-channel-wizard` (D 174).
- Design wizard steps: Start, Logo, Colors, Fonts, Shapes, Name on screen, Preview and save; output the Brand Identity Card (`brand/brand-identity-card.json`), 11 look presets, OFL fonts only (Source: [app/src/lib/brand/BrandWizard.svelte:22-29](app/src/lib/brand/BrandWizard.svelte); [docs/wizards/brand.md](docs/wizards/brand.md)). Dictionary (Identity menu) keeps script words in line (D 68).
- Motion wizard steps: Start, Scene changes, Background, Camera, Captions, Scene styles, Preview and save; output `motion.json` (`motion-profile/1`: transition, background, camera, pace, spokenWord, captions, scenes); a real 6 scene, 18 s draft render preview; built from HyperFrames' own registry transitions and shader transitions, "Saját mozgást nem írunk" (Source: [app/src/lib/motion/MotionWizard.svelte:21-28](app/src/lib/motion/MotionWizard.svelte); [docs/wizards/motion.md:1-37](docs/wizards/motion.md)).
- Scenes wizard steps: Start, Mix (percent of words, icons, pictures, video), Scene types (which built in components the AI may use), Extra scene designs (imported block packs), Icons (families; "the app ships 8700 line icons"), Pictures and video (sources: own footage, Pixabay, Unsplash, etc.), Check and save; output `scenes.json`; "How often the picture changes is set in the Motion wizard" (Source: [app/src/lib/scenes/ScenesWizard.svelte:1-27,126-207](app/src/lib/scenes/ScenesWizard.svelte); D 110).
- CTA wizard steps: Comment calls, What they get, Preview and save; output `cta.json` with three keyword slots (start, middle, end), each said by a HeyGen avatar or an own uploaded segment, plus end screen; HeyGen clip import is on Wizards, CTA (Source: [app/src/lib/cta/CtaWizard.svelte:21-24](app/src/lib/cta/CtaWizard.svelte); observed cta.json; STATUS.md line 167).
- Every Motion and Scenes choice shows a small CSS animation (`wizard/Demo.svelte`), illustrative only; the real look is the Motion wizard's sample video (D 170; STATUS.md line 168).
- Scope limit: Design and Motion (except captions) apply to Motion Frames only, because the five other script presets use `presetLook` (Source: [runner/presets/index.mjs:96-107](runner/presets/index.mjs)). The Scenes profile's `off` list filters which bundled components a template may use (Source: [runner/presets/index.mjs:118-121](runner/presets/index.mjs)).

### Inferences
- Concrete Motion vs Scenes difference: Motion = transitions between scenes, background, camera, pace, caption style (timing and movement); Scenes = content mix and which scene types, icon sets, picture sources (what fills each scene).
- Three of five wizards (Design, Motion, Scenes) mostly matter for one style out of six, which a UI reorganisation could reflect (e.g. show them only under Motion Frames).

### Gaps
- No usage data on which wizards are actually completed per Identity beyond the two Identities' files on this computer.

## 6. Playlist: Keyword Research, Planner, playlists, and the flow into videos

### Takeaway
Keyword Research (vidIQ) saves `keyword-research.json`; the Playlist Planner turns seeds plus keywords into an AI planned playlist of 8 to 16 videos, writes a Course Content Structure file and imports it as N prepared ONE Videos. They then show up automatically in Today's video and the Night shift's list, but nothing renders without a click (Make the video, or Night shift Start).

### Cited Findings
- Playlist pages: Keyword Research (uses vidIQ key), Playlist Planner, Create Playlist File (import of a Course or Playlist File) (Source: [app/src/lib/pages.ts:43-47](app/src/lib/pages.ts)). No numbers or buttons between pages (D 176).
- Planner steps: seeds from the Traffic Card or a typed topic, vidIQ research (credits shown before and after), AI plan "one video per strong keyword, 8 to 16" with volume and competition from vidIQ only, editable table (title, keyword, order, add, remove), AI outline (hook, teach, do, review), import preview, "Create N videos". The file is built in code (Source: D 127; [app/src/lib/planner/PlaylistPlanner.svelte:151-213](app/src/lib/planner/PlaylistPlanner.svelte), max 16 rows at line 198).
- Each created video gets `brief.json`, `seed.json` (lesson seed), `packaging.json` (title, description) and a `series` block in `project.json` (courseSlug, courseTitle, lessonId, playlistPosition, playlistCount, playlistId, playlistUrl) (Source: D 121). Bridge lines ("watch the previous one first", "next, watch...") are written by the app (D 128).
- The course import makes no recipe; the Night shift applies the Identity's recipe when it reaches a lesson (`night-prepare`) (Source: D 182 bullet "A playlist's lesson has no recipe until now"; [runner/main.mjs:1642](runner/main.mjs)).
- Today's video ranks: a queued Week batch video first (by position), then a playlist lesson (by playlistPosition), then the newest unfinished (Source: [app/src/lib/tabs.ts:104-116](app/src/lib/tabs.ts); D 173).
- Night shift groups candidates as "Playlist: <title>", "Week batch <date>", "Other videos", playlists first; finished and recorded videos excluded (Source: [runner/channels/night.mjs:14-38](runner/channels/night.mjs)).
- Upload stays manual in YouTube Studio; an "Uploaded" tick with the YouTube link is stored (`upload {at,url,videoId}`) (Source: D 127).

### Inferences
- The chain Keyword Research to Planner to N videos to Night shift is already end to end, but each hop needs a user click; there is no schedule or automatic start.

### Gaps
- Whether a lesson opened by hand from Today's video gets the recipe applied (D 196 covers `create-project`; course import is a different path) was not verified in code.

## 7. Week batch and Night shift

### Takeaway
Week batch writes 7 video ideas and scripts (or one video per pasted text, up to 7) and queues them; no voice, no render. Night shift renders selected videos one at a time to finished MP4 while the app is open and the computer on; the user picks which videos.

### Cited Findings
- Week batch: `WEEK = 7`; AI plans titles and angles avoiding already made titles, or pasted texts split on `---`; "No voice, no render, nothing published"; needs an AI key except for finished scripts; research on makes each stop at its brief (Source: [runner/channels/batch.mjs:14-30](runner/channels/batch.mjs); [app/src/lib/channels/ChannelStudio.svelte:276-300](app/src/lib/channels/ChannelStudio.svelte); D 144).
- Night shift: "pick videos, a whole playlist or a week's batch, press Start, in the morning they are ready to watch"; one at a time to the finished MP4; state in `<videos folder>/night-shift.json`, resumes after restart (Source: [docs/BUILD_PLAN.md:392-394](docs/BUILD_PLAN.md); [app/src/lib/night.svelte.ts:1-60](app/src/lib/night.svelte.ts)).
- "It runs in the window, with the app open, not in a service ... A closed lid or a shut-down still stops it; the per-job keep-awake only stops idle sleep. There is no clock: it starts when he presses Start." (Source: D 182).
- It approves the preview itself and adds a note that nobody looked at it; renders at quality "standard" (Source: [app/src/lib/night.svelte.ts:52-58](app/src/lib/night.svelte.ts)).
- Money at night: ElevenLabs and AI key run; HeyGen never (an avatar video waits); paid clips never; a fact checked video waits at its brief; one Identity per shift (Source: D 182; [app/src/lib/night.ts:24-28](app/src/lib/night.ts)).
- Morning list states: In line, Making it, Ready, Waits for you, Failed (Source: [app/src/lib/night.ts:30](app/src/lib/night.ts)).
- Recordings never run at night (Source: [runner/channels/night.mjs:27-28](runner/channels/night.mjs)).
- "Later" list (not built): Inbox (watched Google Drive folder per Identity feeding the night shift), morning list across Identities (Source: [docs/BUILD_PLAN.md:430-438](docs/BUILD_PLAN.md)).

### Inferences
- The night shift is the closest thing to "automation" in the product, and it is bound to an always on, awake desktop; this is the main pain a cloud render or server side queue would remove.

### Gaps
- No measured length of a real full night (STATUS: "Not tried: a real night with a real AI and ElevenLabs").

## 8. Rendering: local only, timings, cloud options, requirements

### Takeaway
Rendering is 100% local: the pinned HyperFrames CLI drives a pinned chrome-headless-shell and the bundled ffmpeg. Measured speed is roughly 1.8x to 3.3x the video length in draft quality (an 8 minute video about 16 minutes on Motion Frames pace). ITV has no cloud render code; the pinned engine 0.8.181 contains `cloud` (HeyGen hosted), `lambda` and `cloudrun` commands, but the last two need packages that are not installed.

### Cited Findings
- "gates/render: the render, once, locally (0 tokens)"; it runs `hyperframes render -o <tmp> --quality <q>` in the project's `build/` folder, default quality "standard" (Source: [runner/gates/render/index.mjs:1-4,58-80](runner/gates/render/index.mjs)).
- Browser: the pinned chrome-headless-shell that hyperframes downloads into `<data>/hyperframes-home`, fallback installed Google Chrome, never Edge; ffmpeg bundled (`HYPERFRAMES_FFMPEG_PATH`) (Source: [runner/tools.mjs:1-15,80-121](runner/tools.mjs)). ffmpeg is the BtbN GPL build on Windows (8.1.2), ffmpeg-static 6.1.1 on macOS (Source: STATUS.md line 901; [docs/BUILD_PLAN.md:291](docs/BUILD_PLAN.md) open licence question).
- Render timings (draft quality unless noted): Motion Frames/3D Explainer 43 s in about 86 s, "so 8 minutes is about 16 minutes"; Stick World 61 s in 110 s; Archive Collage 69 s in 160 to 230 s; Night Case File 60 s in 130 s; Soft Clay 62 s in 140 s; installed copy 17.6 s in 41 s; early pilot "kb. 2,2 perc gépidő videópercenként" (Source: STATUS.md lines 217, 253, 291, 326, 358, 197, 913). A 2.5D B-roll parallax clip renders in about 70 s each (Source: [docs/BUILD_PLAN.md:150-152](docs/BUILD_PLAN.md)).
- Full audit with real renders: about an hour, 13 real renders, 0 USD (Source: STATUS.md line 193; CLAUDE.md Commands).
- Local models (each downloaded once into a shared folder, pinned by hash): Kokoro 82M ONNX (free voice), Whisper Base ONNX (speech to words), Depth Anything V2 Small (2.5D), MODNet (person cut out) (Source: [runner/providers/tts/kokoro.mjs:19](runner/providers/tts/kokoro.mjs); [runner/recorded/whisper.mjs:1-16](runner/recorded/whisper.mjs); [runner/broll/depth.mjs:14](runner/broll/depth.mjs); [runner/recorded/matte.mjs:17](runner/recorded/matte.mjs); [runner/health.mjs:119-122](runner/health.mjs)).
- Health check items: keys, ffmpeg, engine, browser, library, the four models, disk space (projects, render temp, app data), internet (Source: [runner/health.mjs:110-126](runner/health.mjs)).
- Node runner: one command per process, JSON in on stdin, started by the Rust core (Source: CLAUDE.md folder map). Installer about 110 MiB; engine 105 MB (Source: STATUS.md line 123; [app/src-tauri/engine/ENGINE.json](app/src-tauri/engine/ENGINE.json)).
- Pinned engine CLI contains `cloud` ("Render HyperFrames compositions on HeyGen's cloud infrastructure ... without spinning up Chrome or ffmpeg on your machine", auth via `hyperframes auth login`, `HEYGEN_API_URL` default https://api.heygen.com), `lambda` (AWS, `hyperframes lambda deploy/render/render-batch`) and `cloudrun` (Google Cloud Run, `deploy --project`, `render-batch`) (Source: `engine/node_modules/hyperframes/dist/cloud-JCWNMKXC.js`, `lambda-IMORFJHN.js`, `cloudrun-2BKGY53X.js`).
- `lambda` and `cloudrun` require optional packages `@hyperframes/aws-lambda` and `@hyperframes/gcp-cloud-run`; only `@hyperframes/shader-transitions` is installed under `engine/node_modules/@hyperframes/` (Source: grep of `missingPackageMessage` in those files; directory listing).
- No ITV code calls `cloud`, `lambda` or `cloudrun`; a grep of `runner/`, `app/src/`, `app/src-tauri/src/` found none (Source: grep 2026-12-07).
- Render writes to a short temp folder then copies `.part` and renames, to avoid Windows path limits and half files (Source: [runner/gates/render/index.mjs:41-57,84-95](runner/gates/render/index.mjs)).

### Inferences
- A cloud render adapter would slot in at one function (`renderVideo` calls `run(["render", ...])`), since the build folder is already a self contained HyperFrames project.
- `hyperframes cloud render` is the shortest path (already in the pinned binary) but bills through a HeyGen account; Lambda/Cloud Run need the extra packages and the user's or the vendor's cloud account.

### Gaps
- Real render time for a full 8 minute video at "standard" quality is not recorded anywhere found; figures are draft quality on short clips.
- Whether `hyperframes cloud render` in 0.8.181 supports the app's bundled fonts, local assets and three.js packs was not tested.

## 9. B-roll, AI generation, license ledger, free vs paid per video

### Takeaway
B-roll goes cheapest first: public domain or CC0 video, a free still moved in 2.5D locally, Pixabay, then paid Kie AI hero clips only after approval and within a per Identity budget. Every external asset is logged in `assets_license.json`. A video can be 0 USD end to end.

### Cited Findings
- Order a) PD/CC0 video (Prelinger, NASA, Wikimedia), b) 2.5D parallax of a CC0/PD still with Depth Anything V2 Small, c) Pixabay ("free license, not CC0"), d) Kie AI paid video for hero moments only (Source: [docs/BUILD_PLAN.md:104-152](docs/BUILD_PLAN.md)).
- Kie AI models: Seedance 1.0 Lite, 0.01/0.0225/0.05 USD per second at 480p/720p/1080p, 5 s clips; Z-Image picture moved in 2.5D at 0.004 USD per picture; HeyGen Video 1 at 0.02/0.03/0.09 USD per second (Source: [runner/generate/index.mjs:27-80](runner/generate/index.mjs)).
- Paid budget per channel: off by default, max USD per video (default 1, 0 to 100) and per month (default 5, 0 to 1000) (Source: [runner/broll/settings.mjs:23-35](runner/broll/settings.mjs)). Nothing is spent until approved on the Preview tab (BUILD_PLAN phase 1b).
- Kie AI terms do not state output ownership; "ask support@kie.ai for written confirmation before a paid clip goes into a monetized video" (open) (Source: [docs/BUILD_PLAN.md:123-136](docs/BUILD_PLAN.md)).
- Ledger licences: CC0, Public Domain, No known restrictions (LoC), US federal work, Pixabay, Kie AI terms, HeyGen terms, Gemini terms, Google Flow own generation, Own generation outside tool (Source: [runner/assets/license.mjs:12-27](runner/assets/license.mjs)).
- Avatar: HeyGen `avatar_iii` only, transparent, composited 1:1 (Source: CLAUDE.md rules; [runner/channels/recipe.mjs:109-110](runner/channels/recipe.mjs)).
- What costs money per video: ElevenLabs voice, HeyGen avatar, a non Gemini AI key, paid Kie clips; otherwise "0 USD. Script and scene plan on Gemini's free tier. Free voice, music by code, render on this computer." (Source: [app/src/lib/channels/channels.ts:156-165](app/src/lib/channels/channels.ts)).
- Text AI options: Gemini (default free), OpenRouter (D 199: picks the best ":free" model, DeepSeek and Qwen first, 50 requests a day free), Claude, OpenAI, DeepSeek, Grok (Source: [runner/providers/llm.mjs:20-27](runner/providers/llm.mjs); commit `9f18cef`).
- Open licence questions for the shipped toolchain: FFmpeg GPL build, GSAP's own licence, libvips (LGPL) inside the engine (Source: [docs/BUILD_PLAN.md:285-297](docs/BUILD_PLAN.md)).

### Inferences
- The "0 USD per video" promise rests on Gemini's free tier (10 voice requests a day, AI text limits) and local rendering; heavy users hit free tier quotas first (D 198 was exactly that).

### Gaps
- No per video cost log exists ("A cost and time log: later", [docs/BUILD_PLAN.md:438](docs/BUILD_PLAN.md)).

## 10. Shorts 9:16 status

### Takeaway
Shorts are built and tested: every script style renders 1080x1920, 15 to 90 s, with its own vertical layout, avatar ordered 9:16, and Short specific publishing texts. D 199 fixed Shorts previews showing cut to 16:9.

### Cited Findings
- Format in recipe and per video; a Short is 15/30/45/60/90 s; safe areas: nothing in the lower 20% or right 12% (Source: [runner/shorts/index.mjs:7-17](runner/shorts/index.mjs); D 188).
- Real 9:16 renders of all six styles plus a Khmer captioned Short passed (132 steps, `scripts/phase2/shorts-e2e.mjs`) (Source: STATUS.md line 46).
- Publishing Card for a Short: one title line, a description of about 200 characters, `#Shorts` plus up to four hashtags; PDT export unchanged (long form) (Source: D 188).
- D 199: "a Short: its pictures are 9:16, shown whole, never cut to 16:9" on the Preview tab (Source: commit `9f18cef`, PreviewGate.svelte `vertical` prop).
- B-roll and own footage on a Short are cut to 9:16 from the middle (D 188).
- RecCut output is 16:9 only (Source: reccut/STATUS.md End goal; CLAUDE.md "a recording in, a 16:9 MP4").

### Inferences
- Shorts are the most recent, least field tested area (one real classroom run on 2026-11-18 triggered the whole fix plan).

### Gaps
- No automatic long video to Shorts clipping exists; a Short is made from its own script.

## 11. RecCut: what it does, pages, done vs todo

### Takeaway
RecCut edits a recording into a 16:9 MP4 and Publishing Card locally: words by Whisper, cuts of silences, fillers and repeated takes, zoom to clicks, bubbles, B-roll from own footage, optional paid HeyGen avatar bubble. Built, installed and reliability hardened; untested with real paid avatar, real Loom file and on Mac.

### Cited Findings
- Six "What did you record?" kinds: Screen only; Screen with my face in a bubble (two files or one file with the bubble); Talking head; Screen and camera, switching; Profile silhouette; Screen with an AI avatar bubble (Source: [app/src/lib/editor/kinds.ts:10-17](app/src/lib/editor/kinds.ts)).
- Each kind = a Recorded preset plus a bubble; one file bubble marked once on the first frame, pinned outside the zoom; AI avatar bubble off by default, `avatar_iii`, price on the button, or a HeyGen clip, or an outside lip sync clip; own Footage as B-roll per video, off by default (Source: reccut/DECISIONS.md entry 4; D 184).
- Recorded engine features: local transcription with word timestamps, cut silences, filler words and repeated takes (keep the last good take), talking head big words and chapters, optional person cut out, screen zoom and smooth cursor, screen share layout switching about every 8 s, profile silhouette (Source: [docs/BUILD_PLAN.md:155-179](docs/BUILD_PLAN.md)).
- Reliability work: lid state line, sleep detection (`computer_slept`), "Go on from where it stopped", disk room checks, plain sentences for damaged files, diagnostics zip with both logs (Source: reccut/DECISIONS.md entry 7; D 186).
- Fix 2026-12-01: "Cannot allocate memory" past about 100 cuts fixed with a balanced select expression (Source: commit `fbf58d5`).
- Own identity: name RecCut, id `app.reccut.desktop`, coral scissors icon; code also pushed to github.com/YogiZoli/RecCut (Source: D 185, D 186).
- Not tried: real HeyGen avatar bubble, real external lip sync clip, a real Loom file, Mac build (Source: [reccut/STATUS.md](reccut/STATUS.md)).
- Next step: Zoltan tries all six kinds with own files; first Mac build on a MacBook (Source: [reccut/STATUS.md](reccut/STATUS.md)).
- Later (not built): a documentary style for recordings, where real online material is allowed (D 179; [docs/BUILD_PLAN.md:436](docs/BUILD_PLAN.md)).

### Inferences
- RecCut competes with tools like Descript or OpenScreen on "talking head and screen recording cleanup"; its distinct angle is fully local, 0 USD processing.

### Gaps
- No user other than the developer has used RecCut per the docs.

## 12. Open phases and next step

### Takeaway
All build phases 0 to 8 and 10 are done; only Phase 9 (macOS build on a real Mac) is todo. The documented next step is still "Zoltan tries a Khmer Short with Azure", which is stale because Azure was removed in D 199.

### Cited Findings
- Phase 9 macOS build: "Status: todo", must be done on a Mac with Claude Code, no CI (Source: [docs/BUILD_PLAN.md:281-283](docs/BUILD_PLAN.md)). An unsigned Apple Silicon build was made once on GitHub Actions by hand; nobody ran it on a real Mac (STATUS.md line 98; D 181).
- Phase 10 (fix plan of 2026-11-19, 9 items) all done (Source: [docs/BUILD_PLAN.md:408-428](docs/BUILD_PLAN.md)).
- "Next step: Phase 10 is done ... Zoltan tries a Khmer Short with Azure in the installed app. Then Phase 9" (Source: [docs/BUILD_PLAN.md:440-445](docs/BUILD_PLAN.md)). Azure was removed in commit `9f18cef` (D 199), so this line is out of date.
- Later list (nothing built): Inbox via local Google Drive folder, morning list across Identities, documentary style for recordings; not for this app: published video numbers (belongs to PDT), cost and time log later (Source: [docs/BUILD_PLAN.md:430-438](docs/BUILD_PLAN.md)).
- Open decisions for Zoltan: FFmpeg GPL, GSAP licence, libvips, Unsplash, Kie AI output ownership, Prelinger real people, Gemini thumbnails (Source: [docs/BUILD_PLAN.md:285-300](docs/BUILD_PLAN.md)).
- Still open user tries: one video per new style with a real AI (Source: [docs/BUILD_PLAN.md:442-445](docs/BUILD_PLAN.md); STATUS.md lines 232-234).
- Phase 4 "kiadás" (release): README done, "the rest later" (licence, distribution) (Source: STATUS.md line 7).
- Test counts at last STATUS: Node 755 green, audit 823 green in 36 min, 0 USD (Source: STATUS.md line 14).

### Inferences
- The product is feature rich but has had almost no real AI and no external user testing ("Not tried: a real AI on the plan" repeats across every style), so quality of AI output per style is unknown.

### Gaps
- DECISIONS 199 and STATUS after 2026-11-19 are undocumented; anything changed on 2026-12-01 beyond the commit message and test file is inferred from the diff.

## 13. Lead magnet notes and the Instagram "channel creator" quiz (outside ITV)

### Takeaway
Found. The lead magnet ideas live mainly in the persona documents in `C:/Users/gdp/projects/zg-life-ops/personas/` (12 lead magnets for Persona B, 5 for Persona A) and in a status note in Downloads. The quiz like Instagram channel creator is "Instagram Profile Builder (scorecard, account builder and bio builder in one app)", item 7 of Persona B, decided 2026-11-22; Persona A has a simpler "Instagram bio builder". No built code for it was found.

### Cited Findings
- `C:/Users/gdp/projects/zg-life-ops/personas/Persona-B-Online-Marketer-v34-FINAL.md` (saved 2026-11-22, v34, "12 lead magnets"), dimension 19 "Magnet", lines 139-161: 1 Freedom Calculator, 2 GHL Income Calculator, 3 Offer Card extended into an offer builder AI app, 4 Comment to DM one pager, 5 Carousel Studio, 6 30 day build in public calendar (with captions and hashtags), 7 Instagram Profile Builder (first question: do you already have an account; if yes it scores it, inspired by a social media scorecard, saves the profile data to the HighLevel contact and rebuilds it; if not it builds from scratch: name field, bio, highlights, first posts; opt-in at the end to download), 8 Hero Character Builder (Attractive Character, manifesto, Epiphany Bridge), 9 Lead magnet maker app, 10 Build log to carousel, 11 Build in public one pager PDF, 12 Agency OS one pager PDF. "Not now: the Brand Channel wizard (YouTube channel builder, already built) as a lead magnet."
- Same file line 17 and 170-173: Instagram is simpler to start with (shorter videos, native GoHighLevel connection, native comment to DM), final decision "Instagram and YouTube both, built at the same time".
- `C:/Users/gdp/projects/zg-life-ops/personas/Persona-A-Real-Expert-v26-FINAL.md` (v26, 2026-11-22), lines 89-100: lead magnets for a local expert: Carousel Studio, Comment to DM one pager PDF, Offer Card as a HighLevel AI app, Instagram bio builder (name field with main search word, bio, highlights, first 3 post themes), 30 day post calendar; dropped items listed.
- `C:/Users/gdp/Downloads/Template 1 Lead Magnets Status and Handoff Order.md` (2026-10-10): table of 5 lead magnets: Freedom Calculator (done), GHL Passive Income Calculator (done), Brand Channel wizard (not built then, questionnaire refining a prompt, output text or IdeaToVideo brief), YT Flywheel Creator (questionnaire on the yt-flywheel-team agents), Offer Card plus Course Outliner; common gap: one standard opt-in gate (GHL form, tag, delivery email); proposed chat order A to E.
- `C:/Users/gdp/Downloads/00-START-HERE-STRATEGY-STATUS-2026-11-23.md`: offer tiers (Starter 97 USD with 30 posts a month and comment to DM; Growth 297 USD with carousels and a lead magnet), Persona B "12 lead magnets", comment keywords GUIDE, TRIGGER, CAROUSEL, Instagram posts scheduled in Ownify (lines 25-26, 44, 85-86).
- Other related files: `C:/Users/gdp/projects/yt-band-channel-wizard/README.md` (the live YouTube Brand Channel Wizard lead magnet, a "prompt pack" with no AI calls, ends in the Evergreen Traffic Card); `C:/Users/gdp/projects/freedomOS/_archive/NEW_LEAD_MAGNET_RAW.md` (fill in template for a one page PDF lead magnet "The AI Content Machine"); `C:/Users/gdp/projects/design-system/tools/lead-magnet-pdf/` (Python PDF generators: checklist.py, miniguide.py, playbook.py); `C:/Users/gdp/projects/email-list-building/skills/` (list building and PDF lead magnet agents); `C:/Users/gdp/Downloads/Instagram Comment-to-DM ONEPAGER GUIDE.pdf`; `C:/Users/gdp/Downloads/Instagram-Carousel-Recreator-Browser.md` (a skill for researching and recreating Instagram carousels); `C:/Users/gdp/Downloads/Lead Magnet Exmples/` (sample PDFs); `C:/Users/gdp/Downloads/4-lead-magets/` (PNG mockups of offer card, launch and email templates); Word files `Elevenreads TEMP Lead Magnet Pack End-to-end.docx` and `Elevenreaders temp Lead Magnet válaszok v1.docx` in Downloads (not opened).
- Searches for "ManyChat" and "Channel Creator" found nothing outside this research folder; `C:/Users/gdp/Documents` showed no lead magnet files by name.

### Inferences
- The Instagram Profile Builder is conceptually the Instagram twin of the YouTube Brand Channel Wizard (questions, score, kit, opt-in), so the ITV wizard's code (`runner/channelwizard/kit.mjs`) is a reusable pattern.

### Gaps
- The two .docx lead magnet files in Downloads were not opened (binary Word); they may hold more detail on the lead magnet pack.
- No Drive documents were searched (e.g. "Doc 23 Strategy Session 2026-10-09 Decisions v2" is referenced but lives in Google Drive).
