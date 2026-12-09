Do item 5 of the order table in `docs/BUILD_PLAN.md` (the order of 2026-12-08, DECISIONS 208): the Night shift with the "script approved" gate. Zoltan started this himself on 2026-12-09, so the pause of DECISIONS 201 is over for this item. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

**Other sessions may work in `C:/Users/gdp/projects/IdeaToVideo`** and in other worktrees. Do not switch branches there and do not touch other worktrees. Make your own worktree from `origin/main`: `C:/Users/gdp/projects/IdeaToVideo-night`, branch `night-gate`. Before your final merge, fetch `main` again and merge it in.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, then `docs/BUILD_PLAN.md` (the order table and the Later list), then in `DECISIONS.md` only these numbers (Grep, the file is 200 KB): 182 (the Night shift as built), 184, 200 (the script gate; its "Shorts first" is replaced by this prompt, see Why), 201, 202, 203 (`scriptApproved`), 204, 205, 208, 214 (thumbnails), 215 (every AI failing says why), 216 (the Instagram track), and any other entry after 205 about rate limits or the Night shift.
3. The code: `app/src/lib/night.svelte.ts` and `app/src/lib/night.ts` (the shift, `nightCandidates`, the morning list), `app/src/lib/videoRun.ts` (`runRecipeVideo`), `app/src/lib/nextStep.ts`, the Night shift card on Today in `app/src/lib/channels/ChannelStudio.svelte`, `setGate` in `runner/project.mjs`, the runner commands `night-prepare` and `night-save`.

## Why

The Night shift is for any video, not only Shorts (Zoltan, 2026-12-08: "bármi kiadható legyen"). A long lesson, a Short, a playlist episode: whatever has a script I read and approved myself can be finished while I sleep. That approval is the strongest guard against inauthentic content on YouTube: a human decided every script. This replaces the "Shorts first" of DECISIONS 200; log the change as a new DECISIONS entry that names 200.

## What to build

1. **The gate.** The Night shift takes a video only if `project.json` has `scriptApproved` (set only by the Script tab's Approve, DECISIONS 203). Check it when the video is picked AND again right before it runs: the script may have changed in between (saving the script clears the field).
2. **Never write a script at night.** A video with no approved script is not made, not even its script. It goes on the morning list as "Waits for you: approve the script", with one button to its Script tab.
3. **Any format, my choice.** In the pick list every video with an approved script can be ticked, 16:9 and 9:16 alike, and all of them are ticked by default. The list shows each video's format and length so I see what the night will do; it is ordered by the playlist order and the date, with no format first. A video without an approved script is shown greyed, with the reason, and cannot be ticked. A long video takes longer to render: the card's time estimate must count each video's own length, so a night with two long lessons does not promise more than it can finish.
4. **The card says it plainly before Start:** how many videos will run, how many wait for a script approval, and the paid cost if any (ElevenLabs credits, as today). HeyGen and paid clips still never run at night, an avatar waits for the morning, as today (DECISIONS 182).
5. **A service that is out of quota does not stall the night.** If a paid service answers "quota out" or a hard rate limit (see the thumbnail 429 fix), that video goes to "Waits for you" with one plain sentence, and the shift goes on with the next video. Free paths stay as they are.
6. **The morning list** keeps Ready, Waits for you and Failed, and adds one line: "N videos were skipped: their script is not approved yet." Today's next step (`nextStep.ts`) reads the result as today.
7. **The preview.** The shift still approves the preview itself so that it can render, with the note that nobody has looked at it (DECISIONS 182). Nothing is published or sent.
8. Build nothing else: no cloud render, no inbox, no morning list across Identities, no thumbnails at night unless they already run there.

## Rules while building

- Reuse what exists; this is mostly a gate and a clearer card. `lib/api.ts` stays the only door to the core. Every user facing text plain, short, English.
- Tests: the gate (approved, not approved, approved then edited before the run), a 16:9 and a 9:16 video with approved scripts are both ticked and both run, the time estimate counts each length, a quota out answer moves on to the next video, a restart in the middle goes on from the last finished step. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Check it in the window: `scripts/ui-mock/` in the built in browser. One long 16:9 lesson and two Shorts: approve the long one and one Short, leave one Short unapproved, start the shift, read the morning list. Both approved videos must be ticked and made; the unapproved one waits.
- Build the Windows installer at the end from your worktree (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`; a fresh worktree first runs `node scripts/fetch-engine.mjs` and `node scripts/fetch-library.mjs` from the repo root). Copy it to `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/`, replacing the old one, so only the newest is kept.

## Finish

- Commit on `night-gate` with clear messages, merge it into `main` (fast forward, or a merge commit if needed), push `main`, delete the branch, remove your worktree. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (item 5 done, "Next step" at the bottom; the hook versions stay held, item 6 cloud render stays later).
- Tell me in Hungarian, in plain words: how I approve a script, what the card shows before Start, what I find in the morning, how to try it tonight on one long lesson and one or two Shorts, and the "Fájlok" block from my CLAUDE.md (installer path, repo folder, the open command).
