import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderVideo } from "./index.mjs";

// DECISIONS 126: hyperframes 0.8.181 opens a temporary folder next to the
// output file, so the render writes into a short folder of its own and the
// MP4 is copied into out/. A project path of about 260 characters renders.
function longProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "itv-long-"));
  let dir = root;
  while (dir.length < 250) dir = path.join(dir, "a-rather-long-folder-name");
  dir = path.join(dir, "x".repeat(Math.max(1, 260 - dir.length - 1)));
  fs.mkdirSync(path.join(dir, "build"), { recursive: true });
  fs.writeFileSync(path.join(dir, "build", "index.html"), "<html></html>");
  return { root, dir };
}

const shell = async () => ({ source: "managed", path: "shell.exe" });

test("a render on a ~260 character project path lands in out/ and leaves no temp folder", async () => {
  const { root, dir } = longProject();
  assert.ok(dir.length >= 258, String(dir.length));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "itv-r-test-"));
  let output = null;
  const run = async (args) => {
    output = args[args.indexOf("-o") + 1];
    fs.writeFileSync(output, "mp4");
    return { code: 0, tail: "Render complete" };
  };
  const r = await renderVideo(dir, { env: { ITV_RENDER_TMP: tmpRoot }, run, browserFor: shell, measure: async () => 1.5 });
  assert.ok(output.startsWith(tmpRoot), output);
  assert.ok(output.length < 120, output);
  assert.equal(path.dirname(r.file), path.join(dir, "out"));
  assert.equal(fs.readFileSync(r.file, "utf8"), "mp4");
  assert.deepEqual(fs.readdirSync(tmpRoot), []);
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test("a failed render cleans its temp folder too", async () => {
  const { root, dir } = longProject();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "itv-r-test-"));
  const run = async (args) => {
    fs.writeFileSync(path.join(path.dirname(args[args.indexOf("-o") + 1]), "partial"), "");
    return { code: 1, tail: "boom" };
  };
  await assert.rejects(renderVideo(dir, { env: { ITV_RENDER_TMP: tmpRoot }, run, browserFor: shell, measure: async () => 0 }), /The render failed/);
  assert.deepEqual(fs.readdirSync(tmpRoot), []);
  assert.deepEqual(fs.readdirSync(path.join(dir, "out")), []);
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test("the render asks for the shell and shows the download in words", async () => {
  const { root, dir } = longProject();
  const steps = [];
  const browserFor = async ({ onProgress }) => {
    onProgress({ step: "browser", percent: 40 });
    return { source: "managed", path: "shell.exe" };
  };
  const run = async (args) => {
    fs.writeFileSync(args[args.indexOf("-o") + 1], "mp4");
    return { code: 0, tail: "" };
  };
  await renderVideo(dir, { env: {}, run, browserFor, measure: async () => 1, onProgress: (p) => steps.push(p) });
  assert.deepEqual(steps[0], { step: "browser", message: "Downloading the render browser" });
  fs.rmSync(root, { recursive: true, force: true });
});

// ---- DECISIONS 209: streaming capture, real frames, a disk that is too small ----------------
import { engineEvent, renderMeter, diskNeed, renderArgs, RENDER_ENV } from "./index.mjs";
import { ensureRenderRoom } from "../../disk.mjs";

const DISK = `[INFO] [Render] Failure summary {"failedStage":"Measuring capture speed"} Disk capture may need ~42658.1 MB of temporary frame storage, but only 36128.6 MB is free at C:/Users/x/AppData/Local/Temp/hf-render-PM6MoE/captured-frames. Disk capture stores every frame`;

