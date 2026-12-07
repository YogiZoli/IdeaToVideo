If you are still on the branch `today-pick-recent`, finish it first (tests, merge into `main`, push, delete the branch). Then do this fix on a new branch `thumbnail-429`. Work autonomously; stop and ask only if something you need is not reachable or a choice would break one of the repo's rules.

## What happened (my log of 2026-12-07, 12:04 to 12:12)

I pressed Make thumbnails on the ZG C2C video "What Is GoHighLevel? Explained for Coaches and Course Creators". The log is `C:/Users/gdp/AppData/Local/app.ideatovideo.desktop/logs/2026-12-07.jsonl` (grep `thumbnail-make`).

- The ideas step was fine. Then every picture call to `gemini-nano-banana-2.1` answered HTTP 429.
- Each picture was retried 7 times (3, 8, 15, 25, 35, 45, 60 s), about 3 minutes per picture, then the next picture started and did the same. 3 pictures, so about 10 minutes of nothing.
- Meanwhile `write-script` and `research-make` stood still: "Waiting: the thumbnails of ... uses the same key. One key does one job at a time." The whole app was blocked by a thumbnail.
- I pressed Stop after 7 min 40 s. No thumbnail, no clear reason on screen.

## What to do

1. **Find out what the 429 really is.** Read the error body (redact the key). A free Gemini key usually has no picture quota at all (`RESOURCE_EXHAUSTED`, a limit of 0, or a quota id in the body): that is not "busy" and will never succeed. A short rate limit is different. Tell them apart in one place and use it everywhere.
2. **Quota out or limit 0: stop at once.** No retries, do not try pictures 2 and 3. One plain sentence on screen with what I can do, for example: "Your Gemini key has no picture quota. Turn on billing for this key in Google AI Studio, or pick another picture model." Then fall back to the free path if the Thumbnail page has one (a code made thumbnail), and say so with `addNote` style text.
3. **A real rate limit:** at most 2 short retries, honour `Retry-After`, and a cap of about 60 s for the whole thumbnail job. After that, the same plain sentence.
4. **The key lock must not block script writing.** A thumbnail waiting on a picture quota must not hold the key that the script and research need. Choose the clean way (separate lock for picture jobs, or release the lock while waiting), log it in DECISIONS.md.
5. **Check the same rule across the runner:** `runner/net.mjs` treats every 429 as busy. A paid call that answers "quota out" must never be retried 7 times anywhere (pictures, Kie AI, HeyGen, voices). Keep the rule that a paid POST is never repeated automatically.
6. Progress shows what is going on ("Picture 1 of 3: Gemini says this key's picture quota is used up") instead of silent retries. Stop keeps working.

## Rules

- `CLAUDE.md` of the repo and my `C:/Users/gdp/CLAUDE.md`: no emoji, no dash used as punctuation, plain English on screen, PowerShell 5.1 commands, full paths with forward slashes.
- Tests: a 429 quota body, a 429 rate limit with `Retry-After`, a 503; the lock test (a script can start while a thumbnail waits). `npm test` from the repo root, `npm run check` from `app/`, `cargo test` from `app/src-tauri/` if Rust changed.
- Check it in `scripts/ui-mock/` with a simulated 429: the sentence shows within a few seconds, the Script tab is not blocked.
- Build the Windows installer, keep only the newest one.
- Merge `thumbnail-429` into `main`, push, delete the branch. Never open a pull request.
- Update DECISIONS.md (next free number) and STATUS.md. Tell me in Hungarian: what the 429 was, what I see now, and whether my Gemini key needs billing for pictures. End with the "Fájlok" block.
