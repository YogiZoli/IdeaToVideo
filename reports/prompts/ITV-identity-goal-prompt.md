Do Phase 11 of IdeaToVideo, the item "The Identity's goal": one goal per Identity that every video uses by itself. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

**Another session may be working in `C:/Users/gdp/projects/IdeaToVideo` right now** (the thumbnail fix). Do not switch branches there. Make your own worktree from `origin/main`: `C:/Users/gdp/projects/IdeaToVideo-goal`, branch `identity-goal`, and work only in it.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, then `docs/BUILD_PLAN.md` (Phase 11), then in `DECISIONS.md` only these numbers (Grep, the file is 200 KB): 50, 51, 53 (the comment calls and the end screen), 174 (the Traffic Card), 200, 201, 203, and every entry after 203.
3. The code as it is today, so you reuse it:
   - `runner/cta/` (`profile.mjs`, `catalog.mjs`, `make.mjs`, `segments.mjs`): the Identity's comment calls in `<identity>/cta.json`, with an offer sentence per keyword.
   - `config.channel.landingUrl` and `config.channel.ctaText` (Settings, `app/src/lib/ConfigSection.svelte`, `app/src/lib/catalog.ts`, `app/src/lib/steps.ts`).
   - `runner/gates/script/index.mjs` (`script.publishing.landingUrl`), `runner/gates/render/publish.mjs` (the Publishing Card, `comments.txt`), `runner/gates/render/youtube.mjs` (the description).
   - `runner/channelwizard/kit.mjs` (the YouTube Channel wizard's links: gift, course, site).
   - The Identity menu: `app/src/lib/pages.ts`.

## Why

One channel, one goal (DECISIONS 200). Today the link a viewer should click is spread over Settings, the comment calls and the wizard, or it is missing, and I type it per video. I want to say once per Identity what a viewer should do after the video, and every video says it by itself: the hand made ones today, the Night shift ones later.

## What to build

1. **The goal, one per Identity**, in a small file of the Identity (choose the name, for example `<identity>/goal.json`, with a schema): the kind (free lead magnet, paid offer, affiliate link, or just subscribe), its name in my words ("the free GoHighLevel starter checklist"), the link, and one sentence on what the viewer gets. Optional: a comment keyword for it.
2. **Where I set it:** a new page under the Identity menu, "Goal", short and plain. It offers to fill itself from what already exists: the YouTube Channel wizard's gift, course or site link, the Settings landing URL and "What viewers get there", an offer sentence in `cta.json`. It must make sense to a first timer in one screen.
3. **Every video uses it by itself:**
   - the script's end call (and the CTA slots, if a slot has no offer of its own);
   - the description's first link (`youtube.mjs`);
   - the Publishing Card, with a new **pinned comment** ready to paste (one or two lines, the goal and its link, with the keyword if there is one);
   - `comments.txt` (reply to the keyword with the goal's link).
4. **A video may set its own goal** (for example a lesson with its own worksheet), on the Script tab or in the brief, in one place. Without one it uses the Identity's goal.
5. **One source of truth.** The old `config.channel.landingUrl` and `ctaText` must not fight the goal. Move them into the goal once (a migration that keeps old projects working), and let Settings point to Identity, Goal. Log what moved in DECISIONS.md.
6. **An affiliate link is marked as one.** When the kind is affiliate, the description and the pinned comment carry a short plain disclosure line ("Affiliate link: I may earn a commission."). No other text about sources in the description.
7. **Today and the next step.** An Identity with no goal gets one quiet line on Today ("Set the goal of this Identity"), never a blocker: a video can still be made without one.
8. Build nothing else: no lead magnet builder, no Instagram, no Night shift change, no music.

## Also update the order in the docs (Zoltan, 2026-12-07)

In `docs/BUILD_PLAN.md`, Phase 11: after the hand made tests and their fixes the order is (1) the Identity's goal, (2) the Instagram track, (3) the Night shift with the script gate (its prompt: `reports/prompts/ITV-night-shift-prompt.md`), (4) cloud render. The music moods go to the backlog under "Later", not in Phase 11. Log this order in DECISIONS.md.

## Rules while building

- Reuse what exists; `lib/api.ts` stays the only door to the core. A new runner command goes into `COMMANDS` in `runner.rs` too. Every user facing text plain, short, English.
- Tests: the goal file (read, write, schema), the migration from the old Settings fields, a video with its own goal, the description and the pinned comment for each kind (with and without a keyword, the affiliate disclosure), Today's line. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Check it in the window: `scripts/ui-mock/` in the built in browser. The ZG C2C case: set the goal from the wizard's gift link, make the Publishing Card of lesson 1, read the description and the pinned comment. Then a fresh Identity with no goal: Today shows the quiet line, a video still runs.
- Build the Windows installer at the end (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/` of your worktree). Copy the new installer to `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/`, replacing the old one, so only the newest one is kept.

## Finish

- Commit on `identity-goal` with clear messages, merge into `main` (fast forward, or a merge commit if needed: other sessions may have pushed), push `main`, delete the branch, remove your worktree. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (this item done, "Next step" at the bottom: the Instagram track).
- Tell me in Hungarian, in plain words: where I set the goal, what a video says with it, what the pinned comment looks like for ZG C2C, and the "Fájlok" block from my CLAUDE.md (installer path, repo folder, the open command).
