Do Phase 11, item 2 of IdeaToVideo: "the next step is always obvious", above all Keyword Research to Playlist. Run this only after item 1 (the new menu) is merged into `main`. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (rules: no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, then `docs/BUILD_PLAN.md` (Phase 11 and "Next step"), then in `DECISIONS.md` only these numbers (use Grep, the file is 200 KB): 200 (the strategy), 201 (the order), the entries item 1 added (the new menu), 121, 127, 128, 173, 174, 175, 176, 182, 183.
3. The report section on the Playlist: `reports/IdeaToVideo stratégia és felhő render.md`, chapter "0." (the part "A Playlist tízéveseknek") and the chapter "Javasolt menüszerkezet".

## The problem, in my words

I could not do Keyword Research on my own, and I could not see how a Keyword Research turns into a Playlist. Claude had to walk me through both, otherwise I would have got stuck. Afterwards it was not clear what to do next or when. Real case on my computer: Identity "ZG C2C" has `keyword-research.json` (2026-11-07, 20 GoHighLevel seeds, 120 keywords). The Planner made 2 playlists of 11 videos (`C:/Users/gdp/Documents/IdeaToVideo Projects/ZG C2C/_courses/`), all 22 exist as prepared ONE Videos with only brief, seed and packaging, no script, and nothing on screen told me so. Goal: I publish every day with full confidence, I always know the next step, and I only make strategic decisions. No outside help (no Claude chat) should ever be needed to go from "I have a topic" to "today's video is ready".

## What to build

The chain Keyword Research, Playlist Planner, created videos, Today's video, Night shift already exists end to end (see the report). Make it lead the user by itself:

1. **A "where am I" guide over the Playlist pages.** One short line of steps at the top of Keyword Research, Playlist Planner and Create Playlist File (for example: 1 Find what people search, 2 Plan the playlist, 3 Videos ready, 4 Make today's video), the current step highlighted, the done steps marked by word ("done", no icons that are emoji). This overrides DECISIONS 176 ("no numbers or buttons between pages"): log a new DECISIONS entry that says so and why.
2. **Every page ends with exactly one main next button and says where its result went.** After Keyword Research: "120 keywords saved for this Identity. Next: plan a playlist from them" (button opens the Planner with them loaded). After "Create N videos": "22 videos are ready under ONE Video, in playlist <title>. Next: write the script of lesson 1" (button opens lesson 1 on its Script tab). Use the real counts and names.
3. **Keyword Research explained for a first timer.** What a seed is, where good seeds come from (the Traffic Card of the Brand Channel Wizard, already read by the Planner), how many seeds to type, what the vidIQ credits cost before you press, how to read volume, competition and score (one sentence each), and a "Use the seeds of my Traffic Card" button when the card has them. Plain English, ten year old level, short.
4. **Today's video shows the step, not only the video.** The card says which playlist and lesson it is, what the next step of that video is (write the script, approve the script, voice, scenes, render, publish), with one button to it. When nothing is planned, it says: "Nothing planned. Plan a playlist (recommended) or make one video now." Ad hoc single videos must stay just as easy as today.
5. **A playlist overview.** For each playlist of the Identity: lessons in order with their state in words (prepared, script written, script approved, rendered, uploaded) and the next lesson marked. Put it where it fits best (the ONE Video page lists courses already, see `Projects.svelte`). Reuse what `night.mjs` and `tabs.ts` already compute.
6. **A "script approved" state** that the overview and Today's video show. Only the state and the button on the Script tab now; the Night shift gate that uses it is Phase 11 item 3, do not build that gate here, but keep the field ready for it (`project.json`, one clear name, log it).

The menu was rebuilt in item 1: build on it, use its page table in `pages.ts` for every next button, and do not move pages between menus again. Do not build anything new for the Night shift (it comes later), only keep it working.

## Rules while building

- Reuse what exists (`app/src/lib/planner/PlaylistPlanner.svelte`, `app/src/lib/tabs.ts`, `app/src/lib/Projects.svelte`, the Home components in `app/src/lib/channels/`, `runner/channels/night.mjs`). `lib/api.ts` is the only door to the core. A new runner command goes into `COMMANDS` in `app/src-tauri/src/runner.rs` too.
- Every user facing text: plain, short, English, no stack traces (`plainMessage`, `ErrorBox`).
- Check it in the window: `scripts/ui-mock/` runs the window in a browser; open it in the built in browser, go through the whole ZG C2C like case (keyword research done, 2 playlists of 11, nothing written) and a fresh Identity with nothing, and an ad hoc single video. Screenshots for yourself; fix what reads unclear.
- Tests: `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if you touched Rust. Add tests for the next step logic (which step a video is on, what Today's video says for each case).
- Build the Windows installer at the end (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`), delete old build outputs, keep only the newest installer.

## Finish

- Work on a branch `next-step-obvious`, commit with clear messages, then merge it into `main`, push `main`, delete the branch. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a new "Now" section in Hungarian, like the others), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (Phase 11 item 2 done, "Next step" at the bottom).
- Tell me in Hungarian, in plain words: what changed on screen, how I try it on my ZG C2C GoHighLevel playlists, and the "Fájlok" block from my CLAUDE.md (installer path, repo folder, the open command).
