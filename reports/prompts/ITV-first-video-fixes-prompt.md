Fix what broke in my first real hand made video (2026-12-07, ZG C2C, lesson 1 "What Is GoHighLevel? Explained for Coaches and Course Creators"). The video never finished. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

**Start only after the thumbnail fix (branch `thumbnail-429`, DECISIONS 206) is merged into `main`**: it changed the AI chain (`runner/providers/llm.mjs`, `runner/providers/retry.mjs`) and the job lanes (`app/src-tauri/src/jobs.rs`), which you build on. Other sessions may work in `C:/Users/gdp/projects/IdeaToVideo`: make your own worktree from `origin/main`, `C:/Users/gdp/projects/IdeaToVideo-fixes`, branch `first-video-fixes`, and work only there.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, `docs/BUILD_PLAN.md`, `docs/AUDIT_REPORT.md`, and in `DECISIONS.md` (Grep, 200 KB) the entries about the AI chain, the scene plan and its free fallback, the visual check, the preview, the avatar (HeyGen `avatar_iii`, looks, slots), the render and progress, and 200 to 206.
3. My log: `C:/Users/gdp/AppData/Local/app.ideatovideo.desktop/logs/2026-12-07.jsonl` (13:00 to 14:45 UTC) and `errors.log` in the same folder. The project: `C:/Users/gdp/Documents/IdeaToVideo Projects/ZG C2C/2026-11-07_what-is-gohighlevel-explained-for-coaches-and-cour`.

## What the log shows (verified 2026-12-07)

- **Gemini answered HTTP 503 (overloaded) on every model, all evening.** The chain then went on: Claude skipped at once, OpenRouter's free model 429, `nvidia/nemotron-3-ultra-550b-a55b:free` 404 (the model is gone), DeepSeek 402 (no balance), OpenAI 429, Grok skipped. At 14:44 the script failed with "None of your AI services answered right now". Settings' AI test said "Pick a model for Grok (xAI)" and "Pick a model for ChatGPT" five times.
- **The scene plan fell back to the free plan after one second** (`make-scenes` 13:26:57: Claude got about one second, then "No AI finished in time, so the free plan is made"). The free plan is why the preview is text only slides, and it repeats itself: the same card ("The workhorse archetype TWO LINES", "BEFORE") comes back every few scenes. A `ui_crash` followed at 13:27:00.
- **The picture check (`visual-check`)** ran 9 and 7 minutes against the same dead chain until I stopped it, and asked me to pay about 0.59 USD first.
- **The render.** `standard` failed twice at "Measuring capture speed": disk capture needed about 42.7 GB of temporary frames in `%TEMP%`, only 36.1 GB was free. The message I saw only said "The render stopped before it finished". The `draft` render showed 95 percent and "About 5 seconds left" after one minute, then nothing for 14 and 12 minutes until I stopped it: the 5 "frames" in the progress are the engine's 5 stages, not video frames, so the bar is false. The first estimate said 38 minutes (`expectSeconds` 2305) for a video of about 4 minutes, for both draft and standard.
- **The whole app felt stuck while rendering:** simple reads (`brand-state`, `cta-state`, `scenes-state`, `planner-start`) took 6 to 39 seconds instead of under one.

## What I saw and want (my notes on the screenshots)

