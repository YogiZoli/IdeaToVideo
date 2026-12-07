Build the "Instagram Profile Builder" lead magnet from scratch in the empty GitHub repo https://github.com/YogiZoli/IG-profile-builder (public, created 2026-12-07), and take it all the way to a live page. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable (for example GitHub access fails, or a decision below is truly impossible to make from the sources). For everything else, choose the sensible default, write the choice down in DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/CLAUDE.md`: my rules for every session (no emoji, no dash used as punctuation between words, full absolute paths with forward slashes at the end, PowerShell 5.1 commands without `&&`).
2. The spec of this lead magnet: `C:/Users/gdp/projects/zg-life-ops/personas/Persona-B-Online-Marketer-v34-FINAL.md`, lines 139 to 161 (item 7, plus the context of the whole list). Read the whole file once to understand the audience: an online marketer or freelancer who uses GoHighLevel, posts on Instagram, gets few followers, hates sales calls, is skeptical of gurus and tools.
3. The bio part comes from `C:/Users/gdp/projects/zg-life-ops/personas/Persona-A-Real-Expert-v26-FINAL.md`, item 4 of the "Magnet" answer (around lines 89 to 100): name field = name plus the main search word, bio = who he helps, with what, where, plus one call to action, highlights, and the themes of the first 3 posts.
4. The reference implementation for HOW my lead magnets are built: `C:/Users/gdp/projects/yt-band-channel-wizard/` (README.md, STATUS.md, index.html). Copy its architecture and its reliability rules, not its content: one static `index.html`, vanilla JavaScript, no build step, no backend, GitHub Pages, state in localStorage, one question per screen, email gate before the result, lead POST to a GoHighLevel inbound webhook (`WEBHOOK_URL` constant, empty means no POST), PDF and .md download made in the browser with vendored jsPDF and html2canvas, status line, event log, retries, recovery card. Its README section "Reliability" is the bar.

## What it does (from the spec)

A scorecard, an account builder and a bio builder in one app.

1. First question: "Do you already have an Instagram account for your business?"
2. If yes: the visitor types or pastes the current profile (handle, name field, bio, link, highlight names, posts count, followers, how often they post, what their last 9 posts are about, profile photo yes or no). Never fetch or scrape Instagram, never ask for an Instagram login. The app scores it on clear criteria (for example: name field contains a search word, bio says who, what, where and one call to action, link goes to one opt-in, 3 to 5 highlights with clear names, the first 3 posts explain the offer, posting rhythm). Write your own scoring rules from Instagram best practice; the spec mentions a third party "Social Media Scorecard" only as inspiration: do not copy any third party text, design, scoring or name. Show a score out of 100 with the reason for each point, then rebuild the profile.
3. If no: build the account from scratch through questions (who they help, with what, where, offer, the main search word people use, tone).
4. The result: a new name field (name plus main search word, within Instagram's 64 character limit for the name field and 150 characters for the bio, check the current limits), a bio with one call to action, 4 highlight names with what goes in each, themes and hooks for the first 3 posts (pinned post ideas), and one comment keyword idea for a comment to DM automation.
5. Email gate before the full result. The lead POST payload includes the answers and the current profile data, so it lands on the contact in GoHighLevel (the spec: "saves his current profile data to his HighLevel contact"). Payload: `{name, email, source:"ig-profile-builder", has_account, answers, current_profile, score}`.
6. Downloads: PDF and .md of the finished profile ("Instagram Profile Card"), with copy buttons for every field, so they paste it straight into Instagram.
7. End: one call to action to my program or GoHighLevel affiliate page, as a `PROGRAM_URL` constant (placeholder if you cannot find the real link in my files; search `C:/Users/gdp/Downloads/00-START-HERE-STRATEGY-STATUS-2026-11-23.md` and `C:/Users/gdp/projects/zg-life-ops/` for it).

AI: the YouTube wizard makes no AI calls and hands copy ready prompts to the visitor's own Claude or ChatGPT. Do the same here for anything that needs AI writing (for example "rewrite my bio in 3 tones"): the app builds the bio by rules and templates itself, and offers an optional copy ready prompt for the visitor's own AI. No API key in the page, ever.

## Language and look

- UI in English (the audience is English speaking). Plain, warm, no hype, no guru tone.
- Design: clean, mobile first (most visitors come from an Instagram DM link on a phone). Use my brand tokens if you find them in `C:/Users/gdp/HyperFrames/_frames/zoltan-gero/FRAME.md` (read only); else a calm neutral palette. Fonts: OFL only, self hosted in the repo.
- No emoji in the UI or the files.

## Deliver

1. Repo contents: `index.html`, `vendor/`, `README.md` (same sections as the YouTube wizard's), `STATUS.md` (where it is, next step), `DECISIONS.md` (numbered, every choice you made), `LICENSE` only if the vendored libraries need their notices kept (keep their license files in `vendor/`).
2. Test it yourself in the built in browser before you finish: both paths (has account, no account), mobile size (375 x 812) and desktop, the email gate, PDF and .md download, the webhook off and on (point it at a request bin or a local stub, never a real address you invent), the recovery card, a reload in the middle. Fix what you find. Read the console for errors.
3. Commit with clear messages and push to `main`. Enable GitHub Pages from `main` (root) with `gh`, and check that the live URL loads and works on the phone size.
4. At the end tell me, in Hungarian, in plain words: what it does, the live URL, what I still have to set (`WEBHOOK_URL` from my GoHighLevel inbound webhook, `PROGRAM_URL`), and the "Fájlok" block from my CLAUDE.md with the local folder, the repo URL and the live URL.

Work in `C:/Users/gdp/projects/IG-profile-builder` (clone the repo there).
