Do Phase 11, item 4 of IdeaToVideo: the Instagram track. Every Short also goes out as an Instagram Trial Reel, from the same 9:16 video, with a caption and one comment keyword that leads to the Identity's goal. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable, or a choice would break one of the repo's rules. For everything else, choose the sensible default, log it in DECISIONS.md, and keep going.

**Other sessions may work in `C:/Users/gdp/projects/IdeaToVideo`** and in other worktrees (for example the thumbnail model in `C:/Users/gdp/projects/IdeaToVideo-thumbmodel`). Do not switch branches there and do not touch other worktrees. Make your own worktree from `origin/main`: `C:/Users/gdp/projects/IdeaToVideo-instagram`, branch `instagram-track`. Before your final merge, fetch `main` again and merge it in.

## Read first

1. `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md` and `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, never open a PR, never trigger GitHub Actions, PowerShell 5.1 commands, full paths with forward slashes).
2. `STATUS.md`, `docs/BUILD_PLAN.md` (Phase 11), and in `DECISIONS.md` (Grep, the file is 200 KB): 188 (Shorts 9:16), 200 (Instagram as the test track), 201, 207 (the Identity's goal), 208, and every entry after 208.
3. The code: `runner/goal/` (the goal, its keyword, `text.mjs`), `runner/gates/render/publish.mjs` (the Publishing Card, `comments.txt`), `runner/gates/render/youtube.mjs` (the description), `runner/cta/` (the comment calls), the Publishing menu and the Your video tab in `app/src/`, `app/src/lib/transferList.ts` (Import & Export).

## Why

Instagram is a fast test track, not the direction: the app stays faceless YouTube with an AI avatar, for many small businesses, each with its own Identity. A Trial Reel is shown to people who do not follow me yet, so I learn quickly which hooks and topics pull, and the winners go to YouTube and later into ads. The same Short I make for YouTube goes there too, with no extra work but a caption I can paste. A viewer comments one keyword, and the user's own comment to DM automation (ManyChat, GoHighLevel or any other) sends them a DM with the goal's link. The app names no tool as required: the text works with any of them. Everything stays copyright clean as today: my voice, code made music, code drawn pictures.

## What to build

1. **An Instagram block on the Publishing Card of every 9:16 video**, with a Copy button for each part:
   - the caption: one hook line, two to four short lines, the call "Comment KEYWORD and I'll send you ..." in my words, and at most 5 hashtags that fit the topic. **When the goal is an affiliate link, the caption starts with the affiliate line** (`AFFILIATE_LINE` in `runner/goal/text.mjs`, in the content language), before the hook, so it is visible above Instagram's "more" cut: the affiliate programs ask for exactly this place;
   - the comment keyword, taken from the Identity's goal (or the video's own goal); when the goal has none, suggest one short word and say it is a suggestion;
   - the DM text: the message the comment to DM automation sends, with the goal's name and link, plain text that pastes into any tool (the affiliate line in it too, when the goal is one);
   - **a "ManyChat Bot Fields" block**: one row per field with its own Copy button, so a ManyChat template's fields fill in one minute: `keyword`, `link`, `dm_text`, `offer_name`. Name the block for ManyChat but keep the values plain, so they paste into GoHighLevel or any other tool too;
   - a cover suggestion (which second of the video, and the words on it);
   - a short checklist "Post it as a Trial Reel": upload the same MP4, turn on Trial, paste the caption, turn on Instagram's AI label when the video has an AI avatar or AI voice (a label, not a ban), set the keyword automation once in your comment to DM tool (ManyChat or GoHighLevel, for example).
   **The AI label reminder** is also one quiet line on the YouTube part of the card: YouTube asks creators to mark realistic altered or synthetic content when they upload, and an AI avatar counts. One sentence, no blocking.
   It is written in the Identity's content language through `chat()`, with a rule made fallback when no AI answers, like the rest of the card. It is saved next to the card (for example `video-<stamp>.instagram.txt`) and listed in Import & Export.
2. **The same 9:16 master.** The Short's MP4 is the Reel; nothing is rendered again. Check what Instagram needs (length limit, the safe zones at the top and bottom of a Reel, file size) with a web search, and add one plain warning line on the card when the video breaks one of them. Do not change the render for it.
3. **A 16:9 video gets no Instagram block,** only one quiet line: "Instagram takes 9:16 videos. Make a Short of this topic for Instagram."
4. **Instagram settings per Identity,** small, on the Identity's YouTube Channel page or next to the Goal (choose the clearer place): the Instagram handle and the account type. Recommend a **Creator** account first, always, in one plain sentence. The keyword and its DM come from the Goal page, not a second place.
5. **Never publish automatically.** Nothing is posted to Instagram and nothing is sent to any DM tool: the app only prepares the text. No Instagram login, no API.
6. Build nothing else: no Instagram Profile Builder (it has its own repo), no lead magnet builder, no Night shift change, no new render, no music.

## Rules while building

- Reuse what exists: the goal, the card, the comment calls, `chat()`. `lib/api.ts` stays the only door to the core; a new runner command goes into `COMMANDS` in `runner.rs` too. Every user facing text plain, short, English.
- Tests: the caption with and without a goal keyword, an affiliate goal puts the affiliate line first in the caption and in the DM, the Bot Fields block has its four fields, at most 5 hashtags, the caption length limit, the rule made fallback with no AI, a 16:9 video gets only the quiet line, the file in Import & Export. `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Check it in `scripts/ui-mock/` in the built in browser: a ZG C2C Short with the goal's keyword, the Copy buttons, a 16:9 lesson with the quiet line, an Identity with no goal.
- Build the Windows installer at the end from your worktree (`npm ci` then `npm run tauri -- build --bundles nsis` from `app/`). Copy it to `C:/Users/gdp/projects/IdeaToVideo/app/src-tauri/target/release/bundle/nsis/`, replacing the old one, so only the newest is kept.

## Finish

- Merge `instagram-track` into `main` (a merge commit if needed), push `main`, delete the branch, remove your worktree. Never open a pull request.
- Update `STATUS.md` (a new "Now" section in Hungarian), `DECISIONS.md` (the next free numbers), `docs/BUILD_PLAN.md` (item 4 done, "Next step": the hook versions and the claims check, `reports/prompts/ITV-hook-variants-prompt.md`).
- Tell me in Hungarian, in plain words: where I find the Instagram text, what the caption of a ZG C2C Short looks like, how I post it as a Trial Reel and set the keyword DM once in ManyChat or GoHighLevel (with the Bot Fields block), and the "Fájlok" block from my CLAUDE.md.
