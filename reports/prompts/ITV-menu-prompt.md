Do Phase 11, item 1 of IdeaToVideo: the new top menu. This is the first job of all: the app must work for daily, high volume use before anything new is built. Item 2 ("the next step is always obvious", Keyword Research to Playlist) runs after this one and builds on the new menu, so leave the Playlist pages where item 2 can find them. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, then `docs/BUILD_PLAN.md` (Phase 11), then in `DECISIONS.md` only these numbers (Grep, the file is 200 KB): 200, 201 (the order of 2026-12-07), 168, 169, 172, 173, 175, 179, 184.
3. The report chapter "Javasolt menüszerkezet" in `reports/IdeaToVideo stratégia és felhő render.md`.
4. The code: `app/src/lib/pages.ts` (top menu and pages), `app/src/lib/tabs.ts`, `app/src/App.svelte`, `app/src/lib/channels/ChannelStudio.svelte` (Home), `app/src/lib/night.svelte.ts`, `app/src/lib/transferList.ts`.

## Why

Today the menu shows how the app was built, not what I do each day. I open the app to make today's video. Everything else is set up once per Identity and then rarely touched. The menu must say that.

## The new menu (one row, max two levels, never a third)

1. **Identity selector** first, as today (the dropdown only switches the Identity).
2. **Today** (replaces Home): Today's video (item 2 will add its next step, leave room for one line and one button), Latest videos, the Night shift card exactly as it works today (move it, build nothing new for it: the Night shift comes later), and one small "Make a single video now" for ad hoc videos. Week batch moves here too, unchanged.
3. **Identity**, a dropdown with: Recipe, YouTube Channel (the YouTube Brand Channel Wizard), Voice and avatar, Footage, Manage Identity (add, duplicate, export, delete).
4. **Wizards**, exactly three: Design, Motion, Scenes. Nothing else lives there now.
5. **Playlist**: Keyword Research, Playlist Planner, Create Playlist File, the playlist overview from item 1.
6. **ONE Video**: the list of videos and the eight tabs of one video, unchanged.
7. **Publishing**: unchanged (Publishing Card, Thumbnail, PDT export).
8. **Settings**: unchanged, with Import & Export.

Also:

- Remove the "Direction" choice at the start of a new video where it only repeats what the recipe already says. Keep it where a recipe does not decide it, and log which.
- Keep one line about RecCut ("Edit a recording? Open RecCut.") where a recording would be expected, nothing more.
- Old links and saved state (last open page, deep links from item 1's next buttons, the Night shift) must still land on the right page. Map every old page id to its new place in one table in `pages.ts`, with a test. Item 2's next buttons will use this table.
- Nothing hides behind a switch, as before (DECISIONS 168).

## Rules while building

- Reuse the existing pages; this is mostly moving, not rewriting. `lib/api.ts` stays the only door to the core.
- Every user facing text plain, short, English.
- Check it in the window: `scripts/ui-mock/` in the built in browser. Walk through a day: open the app, Today shows today's video, make it, publish. Then a fresh Identity with nothing set up: the app must lead to Identity, Recipe first. Then the ZG C2C case (2 playlists of 11). Then an ad hoc video. Fix what reads unclear.
- Update `CLAUDE.md` of the repo (the paragraph about the top menu) so the next session reads the truth.
- Tests: `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed. Add a test for the page map and the old id redirects.
- Build the Windows installer at the end (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`), delete old build outputs, keep only the newest installer.

## Finish

- Work on a branch `menu-today`, commit with clear messages, then merge it into `main` with a fast forward (or a merge commit if needed), push `main`, delete the branch. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (Phase 11 item 1 done, "Next step" at the bottom: item 2).
- Tell me in Hungarian, in plain words: the new menu, where each old page went, and the "Fájlok" block from my CLAUDE.md (installer path, repo folder, the open command).
