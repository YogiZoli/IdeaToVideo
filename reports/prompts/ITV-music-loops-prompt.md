Give IdeaToVideo more background music moods: from 4 to 12, all made by code. Low priority, small job. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, and in `DECISIONS.md` (Grep, it is 200 KB) every entry that mentions `synth` or music.
3. `runner/providers/music/synth.mjs` (129 lines: `MOODS` with calm, warm, dark, bright; `loopSeconds`, `synthLoop`). Then find every place that lists or picks a mood: Grep for `MOODS`, `DEFAULT_MOOD`, `mood` in `runner/` and `app/src/` (the recipe's Music field, the Voice and music tab, the night shift, the presets).

## The rule that does not move

Music is synthesized by code, or my own files. Never download music, never copy a known song, chord progression by name or melody. Own chord loops, plain names. No brand or artist names anywhere.

## What to build

1. **8 new moods next to the 4**, 12 in all, each a short honest name and one line of "use it for": for example focus (steady, for tutorials), upbeat (quick pulse, for Shorts), tense (for a problem being explained), hopeful (for the turn to the solution), playful, cinematic, lofi (soft, swung pulse), and minimal (almost only a pad, under a dense voice). Pick the final 8 yourself if a better set fits the presets.
2. **A little more than chords where it is cheap:** a soft pulse or a simple arpeggio from the chord notes, a different pad colour per mood (the waveform mix, a filter), so moods sound different, not only higher or lower. Still loops without a seam, still the same loudness under the voice (check against the existing ducking), still deterministic from `seed`.
3. **Each preset gets a fitting default mood** (for example night-case-file to tense, soft-clay to playful), and the recipe can still override it.
4. **A preview:** wherever a mood is chosen in the window, a Play button plays 8 seconds of it, so I pick by ear, not by name.
5. Old projects and recipes that say calm, warm, dark or bright keep working unchanged.

## Check and tests

- Render each mood to a WAV in the scratch folder and listen through the numbers: no clipping, peak and loudness inside the range the existing moods use, the loop seam has no click (compare the last and first samples), length matches `loopSeconds`.
- A test in `runner/` for all 12: loops, loudness range, deterministic, unknown mood falls back to the default.
- `npm test` from the repo root, `npm run check` from `app/`. One real short render with a new mood (`node scripts/phase2/channel-e2e.mjs --work <dir>` or the smallest render test there is), listen that the voice stays on top.
- Build the Windows installer at the end (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`), delete old build outputs, keep only the newest installer.

## Finish

- Work on a branch `music-moods`, commit with clear messages, merge it into `main`, push `main`, delete the branch. Do NOT open a pull request: `build.yml` runs on `pull_request` and costs Actions billing.
- Update `STATUS.md` (a short "Now" section in Hungarian), `DECISIONS.md` (the next free number).
- Tell me in Hungarian, in plain words: the 12 moods with one line each, which preset uses which, and the "Fájlok" block from my CLAUDE.md with the folder of the 12 sample WAVs, so I can listen to them, and the installer path.
