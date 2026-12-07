Do Phase 11, item 3 of IdeaToVideo: the Night shift with the "script approved" gate. Start this only after Zoltan says the daily production by hand runs smoothly (DECISIONS 201). Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, then `docs/BUILD_PLAN.md` (Phase 11), then in `DECISIONS.md` only these numbers (Grep, the file is 200 KB): 182 (the Night shift as built), 184, 200 (Shorts first, the script gate), 201, 202, 203 (`scriptApproved`), 204, 205, and any entry after 205 about thumbnails, rate limits or the Night shift.
3. The code: `app/src/lib/night.svelte.ts` and `app/src/lib/night.ts` (the shift, `nightCandidates`, the morning list), `app/src/lib/videoRun.ts` (`runRecipeVideo`), `app/src/lib/nextStep.ts`, the Night shift card on Today in `app/src/lib/channels/ChannelStudio.svelte`, `setGate` in `runner/project.mjs`, the runner commands `night-prepare` and `night-save`.

## Why

I make the long videos by hand. The Night shift should finish the rest while I sleep, but only from scripts I read and approved myself. That is the strongest guard against inauthentic content on YouTube: a human decided every script. Shorts first.

## What to build

1. **The gate.** The Night shift takes a video only if `project.json` has `scriptApproved` (set only by the Script tab's Approve, DECISIONS 203). Check it when the video is picked AND again right before it runs: the script may have changed in between (saving the script clears the field).
2. **Never write a script at night.** A video with no approved script is not made, not even its script. It goes on the morning list as "Waits for you: approve the script", with one button to its Script tab.
3. **Shorts first.** In the pick list, the 9:16 videos with an approved script come first and are ticked by default. Long videos with an approved script are listed too, unticked, with one short line saying they are usually made by hand. A video without an approved script is shown greyed, with the reason, and cannot be ticked.
4. **The card says it plainly before Start:** how many videos will run, how many wait for a script approval, and the paid cost if any (ElevenLabs credits, as today). HeyGen and paid clips still never run at night, an avatar waits for the morning, as today (DECISIONS 182).
5. **A service that is out of quota does not stall the night.** If a paid service answers "quota out" or a hard rate limit (see the thumbnail 429 fix), that video goes to "Waits for you" with one plain sentence, and the shift goes on with the next video. Free paths stay as they are.
6. **The morning list** keeps Ready, Waits for you and Failed, and adds one line: "N videos were skipped: their script is not approved yet." Today's next step (`nextStep.ts`) reads the result as today.
7. **The preview.** The shift still approves the preview itself so that it can render, with the note that nobody has looked at it (DECISIONS 182). Nothing is published or sent.
8. Build nothing else: no cloud render, no inbox, no morning list across Identities, no thumbnails at night unless they already run there.

## Rules while building

- Reuse what exists; this is mostly a gate and a clearer card. `lib/api.ts` stays the only door to the core. Every user facing text plain, short, English.
- Tests: the gate (approved, not approved, approved then edited before the run), Shorts first ordering, a quota out answer moves on to the next video, a restart in the middle goes on from the last finished step. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Check it in the window: `scripts/ui-mock/` in the built in browser. Three Shorts: approve two scripts, leave one unapproved, start the shift, read the morning list. Then one long video with an approved script: it must be unticked by default.
- Build the Windows installer at the end (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`), delete old build outputs, keep only the newest installer.

## Finish

- Work on a branch `night-gate`, commit with clear messages, merge it into `main` (fast forward, or a merge commit if needed), push `main`, delete the branch. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (Phase 11 item 3 done, "Next step" at the bottom).
- Tell me in Hungarian, in plain words: how I approve a script, what the card shows before Start, what I find in the morning, how to try it tonight on 2 or 3 Shorts, and the "Fájlok" block from my CLAUDE.md (installer path, repo folder, the open command).
