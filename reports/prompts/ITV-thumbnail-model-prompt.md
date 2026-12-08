Replace the thumbnail's picture model of IdeaToVideo: Gemini's image model failed again and again, and the free fallback looked terrible. Start this only after the first video fixes are merged into `main` (`reports/prompts/ITV-first-video-fixes-prompt.md`, which sets DeepSeek first for text and OpenRouter for the picture check). Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

**Other sessions may work in `C:/Users/gdp/projects/IdeaToVideo`** (for example the Instagram track in `C:/Users/gdp/projects/IdeaToVideo-instagram`). Do not switch branches there and do not touch other worktrees. Make your own worktree from `origin/main`: `C:/Users/gdp/projects/IdeaToVideo-thumbmodel`, branch `thumbnail-model`. Before your final merge, fetch `main` again and merge it in.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, and in `DECISIONS.md` (Grep, 200 KB): 98, 131 (the thumbnail step), 206 (the 429 fix and the picture lane), and every entry after 206, above all the AI chain of the first video fixes.
3. The code: `runner/thumbnail/` (`index.mjs`, `models.mjs`, `gemini-image.mjs`, `ideas.mjs`, the free maker `toPicture`), `runner/generate/kie.mjs` (Kie AI, already wired for clips), `runner/providers/llm.mjs` and `runner/providers/retry.mjs`, `runner/assets/license.mjs`, the Thumbnail page in `app/src/`.
4. My log of the last tries: `C:/Users/gdp/AppData/Local/app.ideatovideo.desktop/logs/` (the newest `.jsonl`, grep `thumbnail-make`) and the `log.txt` of the ZG C2C video `C:/Users/gdp/Documents/IdeaToVideo Projects/ZG C2C/2026-11-07_what-is-gohighlevel-explained-for-coaches-and-cour`.

## What I want

1. **A reliable picture model by default, not Gemini.** I have money on OpenRouter (5 USD) and a Kie AI key may be saved too. With a web search, check today which image generation models each of them offers, with price per picture and whether it takes reference photos (for "with my face"): for example ByteDance Seedream, Qwen Image, Flux, GPT Image. Pick the best value for YouTube thumbnails (bold, clean, readable at small size, a face that looks like me when I give photos) as the default, and offer two or three others with a plain price line. Keep the Gemini models as choices, not the default.
2. **The words and picture ideas** (`ideas.mjs`, today one Gemini text call with `IDEAS_MODEL`) go through `chat()`, so they use my AI chain (DeepSeek first) like every other text.
3. **The same rules as DECISIONS 206** for the new providers: a quota or "no balance" answer stops at once with one plain sentence, a real rate limit gets at most 2 tries, one cap for the whole job, the picture lane never blocks a script.
4. **The free maker must look good.** Today "Brand colours and the title's words" looked terrible. Make it a real thumbnail made by code: big bold words (3 to 4), strong contrast, the Brand's colours and fonts, a code drawn shape or icon that fits the topic, my cut-out photo when I gave one. Check it at the small size YouTube shows it.
5. **Show the result honestly.** If a picture was made the free way because the paid model failed, the card says so on that picture, with one button to try the paid model again.
6. Every paid picture goes into `assets_license.json` with the model, the prompt, the cost and the date (AI prompts never name a real person, brand or artist).

## Rules while building

- Every network call has a timeout, a paid POST is never repeated automatically beyond the rules above, keys never reach a log. `lib/api.ts` stays the only door to the core; a new runner command goes into `COMMANDS` in `runner.rs` too. Every user facing text plain, short, English.
- Tests: the new provider's success, quota, no balance and rate limit answers (mocked), the default model, ideas through `chat()`, the free maker's layout at small size, the license entry. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Make one real thumbnail with the new default model for a test title (about 0.05 USD at most) and look at it yourself at full and at small size before you finish. Do not touch my ZG C2C video's thumbnails.
- Check the Thumbnail page in `scripts/ui-mock/`.
- Build the Windows installer at the end from your worktree (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`). Copy it to `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/`, replacing the old one, so only the newest is kept.

## Finish

- Merge `thumbnail-model` into `main` (a merge commit if needed), push `main`, delete the branch, remove your worktree. Never open a pull request.
- Update `STATUS.md` (a new "Now" section in Hungarian) and `DECISIONS.md` (the next free number).
- Tell me in Hungarian, in plain words: which model is the default now and why, its price per thumbnail, what the free one looks like now, the path of your test thumbnail so I can open it, and the "Fájlok" block from my CLAUDE.md.
