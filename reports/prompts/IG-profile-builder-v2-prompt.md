Improve the live Instagram Profile Builder (v1) in `C:/Users/gdp/projects/IG-profile-builder` (repo https://github.com/YogiZoli/IG-profile-builder, live https://yogizoli.github.io/IG-profile-builder/) into v2. Work autonomously from start to finish. Do not ask me for approval along the way. Stop and ask only if something you need is not reachable. For everything else, choose the sensible default, log it in the repo's DECISIONS.md, and keep going.

## Read first

1. `C:/Users/gdp/CLAUDE.md` (no emoji, no dash used as punctuation, full absolute paths with forward slashes, PowerShell 5.1 commands without `&&`).
2. The repo's README.md, STATUS.md, DECISIONS.md and index.html: v1 is good, keep its architecture and every reliability rule.
3. The spec: `C:/Users/gdp/projects/zg-life-ops/personas/Persona-B-Online-Marketer-v34-FINAL.md` (lines 139 to 161) and `C:/Users/gdp/projects/zg-life-ops/personas/Persona-A-Real-Expert-v26-FINAL.md` (Magnet answer, items 4 and 5: bio builder and the 30 day calendar's search keywords and hashtags).

## Why v2

v1 copied the structure of my YouTube wizard. An Instagram profile needs more than that. What a visitor is missing today:

1. **Business or Creator account.** The visitor does not know which professional account type to choose, and has heard that one is "harder to grow". Add a step that recommends one, with the reason in plain words. Research it first on the web (Meta's Help Center and developer docs, 2025 to 2026). Known facts to check, not to assume: Meta says the account type does not change reach; Business accounts get only the commercial (royalty free) music library for Reels, Creator accounts the wider one; both work with comment to DM tools, since the Instagram API with Instagram Login supports business and creator professional accounts (https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login); a Creator account must send one API request before it receives messaging webhooks. Check what GoHighLevel's and ManyChat's own help pages say about creator accounts. My expectation: a person led, build in public brand (my audience) gets "Creator"; a shop or local business with a front desk gets "Business". Write the rule from what you find, cite the sources in DECISIONS.md, and show the reason on screen in one or two sentences.
2. **Found in search.** Instagram search reads the name field, the handle, the bio and captions. Give the visitor: the main search word for the name field (already there), 3 to 5 search keywords for captions, and exactly 5 hashtags (the limit v1 found: 5 since December 2025; check it again) with a short rule for choosing them (specific over huge, niche plus place plus topic).
3. **What to post.** 3 content pillars (topics) that fit the offer, each with 2 example post ideas, so the first 9 posts look like a plan, not a café. Build-in-public friendly: one pillar can be "what I am building this week".
4. **Learn from accounts that already work.** Do not scrape. Add an optional step: the visitor types 1 to 3 Instagram accounts in their niche that they admire, and the kit gives a copy ready prompt for their own Claude or ChatGPT (with vidIQ connected, like my YouTube wizard does) that compares their profile with those accounts: name field, bio pattern, highlights, pinned posts, posting rhythm, hashtags. The app itself never calls an AI and never fetches Instagram.

Also: on the result card, under the comment keyword, one line that links my free Carousel Studio (https://carousel.commentclient.com/) as the tool for the first carousel posts. The old domain carousel.ownify.net moved there.

## Keep

Email gate before the full result, the webhook payload (add `account_type`, `keywords`, `hashtags`, `pillars`, `benchmarks`), the PDF and .md card (add the new sections), copy buttons, mobile first, no emoji, OFL fonts, no API key in the page, every limit shown live while typing.

## Test and ship

Test both paths (has account, no account) at 375 x 812 and desktop in the built in browser, with the webhook off and on a local stub, a reload in the middle, "Start over", the PDF and .md. Read the console. Fix what you find. Update README.md, STATUS.md, DECISIONS.md. Commit with clear messages, push to `main`, check the live page at phone size. No pull request.

At the end tell me in Hungarian, in plain words: what changed, which account type the app recommends and why (with the sources), and the "Fájlok" block from my CLAUDE.md with the folder, the repo and the live URL.