1. **Real feedback, always.** I could not tell if a step had stopped, was slow, or had not started. Every job gets its own bar and percent, independent of the others, with honest states: waiting (and for what), running (which step, real numbers), no answer for N seconds, failed (one plain sentence why), done. The estimate is shown only when it is based on something real, and it is corrected as the job runs.
2. **Parallel work.** I want to work on other videos, even of other Identities, while one renders or waits. One stuck or failed job must never freeze the others or the window. Find why reads took up to 39 seconds during the render and fix it (render priority, workers, the runner queue, whatever it is).
3. **The render must finish.** Use streaming capture (the engine's message names `HF_CAPTURE_PARALLEL_STREAM=true`, or workers 1), so it never needs 40 GB of frames. `ensureRoom` checks the real need before starting and says it plainly. The progress counts real frames with a real time left. Find out why a 4 minute video is estimated at 38 minutes, make it faster where you can, and make Draft really faster than Standard.
4. **AI that works, and a free way.** Gemini's free tier is overloaded too often to be the only default. Do this:
   - A provider that answered 402, 404, "no model picked" or "quota out" is skipped for the rest of the run and named once, not tried again and again.
   - Settings picks a sensible default model for each saved key by itself, so the test never says "Pick a model".
   - Replace the dead OpenRouter free model; check which free models exist today.
   - Look up, with a web search, which services really have a free tier for text AI today (for example Groq, Cerebras, Mistral, GitHub Models, OpenRouter free) and add the ones that work, with their limits shown in plain words.
   - Let me order the chain in Settings, and suggest an order: a cheap paid key first if I have one (DeepSeek with a few dollars lasts very long), then the free ones.
   - Tell me honestly in your final message what "completely free" can and cannot do.
5. **The free scene plan must look good, not like slides.** When no AI answers, the rule made plan mixes every kind the preset has: the face (avatar or my recording), motion graphics, icons and diagrams, charts, lists, B-roll, text. It never repeats the same card or the same template twice in a row, and never the same words in two scenes. Give the scene planner a real time budget (not one second), and if the free plan was used, say so on the Scenes tab with one button "Plan again with AI" for when an AI answers again. Fix the `ui_crash` after `make-scenes`.
6. **The preview.**
   - "Update the preview" never calls an AI unless I typed an instruction. It rebuilds only the scenes I changed, fast.
   - The picture check is optional and off by default. Code checks first, for free (cut text, empty picture, overflow). The AI check runs only when I ask, with a time cap, and it stops at once when no AI answers.
   - Changing one scene must be obvious: each picture has a visible Edit. It opens that scene with its words on screen, its scene type and the avatar on or off. Then one Update. I never have to go back to an earlier tab for a small change.
7. **The avatar.**
   - My avatar that already exists in HeyGen ("previously created") must be a choice in the look list and the default for the Identity. Today the list offers only two looks, and picking leads to either no avatar or a new one being made.
   - All three comment call places (start, middle, end, as in `cta.json`) can have an avatar clip. Today "When it speaks" shows only Opening and Closing.
   - Clips I already made, and my own camera recordings of the same calls, are listed and can be picked. Today the three ready clips were not shown.
   - Every clip can be removed one by one.
   - An avatar clip is trimmed to the speech: no silent part with a moving head. The second clip was 10 to 20 seconds of talk and half of it silent.
8. **Delete a video.** I can delete a video from the list and from Today (for example an early test video I do not want). It goes to the recycle bin, never deleted for good, and the app asks once.

## Rules while building

- Do the parts in this order and commit each one on its own: render and feedback (1, 2, 3), AI chain (4), scene plan and preview (5, 6), avatar (7), delete (8). Reuse what exists. `lib/api.ts` stays the only door to the core, a new runner command goes into `COMMANDS` in `runner.rs` too, every user facing text plain, short, English. Follow `docs/AUDIT_REPORT.md` (timeouts, `chat()`, `friendly.mjs`, `ensureRoom`, `.part` files, Stop).
- Tests for each part: the progress states, a render that needs more room than is free, the provider skip list, the free plan never repeating, Update without AI, the avatar trim, delete to the recycle bin. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/`.
- Check it in `scripts/ui-mock/` in the built in browser, and do one real render of a short test video with `node scripts/phase2/channel-e2e.mjs --work <dir>` to prove the render finishes with streaming capture and a true progress bar. Do not render my ZG C2C video yourself.
- Build the Windows installer at the end from your worktree (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`). Copy it to `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/`, replacing the old one, so only the newest is kept.

## Finish

- Merge `first-video-fixes` into `main` (a merge commit if needed: other sessions push too), push `main`, delete the branch, remove your worktree. Never open a pull request.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md`.
- Tell me in Hungarian, in plain words, part by part: what was wrong, what I see now, what is still open. Then how to finish lesson 1 of ZG C2C from where it stopped (my project keeps its script, voice and music), the honest answer on free AI, and the "Fájlok" block from my CLAUDE.md.