test("the engine's machine lines are read; the video files it extracts are not frames", () => {
  assert.deepEqual(engineEvent('@hf-progress {"code":"capture","done":812,"total":20572,"pct":27}'), { code: "capture", done: 812, total: 20572 });
  assert.deepEqual(engineEvent('@hf-progress {"code":"extract_video","done":1,"total":5,"pct":21}'), { code: "extract_video", done: 1, total: 5 });
  assert.deepEqual(engineEvent("  ███  40%  Streaming frame 120/3000 (4 workers)"), { code: "capture", done: 120, total: 3000 });
  assert.equal(engineEvent("Extracting video frames 1/5"), null);
  const m = renderMeter();
  // five video files: the bar stays in its setup part (on 2026-12-07 it read 95%)
  for (let i = 1; i <= 5; i++) assert.ok(m.take({ code: "extract_video", done: i, total: 5 }, 1000).percent <= 4);
  m.take({ code: "start_browsers", done: 0, total: 4 }, 2000);
  let p = m.take({ code: "capture", done: 0, total: 20000 }, 10000);
  assert.equal(p.percent, 5);
  assert.equal(p.leftSeconds, undefined, "no time left before a real rate");
  p = m.take({ code: "capture", done: 100, total: 20000 }, 20000);
  assert.equal(p.fps, 10);
  assert.ok(Math.abs(p.leftSeconds - (19900 / 10 + 10)) < 2, String(p.leftSeconds));
  p = m.take({ code: "capture", done: 10000, total: 20000 }, 1010000);
  assert.equal(p.percent, 50);
  assert.equal(p.frame, 10000);
  assert.equal(p.words, "Recording frames");
  assert.ok(m.take({ code: "assemble", done: 1, total: 10 }, 2020000).percent >= 98);
});

test("the render streams its frames; a draft has half the frames", () => {
  assert.equal(RENDER_ENV.HF_CAPTURE_PARALLEL_STREAM, "true");
  assert.deepEqual(renderArgs("o.mp4", "standard"), ["render", "-o", "o.mp4", "--quality", "standard"]);
  assert.deepEqual(renderArgs("o.mp4", "draft"), ["render", "-o", "o.mp4", "--quality", "draft", "--fps", "15"]);
  assert.deepEqual(renderArgs("o.mp4", "standard", { oneWorker: true }).slice(-2), ["--workers", "1"]);
  assert.deepEqual(diskNeed(DISK), { needMB: 42658.1, freeMB: 36128.6, where: "C:/Users/x/AppData/Local/Temp/hf-render-PM6MoE/captured-frames." });
});

test("a render that needs more room than is free goes on with one recorder, and says it plainly if that fails too", async () => {
  const { root, dir } = longProject();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "itv-r-test-"));
  const calls = [];
  const opts = [];
  const run = async (args, o) => {
    calls.push(args);
    opts.push(o);
    if (!args.includes("--workers")) return { code: 1, tail: DISK };
    o.onLine('@hf-progress {"code":"capture","done":10,"total":10,"pct":80}');
    fs.writeFileSync(args[args.indexOf("-o") + 1], "mp4");
    return { code: 0, tail: "Render complete" };
  };
  const seen = [];
  const r = await renderVideo(dir, { env: { ITV_RENDER_TMP: tmpRoot }, run, browserFor: shell, measure: async () => 1, onProgress: (p) => seen.push(p) });
  assert.equal(calls.length, 2);
  assert.equal(opts[0].extraEnv.HF_CAPTURE_PARALLEL_STREAM, "true");
  assert.equal(opts[0].lowPriority, true, "the render runs below normal priority");
  assert.ok(fs.existsSync(r.file));
  assert.ok(seen.some((p) => /one recorder/.test(p.words ?? "")));
  assert.ok(seen.some((p) => p.frame === 10 && p.frames === 10));
  const never = async () => ({ code: 1, tail: DISK });
  await assert.rejects(renderVideo(dir, { env: { ITV_RENDER_TMP: tmpRoot }, run: never, browserFor: shell, measure: async () => 1 }), /not enough free disk space for the render's working files: it needs about 41\.7 GB and 35\.3 GB is free/);
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test("the room check before a render says the real need in plain words", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "itv-room-"));
  assert.doesNotThrow(() => ensureRenderRoom(dir, 60, { ITV_RENDER_TMP: dir }));
  // a video of a hundred thousand hours needs more than any disk has
  assert.throws(() => ensureRenderRoom(dir, 3.6e8, { ITV_RENDER_TMP: dir }), /There is not enough free disk space for the finished video: it needs about [\d.]+ GB and [\d.]+ GB is free/);
  fs.rmSync(dir, { recursive: true, force: true });
});
