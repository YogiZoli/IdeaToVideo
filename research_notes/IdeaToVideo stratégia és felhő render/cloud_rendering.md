# Cloud rendering for IdeaToVideo (HyperFrames HTML/GSAP to MP4, overnight playlist batches)

Research date: 2026-12-07. Prices are as published on the vendor pages on that date unless flagged. USD and EUR as published. Hetzner prices are excl. VAT.

## 1. Pricing of the candidate platforms (late 2026)

### Takeaway
For a CPU-only Chromium plus ffmpeg workload, Modal is the cheapest per second and its 30 USD monthly free credit alone covers a moderate batch volume; Railway is about 1.4x Modal, Cloud Run jobs about 2x with a usable free tier, AWS Lambda the most expensive per useful vCPU. Hetzner dedicated (AX42, 99 EUR a month) is the flat-rate option, but Hetzner raised cloud prices twice in 2026 and its cloud CPX/CCX lines are now poor value.

### Cited Findings
**Modal**
- CPU: 0.0000131 USD per physical core per second, where one physical core is 2 vCPU equivalent. Memory: 0.00000222 USD per GiB per second. Minimum per container 0.125 physical core and 128 MiB. (Source: [Modal pricing](https://modal.com/pricing))
- Free monthly credit: Starter plan 0 USD plus compute, includes 30 USD a month; Team plan 250 USD a month, includes 100 USD. (Source: [Modal pricing](https://modal.com/pricing))
- Multipliers: choosing a region costs 1.15x to 1.75x; non-preemptible containers cost 3x base. Sandboxes are billed at non-preemptible rates (CPU 0.00003942 USD per core second, memory 0.00000667 USD per GiB second). (Source: [Modal pricing](https://modal.com/pricing))

**Railway** (the user already has Railway)
- CPU 0.00000772 USD per vCPU second (about 20 USD per vCPU month), memory 0.00000386 USD per GB second (about 10 USD per GB month), volumes 0.15 USD per GB month, egress 0.05 USD per GB, object storage 0.015 USD per GB month with free egress. Billed per second. (Source: [Railway pricing](https://railway.com/pricing))
- Plans: Free Trial (one-time 5 USD credit, 30 days, max 2 vCPU / 1 GB per service); Free (5 USD a month credit, max 1 vCPU / 0.5 GB); Hobby 5 USD a month including 5 USD usage, max 48 vCPU / 48 GB per service; Pro 20 USD a month per workspace including 20 USD usage, max 1,000 vCPU / 1 TB per service. (Source: [Railway pricing](https://railway.com/pricing))
- Project rule from the user's own memory file: never enable App Sleeping on any Railway service. (Source: local file `C:/Users/gdp/.claude/projects/C--Users-gdp-projects-IdeaToVideo/memory/railway-no-sleep.md`, referenced in MEMORY.md)

**Google Cloud Run jobs**
- Jobs free tier: first 240,000 vCPU-seconds and 450,000 GiB-seconds per month free (us-central1 basis), aggregated per billing account. Jobs can run up to 24 hours. (Source: [Cloud Run pricing](https://cloud.google.com/run/pricing))
- Rate beyond free tier: Google's serverless page lists 0.00001800 USD per vCPU-second, while a pricing page table snippet showed 0.000024 USD per vCPU-second; I could not confirm which billing model each applies to. Memory rate historically about 0.000002 USD per GiB-second (not confirmed on the live page in this session). (Source: [Cloud Run pricing](https://cloud.google.com/run/pricing); [Google Cloud serverless](https://cloud.google.com/serverless))

**AWS Lambda**
- x86: 0.0000166667 USD per GB-second; Arm: 0.0000133334 USD per GB-second; 0.20 USD per million requests. Free tier: 1 million requests and 400,000 GB-seconds per month. Memory 128 MB to 10,240 MB; ephemeral storage 512 MB free, configurable to 10,240 MB at 0.0000000309 USD per GB-second. (Source: [AWS Lambda pricing](https://aws.amazon.com/lambda/pricing/))
- Each Lambda invocation must finish within at most 15 minutes. (Source: [HyperFrames AWS Lambda docs](https://hyperframes.heygen.com/deploy/aws-lambda))

**Fly.io Machines**
- Per month if running continuously: shared-cpu-1x 256 MB 2.19 USD, 1 GB 6.70 USD; shared-cpu-2x 2 GB 13.39 USD; performance-1x 2 GB 33.00 USD; performance-2x 4 GB 66.00 USD. Billed per second while running. Stopped machines pay only rootfs at 0.15 USD per GB month. Extra RAM 6.00 USD per GB month. Egress 0.02 USD per GB in North America and Europe. Free plan includes 5 USD usage a month. (Source: [Fly.io pricing](https://docs.fly.io/about/pricing))

**Hetzner**
- Dedicated AX line (excl. VAT): AX42 (AMD Ryzen 7 PRO 8700GE, 8 cores / 16 threads, 64 or 128 GB DDR5 ECC) 99.00 EUR a month, setup 49.00 EUR, hourly 0.1586 EUR; AX102 (Ryzen 9 7950X3D, 16 / 32) 259.00 EUR a month, setup 129.00 EUR; AX162 (EPYC 9454P, 48 / 96) 614.00 EUR a month, setup 304.00 EUR. CPU to model mapping was inferred by the fetch tool from the page layout. (Source: [Hetzner AX matrix](https://www.hetzner.com/dedicated-rootserver/matrix-ax/))
- 2026 price shocks: an April 1, 2026 increase of up to about 37% applied to existing customers too; a June 15, 2026 adjustment raised CPX by about 144% to 176% and CCX by about 113% to 169% for new orders and rescales (existing servers not affected). (Source: [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1); [Hetzner price adjustment docs](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/); [heise](https://heise.de/-11333037))
- Example new prices, Germany, EUR a month: CX23 5.49 (was 3.99), CAX11 5.99 (was 4.49), CPX22 19.49 (was 7.99), CPX52 100.49 (was 36.49), CCX13 42.99 (was 15.99), CCX63 853.49 (was 374.49). Since November 10, 2026 Helsinki CPX/CCX are 15% cheaper for new orders. CX and CAX reportedly could not be ordered as of October 1, 2026. (Source: [WZ-IT blog](https://wz-it.com/en/blog/hetzner-price-increase-june-2026-cpx-ccx-alternatives/)); a German outlet gives different baselines (CCX63 445.64 to 1,015.65 EUR), probably a different VAT or IPv4 basis. (Source: [deskmodder](https://www.deskmodder.de/blog/?p=213645))

### Inferences
- Derived per-minute unit costs used below (my arithmetic): Modal 0.000393 USD per vCPU-minute and 0.000133 USD per GiB-minute; Railway 0.000463 USD per vCPU-minute and 0.000232 USD per GB-minute; Cloud Run 0.00108 (or 0.00144) USD per vCPU-minute and 0.00012 USD per GiB-minute; Lambda at 10,240 MB (which gives about 6 vCPU, a well known Lambda rule, not re-verified this session) 0.01 USD per function-minute.
- Hetzner dedicated AX42 at 99 EUR is now cheaper than a CCX with similar dedicated cores. The cloud CCX/CPX lines no longer make sense for this workload after June 2026.
- Railway is billed per second like a serverless platform, but only if the worker exits. Because the user's rule forbids App Sleeping, an always-on Railway render worker sized 8 vCPU / 16 GB would cost about 8 x 20 + 16 x 10 = 320 USD a month. The Railway route must be a job that starts, renders and exits (for example a cron-triggered service), not a sleeping web service.

### Gaps
- E2B, Trigger.dev, Render.com, DigitalOcean, RunPod CPU and Vast.ai CPU pricing were not researched within the tool budget. No figures are given for them here.
- Modal and Cloud Run egress prices were not captured.
- Exact Fly.io performance-4x / 8x prices did not render on the page.
- Cloudflare R2 pricing (commonly known for zero egress fees) was not fetched this session.

## 2. HyperFrames cloud render targets (HeyGen hosted, AWS Lambda, Google Cloud Run)

### Takeaway
HyperFrames ships three official cloud paths: `hyperframes cloud render` (HeyGen hosted, billed in HeyGen credits, price per minute not published), `hyperframes lambda` (your AWS account, Step Functions fan-out over chunk workers) and `hyperframes cloudrun` (your GCP account, Cloud Workflows fan-out). None of them publishes a cost per minute of video. ITV does not need any of them to go to the cloud: the same `hyperframes render` runs in any Linux container.

### Cited Findings
- Local render: `npx hyperframes render`; requirements Node.js 22.19+ and FFmpeg; "The renderer seeks each frame in headless Chrome and encodes the result with FFmpeg, so the same input produces the same video." The README says it renders locally or in Docker. (Source: [HyperFrames GitHub](https://github.com/heygen-com/hyperframes))
- HyperFrames Studio pricing in the README: free plan; Pro 25 USD a month including 25,000 credits a month. (Source: [HyperFrames GitHub](https://github.com/heygen-com/hyperframes))
- HeyGen hosted cloud: `hyperframes cloud render` packages, uploads, waits and downloads to `renders/`; `cloud list/get/delete`; auth by `hyperframes auth login` or `--api-key` piped from `HEYGEN_API_KEY` for unattended agents and CI; options fps 1 to 240 (default 30), quality draft/standard/high, mp4/webm/mov, 1080p or 4k, 16:9, 9:16, 1:1; flags include `--callback-url`, `--no-wait`, `--idempotency-key`, `--variables-file`. Project archive limit 200 MB; larger projects upload the biggest media as HeyGen assets "referenced by public, unsigned URL"; uploads are cached. Only billing rule published: "4K is billed at 1.5x". No maximum duration stated. (Source: [HyperFrames HeyGen cloud docs](https://hyperframes.heygen.com/deploy/cloud))
- AWS Lambda: one Lambda fronts a Step Functions standard workflow: Plan, a Map of RenderChunk workers, Assemble; artifacts in S3. Commands: `hyperframes lambda deploy`, `hyperframes lambda render ./my-project --width 1920 --height 1080 --wait`, `hyperframes lambda destroy`; needs AWS SAM CLI and `@hyperframes/aws-lambda`. Example deploy `--memory=10240`; up to 90% of unreserved concurrency, capped at 256 chunks. Limits: no completion webhook (poll `hyperframes lambda progress`), SDR only, Step Functions input 256 KiB, default `FFMPEG_PROCESS_TIMEOUT_MS` 300,000 ms which long videos can hit (`ffmpeg_timeout`), fix by raising it or splitting. Only cost figure: an example progress line of 0.0214 USD (Lambda 0.0210 plus Step Functions 0.0004) for a 480 frame render, excluding S3 transfer. A 26 minute 576x1024 24 fps clip "plans in about 20 seconds" on 10,240 MB. (Source: [HyperFrames AWS Lambda docs](https://hyperframes.heygen.com/deploy/aws-lambda))
- Google Cloud Run: a Cloud Workflow plans, fans chunks out to a Cloud Run renderer in parallel and assembles, with results in GCS. `hyperframes cloudrun deploy --project <id>` enables APIs, builds the image and applies a bundled Terraform module (Terraform 1.5+); default region us-central1; flags `--region --cpu --memory --max-instances --timeout`; `render-batch` takes a JSONL file with `--max-concurrent`. The renderer image uses Chrome 158, and a browser update needs an image rebuild and redeploy. Output MP4 (H.264/H.265), MOV, WebM, PNG sequence; distributed mode SDR only. No cost or speed numbers published. (Source: [HyperFrames Cloud Run docs](https://hyperframes.heygen.com/deploy/gcp-cloud-run))
- SDK: `@hyperframes/gcp-cloud-run/sdk` exports `renderToCloudRun` and `getRenderProgress`. (Source: [pkgstats @hyperframes/gcp-cloud-run](https://www.pkgstats.com/pkg:@hyperframes/gcp-cloud-run))
- Docs index of all paths: [Choose a rendering path](https://hyperframes.heygen.com/deploy/overview.md). (Source: [HyperFrames HeyGen cloud docs](https://hyperframes.heygen.com/deploy/cloud))
- The HeyGen HyperFrames MCP connected in this environment states that `compose` and `render_video` are disabled when called from a CLI or IDE agent with a local filesystem; read tools stay available. (Source: MCP server instructions observed in this session, HeyGen HyperFrames MCP)

### Inferences
- The HyperFrames Lambda example (0.0214 USD for 480 frames, which is 16 s at 30 fps) extrapolates to about 0.08 USD per video minute, or about 0.72 USD for a 9 minute video. This is an upper bound: a 480 frame job is dominated by fixed planning, assembly and cold start cost.
- HeyGen hosted rendering uploads large media behind public unsigned URLs, which matters for unpublished videos. It also ties ITV to a HeyGen account and credits, against ITV's "own keys, 0 USD per video" idea.
- Lambda's 15 minute per invocation limit is harmless with HyperFrames chunking, but a single-process render of a 9 minute video on one Lambda would not fit; the chunked path is required there.

### Gaps
- HeyGen credit cost per rendered minute for `hyperframes cloud render` is not published on the docs page.
- Default CPU and memory per Cloud Run chunk worker and default timeouts were not stated.

## 3. Remotion Lambda as a reference

### Takeaway
Remotion's published examples land around 0.01 USD per minute of HD video, but those examples mostly re-encode an existing video file, which is much lighter than rendering dense GSAP motion graphics in Chromium.

### Cited Findings
- Remotion Lambda cost examples (2048 MB RAM, 10240 MB disk, default concurrency, us-east-1, Remotion 4.0.381): Hello World 0.001 USD (7.56 s warm, 11.02 s cold); 1 minute video from S3 (1440 frames) 0.017 USD warm, 0.021 USD cold; 10 minute HD remote video (14,315 frames) 0.103 USD warm (56.09 s), 0.108 USD cold (60.98 s); 10 s 4K clip 0.013 to 0.014 USD. The page warns costs vary with region, bundle weight and latency and advises measuring your own composition. (Source: [Remotion Lambda cost example](https://www.remotion.dev/docs/lambda/cost-example))

### Inferences
- About 0.01 USD per video minute for Remotion's light examples; HyperFrames motion graphics should be expected at several times that per minute on Lambda, consistent with the HyperFrames example in section 2.
- Cold versus warm made only a few cents of difference in Remotion's examples, so cold starts are a latency issue more than a cost issue for overnight batches.

### Gaps
- No published Remotion benchmark for a pure motion graphics (no source video) 10 minute composition was found.

## 4. Tella as an outsourced render step

### Takeaway
Tella is a cloud screen recording and editing tool with a public API and MCP on every plan, and it exports in its own cloud. It cannot render a HyperFrames HTML composition, so it is not a realistic render farm for ITV. It is realistic for recorded talking-head and screen work (RecCut's territory) and for hosting or sharing finished videos.

### Cited Findings
- Tella plans per user: Pro 29 USD monthly or 16 USD a month billed annually (9,000 pooled agent credits a month); Premium 39 USD monthly or 24 USD annually (18,000 credits); Enterprise custom. Up to 4K export on every plan; 60 FPS export capped at 5 minutes on Pro, unlimited on Premium; free trial exports HD 30 FPS with 4,500 credits. Credit top-ups from 25,000 credits for 25 USD up to 2,500,000 for 2,250 USD. Recording up to 6 hours per clip. (Source: [Tella pricing llms.txt](https://www.tella.com/pricing/llms.txt))
- Third-party pricing figures differ (for example Pro 13 USD per user a month annual, 26 USD monthly). (Source: [trainn.co Tella pricing](https://trainn.co/blog/tella-pricing/))
- API keys, the public API, webhooks and the MCP server (https://api.tella.com/mcp) are included on every plan including Pro and the free trial; plan limits such as 4K and 60 FPS apply through the API too. (Source: [Tella FAQ: does Pro include API and MCP](https://www.tella.com/help/faq/does-pro-include-api-and-mcp))
- The Tella MCP connected in this environment exposes tools such as `upload_clip`, `import_from_url`, `export_video`, `get_export_status`, `remove_silences`, `remove_fillers`, `add_zoom`, `create_motion_document`, `apply_motion_editor_commands` and `publish_to_social`. (Source: tool list observed in this session)

### Inferences
- A finished ITV MP4 could be uploaded to Tella and exported again, but that adds nothing: the expensive step (Chromium frame capture) would still happen elsewhere.
- Tella's motion documents are Tella's own format; ITV scenes would have to be rebuilt in it, which breaks rule 1 of the user's canon (HyperFrames makes the frames) and ITV's clean, local, own-keys design.
- Realistic Tella roles: editing real recordings in the cloud (silence and filler removal, zooms) and sharing or publishing. Per-seat subscription plus credits makes it a poor fit as a metered render backend.

### Gaps
- No Tella documentation was found that describes rendering arbitrary external compositions or HTML.

## 5. CPU minutes per rendered video (8 to 10 minute 1080p30 long video, 45 s 9:16 Short)

### Takeaway
ITV's own measurements on the user's laptop (Intel i5-8350U, 4 cores / 8 threads, 20 GB RAM) are about 2 minutes wall time per video minute at draft quality and about 3 to 3.5 minutes per video minute at full 1080p30. That is about 16 to 28 thread-minutes per video minute on a 2017 mobile CPU. On modern server cores I estimate 8 to 16 vCPU-minutes per video minute, central value 12. A 9 minute long video is then about 108 vCPU-minutes (range 72 to 216); a 45 s Short about 9 to 12 vCPU-minutes including startup.

### Cited Findings
- Full pipeline run: render 218 s for a 72.27 s 1080p30 video; "kb. 3 perc videópercenként" (about 3 minutes per video minute); RUNNING-COMMANDS.md says 3.5, measured on a 9 minute video. (Source: local file `C:/Users/gdp/projects/IdeaToVideo/docs/phase-0.md`, lines 29 to 33)
- Preset speeds at draft quality: 62 s of video in about 140 s; 60 s in about 130 s; 69 s in about 160 to 230 s; 61 s in about 110 s; a 43 s video in about 86 s ("so 8 minutes is about 16 minutes"). (Source: local file `C:/Users/gdp/projects/IdeaToVideo/STATUS.md`, lines 217, 253, 291, 326, 358)
- File size: 62 s draft render 27 MB; 60 s draft 24 MB. (Source: local file `C:/Users/gdp/projects/IdeaToVideo/STATUS.md`, lines 217 and 253)
- User-facing guide: "the render takes about 2 minutes of computer time per minute of video". (Source: local file `C:/Users/gdp/projects/IdeaToVideo/docs/pilot/install-guide.md`, line 49)
- Hardware of the measuring machine: Intel Core i5-8350U 1.70 GHz, 4 cores, 8 logical processors, 20 GB RAM. (Source: `Get-CimInstance Win32_Processor` run on the user's PC in this session)
- HyperFrames renders by seeking each frame in headless Chrome and encoding with FFmpeg. (Source: [HyperFrames GitHub](https://github.com/heygen-com/hyperframes))

### Inferences
- Assumption: the local render keeps all 8 threads busy. Then laptop compute is 8 x 2 to 3.5 = 16 to 28 thread-minutes per video minute.
- A current server vCPU (Ryzen 8700GE, 7950X3D, EPYC Genoa) is plausibly 1.5x to 2.5x a throttling 15 W 2017 laptop thread, giving 8 to 16 vCPU-minutes per video minute. Central value used for costs: 12 vCPU-minutes per video minute, with 2 GB RAM per vCPU for Chromium workers.
- Long video, 9 minutes: about 108 vCPU-minutes and 216 GB-minutes. Short, 45 s: about 9 vCPU-minutes of render plus 1 to 3 minutes of container start, Chrome launch and encode, so about 12 vCPU-minutes and 24 GB-minutes.
- Whisper word timestamps and Kokoro TTS add CPU time too; if they also move to the cloud, add an estimated 10% to 25% (no measurement found in this session).
- Wall time: with HyperFrames chunk fan-out (Lambda or Cloud Run) a 9 minute video can finish in a few minutes; on one 16-thread box it takes about 108 / 16 = 7 minutes of ideal parallel time, realistically 10 to 15.

### Gaps
- No published HyperFrames frames-per-second benchmark was found; the README has none. The `hyperframes benchmark` CLI command exists but was not run here.
- The real cloud figure must be measured: one test render of a 9 minute video on a 4 or 8 vCPU container would replace the 1.5x to 2.5x guess.

## 6. Cost per long video, per Short, per nightly batch, per month for 5 channels

### Takeaway
At the central estimate, a 9 minute video costs about 0.07 USD on Modal, 0.10 USD on Railway, 0.14 to 0.18 USD on Cloud Run jobs and about 0.18 USD on Lambda; a Short costs 1 to 2 cents. A nightly batch of 10 long videos and 30 Shorts is about 1 to 2.5 USD on serverless. For 5 channels at one such batch a week, Modal's free 30 USD credit covers everything (0 USD); even one batch every night (about 28.50 USD on Modal) stays near the free credit. A Hetzner AX42 (99 EUR a month plus 49 EUR setup) only wins at much higher volume or if the user wants a fixed bill.

### Cited Findings
- Unit prices used: see section 1 (Modal, Railway, Cloud Run, Lambda, Hetzner pages). (Sources: [Modal](https://modal.com/pricing); [Railway](https://railway.com/pricing); [Cloud Run](https://cloud.google.com/run/pricing); [AWS Lambda](https://aws.amazon.com/lambda/pricing/); [Hetzner AX](https://www.hetzner.com/dedicated-rootserver/matrix-ax/))
- Workload per minute of video: see section 5 (local measurements). (Source: local `STATUS.md`, `docs/phase-0.md`)

### Inferences (all my arithmetic, central estimate 12 vCPU-min and 24 GB-min per video minute)
Per video:

| Platform | 9 min long video (108 vCPU-min, 216 GB-min) | 45 s Short (12 vCPU-min, 24 GB-min) |
|---|---|---|
| Modal (preemptible, any region) | about 0.071 USD | about 0.008 USD |
| Modal non-preemptible (3x) | about 0.21 USD | about 0.024 USD |
| Railway | about 0.10 USD | about 0.011 USD |
| Cloud Run jobs (0.000018 per vCPU-s) | about 0.14 USD (0.18 at 0.000024) | about 0.016 USD |
| AWS Lambda x86, 10,240 MB (6 vCPU) | about 0.18 USD (HyperFrames example extrapolates up to 0.72) | about 0.02 USD |
| Hetzner AX42 | fixed 99 EUR a month, marginal 0 | marginal 0 |

Nightly batch, 10 long + 30 Shorts (112.5 video minutes, about 1,350 vCPU-min):

| Platform | Per batch |
|---|---|
| Modal | about 0.95 USD |
| Railway | about 1.33 USD |
| Cloud Run jobs | about 1.91 USD before free tier |
| AWS Lambda | about 2.40 USD (upper bound about 9 USD from the HyperFrames 480 frame example) |
| Hetzner AX42 | about 1.5 to 2 hours of the box; capacity about 80 video minutes per hour, so about 640 video minutes in an 8 hour night |

Monthly for 5 channels:

| Scenario | Modal | Railway | Cloud Run jobs | Lambda | Hetzner AX42 |
|---|---|---|---|---|---|
| A: one batch a week (5 channels x 2 long + 6 Shorts weekly, about 4.3 batches) | about 4 USD, fully inside the 30 USD free credit: 0 USD | about 5.70 USD of usage, Hobby 5 USD includes 5 USD: about 5.70 USD paid | about 2.40 USD after free tier | about 3.70 USD after free tier | 99 EUR (+49 EUR setup) |
| B: one batch every night (300 long + 900 Shorts a month) | about 28.50 USD, almost inside the 30 USD credit: about 0 USD (about 85 USD if non-preemptible) | about 40 USD | about 52 USD | about 65 USD | 99 EUR, about 7% to 8% of its hours used |

- Sensitivity: if the real figure is 24 vCPU-min per video minute (no speed-up over the laptop), every serverless number doubles; scenario B on Modal would be about 57 USD, so about 27 USD above the credit. Hetzner stays at 99 EUR.
- Egress: at about 25 MB per draft minute (ITV measurement), a batch is about 3 GB; on Railway egress that is about 0.15 USD a batch, on Fly about 0.06 USD. Writing to object storage with free egress (Railway object storage per its pricing page) avoids it.
- The local alternative: the user's laptop needs about 112.5 x 3 = about 5.6 hours for one batch at full quality, so one batch a night is possible locally only if the PC stays on all night, which is exactly what the user wants to avoid.

### Gaps
- The cloud vCPU speed factor is estimated, not measured.
- Step Functions, Cloud Workflows, S3/GCS request and storage costs were not itemized (the HyperFrames example shows Step Functions at 0.0004 USD per render, which is negligible).

## 7. Architecture options, file transfer, secrets, containerization

### Takeaway
Best fit for ITV: keep the Svelte/Tauri app as the control panel, and add a "render in the cloud" stage that packs the built HyperFrames project (HTML, audio, images, fonts) into a zip, uploads it to object storage, starts one serverless job per video, and pulls the MP4 back in the morning. Modal (cheapest, free credit) or Cloud Run jobs (official HyperFrames Terraform path) for per-job serverless; Hetzner AX42 with a small queue only if volume grows to many hours a night.

### Cited Findings
- HyperFrames already supports Docker rendering and has official chunked cloud paths with object storage in the middle (S3 for Lambda, GCS for Cloud Run). (Source: [HyperFrames GitHub](https://github.com/heygen-com/hyperframes); [Lambda docs](https://hyperframes.heygen.com/deploy/aws-lambda); [Cloud Run docs](https://hyperframes.heygen.com/deploy/gcp-cloud-run))
- Batch rendering exists for Cloud Run: `render-batch` takes JSONL with `--max-concurrent`. (Source: [Cloud Run docs](https://hyperframes.heygen.com/deploy/gcp-cloud-run))
- HeyGen hosted cloud shows the packaging model: one zip under 200 MB, cached media uploads, `.hyperframesignore`, callback URL, idempotency key. (Source: [HeyGen cloud docs](https://hyperframes.heygen.com/deploy/cloud))
- Railway object storage is 0.015 USD per GB month with free egress. (Source: [Railway pricing](https://railway.com/pricing))
- ITV's runner is a Node process, one command per process, JSON in on stdin and JSON lines out; keys live in the OS keychain (`keys.rs`). (Source: local file `C:/Users/gdp/projects/IdeaToVideo/CLAUDE.md`)

### Inferences
- (a) Serverless per job (Modal, Cloud Run jobs, Railway cron job): 0 cost when idle, scales to 40 parallel jobs, so a whole batch finishes in well under an hour. Needs a container image with Node 22.19+, the pinned Chrome (HyperFrames uses its own managed browser, Chrome 158 at time of writing), FFmpeg, and ITV's bundled OFL fonts installed so Chromium never falls back to system fonts.
- (b) One scheduled VPS or dedicated server with a queue (Hetzner AX42): a simple job table (for example in the existing Neon Postgres or a JSON queue in object storage), a systemd timer at night, the same container. Fixed bill, no cold starts, but the user maintains a Linux server, and Hetzner pricing proved volatile in 2026.
- (c) Local: 0 USD, but the PC must stay on; the laptop does about 20 video minutes an hour at full quality.
- Secrets: the render step itself needs no AI or TTS keys, only storage credentials (a scoped bucket token). If voice (ElevenLabs) and LLM steps move to the cloud too, use the platform's secret store (Modal Secrets, Railway variables, Google Secret Manager) and never bake keys into the image. Keeping script, voice and Whisper local and offloading only the render keeps the cloud side key-free and copyright-clean.
- Files there and back: zip the built project, upload with a presigned URL, the job writes `video.mp4.part` then renames to `video.mp4` (matching ITV's rule), the app polls or receives a callback and downloads. Google Drive can be a destination for the user but is a poor job input (quota, OAuth); object storage is better.
- Cross-platform: the container is Linux on every platform, which also serves the macOS build plan.

### Gaps
- Not checked: whether Modal's preemption can interrupt a long single-container render, and how often. Chunking or per-scene renders reduce the risk.

## 8. Pitfalls

### Takeaway
The main risks are Chromium in containers (browser version, fonts, shared memory), per-invocation limits (Lambda 15 minutes, ffmpeg timeout), preemption on cheap serverless tiers, egress fees, and vendor price volatility (Hetzner 2026). HyperFrames' frame seeking keeps output deterministic, which is what makes chunked parallel rendering safe.

### Cited Findings
- Determinism: "the same input produces the same video". (Source: [HyperFrames GitHub](https://github.com/heygen-com/hyperframes))
- Browser pinning: the Cloud Run renderer uses Chrome 158; existing deployments need an image rebuild to get a browser update. (Source: [Cloud Run docs](https://hyperframes.heygen.com/deploy/gcp-cloud-run))
- Lambda: 15 minute per invocation limit, default ffmpeg timeout 300,000 ms, `ffmpeg_timeout` on long videos, SDR only, 256 KiB Step Functions input, no completion webhook, one stack per region. (Source: [Lambda docs](https://hyperframes.heygen.com/deploy/aws-lambda))
- Cold starts: Remotion's cold versus warm renders differed by a few seconds and under 0.01 USD. (Source: [Remotion cost example](https://www.remotion.dev/docs/lambda/cost-example))
- Modal non-preemptible costs 3x; region pinning 1.15x to 1.75x. (Source: [Modal pricing](https://modal.com/pricing))
- Egress: Railway 0.05 USD per GB, Fly 0.02 USD per GB in Europe and North America. (Source: [Railway pricing](https://railway.com/pricing); [Fly.io pricing](https://docs.fly.io/about/pricing))
- Hetzner raised prices twice in 2026, the April round also for existing customers. (Source: [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1))
- HeyGen hosted: media above the 200 MB archive can be referenced by public unsigned URL. (Source: [HeyGen cloud docs](https://hyperframes.heygen.com/deploy/cloud))

### Inferences
- Fonts: if the image lacks ITV's bundled OFL fonts, Chromium silently substitutes, and the cloud MP4 will differ from the local preview. Copy the fonts folder into the image and check one frame against a local render (PSNR, as ITV already does for avatar composites).
- Chromium in Docker usually needs a larger `/dev/shm` or `--disable-dev-shm-usage`, and runs as non-root with the sandbox handled; HyperFrames' own Docker path should be used rather than a hand-rolled image.
- Spin-up cost: image pull plus Chrome launch is roughly a minute per job; for 30 Shorts it is cheaper to render several Shorts per container.
- Treat ITV's paid-service rules the same way for the cloud: show the estimated cloud cost on the Preview tab, never repeat a paid job automatically, fall back to local render if the cloud job fails.

### Gaps
- No measured cold start time for a HyperFrames container on Modal or Cloud Run was found.

## 9. "Higgsfield editing room" and "Boat.dev"

### Takeaway
Higgsfield Editing Room exists: a browser timeline for AI edits of selected moments in uploaded footage (swap a person, change the angle). It is generative video editing, not a render farm for HTML compositions. "Boat.dev" returned nothing and is probably a mistranscription.

### Cited Findings
- Higgsfield Editing Room: browser-based timeline to modify selected moments in an uploaded video; six tools including person swap across shots and angle change; edit selection 2 to 30 s; source video up to 10 minutes. (Source: [Higgsfield blog](https://higgsfield.ai/blog/higgsfield-editing-room); [AlphaSignal](https://alphasignal.ai/news/higgsfield-s-editing-room-lets-you-surgically-swap-scenes-without-reshooting))
- Pricing claims: first 60 seconds of editing advertised as free (third party); the price shows on the Generate button before each edit. (Source: [aliteq](https://aliteq.com/higgsfield-editing-room.md))
- Higgsfield also announced "vibe editing" for AI automated motion graphics. (Source: [GamesBeat](https://gamesbeat.com/higgsfield-introduces-vibe-editing-for-ai-automated-motion-graphics/))
- A search for "Boat.dev" with video editing terms returned no matching product. (Source: web search in this session, no result)

### Inferences
- Editing Room conflicts with ITV's rules (no recognizable real person, AI prompts never name real people) and is per-edit paid; it is not a fit for ITV's pipeline.
- "Boat.dev" may be a mishearing of a similarly named tool (candidates such as Bolt.new or Boot.dev are guesses, not verified).

### Gaps
- Cannot identify "Boat.dev" without the original video or a spelling.
