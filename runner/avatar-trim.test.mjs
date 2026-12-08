// avatar-trim.test.mjs: first video fixes, part 7 (DECISIONS 212). An avatar clip is cut to the
// speech, never a silent moving head; a ready comment-call clip is swapped or taken out with no new
// reading; one avatar clip goes while the others stay.

import "./fixtures/test-catalog.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { speechSpanFrom, trimToSpeech, duration } from "./audio.mjs";
import { speechWindow, avatarPlan, trimAvatarClips, removeAvatarClip, shiftAvatar, currentAvatar } from "./gates/avatar/index.mjs";
import { makeVoice, rejoinVoice, VOICE_PROVIDERS } from "./gates/voice/index.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ffdir = path.join(here, "..", "app", "src-tauri", "ffmpeg");
const exe = process.platform === "win32" ? ".exe" : "";
const env = { ...process.env, HYPERFRAMES_FFMPEG_PATH: path.join(ffdir, "ffmpeg" + exe), HYPERFRAMES_FFPROBE_PATH: path.join(ffdir, "ffprobe" + exe) };
const haveFf = fs.existsSync(env.HYPERFRAMES_FFMPEG_PATH);
const skip = !haveFf && "bundled ffmpeg not fetched";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv-avt-"));
const ff = (args) => {
  const r = spawnSync(env.HYPERFRAMES_FFMPEG_PATH, ["-y", "-v", "error", ...args]);
  assert.equal(r.status, 0, String(r.stderr));
};
// a clip that talks (a tone) for `talk` seconds, then is silent for `quiet` seconds
function talkingClip(file, talk, quiet) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const total = talk + quiet;
  ff(["-f", "lavfi", "-i", `testsrc=size=320x180:rate=15:duration=${total}`, "-f", "lavfi", "-i", `sine=frequency=330:duration=${talk}`, "-filter_complex", `[1:a]apad=whole_dur=${total}[a]`, "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-t", String(total), file]);
  return file;
}

test("the speech of a clip from silencedetect: the silent end goes, a little air stays", () => {
  const err = "[silencedetect] silence_start: 6.02\n[silencedetect] silence_end: 18 | silence_duration: 11.98\n";
  assert.deepEqual(speechSpanFrom(err, 18), { start: 0, end: 6.37, total: 18, trimmed: true });
  assert.deepEqual(speechSpanFrom("", 10), { start: 0, end: 10, total: 10, trimmed: false }, "talk to the end: nothing to cut");
  const both = "silence_start: 0\nsilence_end: 1.5\nsilence_start: 4\nsilence_end: 9\n";
  assert.deepEqual(speechSpanFrom(both, 9), { start: 1.35, end: 4.35, total: 9, trimmed: true });
  assert.equal(speechSpanFrom("silence_start: 0\nsilence_end: 5\n", 5), null, "all silence");
});

test("trimToSpeech: a clip with 4 s of silence at the end is cut to its talk", { skip }, async () => {
  const dir = tmp();
  try {
    const clip = talkingClip(path.join(dir, "end.mp4"), 2, 4);
    const r = await trimToSpeech(clip, path.join(dir, "end.speech.mp4"), env);
    assert.equal(r.file, path.join(dir, "end.speech.mp4"));
    const seconds = await duration(r.file, env);
    assert.ok(seconds > 2 && seconds < 2.8, `cut to the talk: ${seconds} s`);
    assert.equal(fs.existsSync(`${r.file}.part`), false, "no half file left");
    const whole = await trimToSpeech(talkingClip(path.join(dir, "all.mp4"), 3, 0), path.join(dir, "all.speech.mp4"), env);
    assert.equal(whole.file, path.join(dir, "all.mp4"), "nothing to cut: the clip itself");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("speechWindow: the words of a scene, never over a call clip or the end screen", () => {
  const words = [{ text: "And", start: 644.5, end: 644.8 }, { text: "now", start: 645, end: 646.85 }, { text: "after", start: 670, end: 671 }];
  // the first video's closing: 41 s of scene, 3 s of words, then the end clip and the end screen
  const gaps = [{ start: 647.367, end: 665.134 }, { start: 665.734, end: 685.73 }];
  assert.deepEqual(speechWindow(words, 644.34, 685.73, gaps), { start: 644.35, duration: 2.85 });
  assert.equal(speechWindow(words, 650, 660, gaps), null, "only a clip plays there: no avatar");
  assert.deepEqual(speechWindow(words, 0, 3, []) ?? null, null, "no words at all");
  const w = speechWindow([{ text: "Hi", start: 0.05, end: 2 }], 0, 10.2, []);
  assert.deepEqual(w, { start: 0, duration: 2.35 }, "the opening starts at 0, ends after its last word");
});

// a project with a voice: two narration blocks, one ready call clip between them
async function voiced(dir) {
  fs.writeFileSync(path.join(dir, "script.md"), "# T\n\n## OPEN\n\nHello there.\n\n## 1. Rented\n\nFollowers are rented.\n\n## OWN\n\nOwn them.\n");
  talkingClip(path.join(dir, "segments", "middle.mp4"), 3, 0);
  fs.writeFileSync(path.join(dir, "script.json"), JSON.stringify({ sections: [{ name: "Rented", highestValue: true }], segmentCalls: [{ slot: "middle", keyword: "COURSE", temperature: "warm", file: "segments/middle.mp4", seconds: 3 }], endScreen: 2 }));
  const tone = path.join(dir, "tone.mp3");
  ff(["-f", "lavfi", "-i", "sine=frequency=220:duration=1.5", "-c:a", "libmp3lame", tone]);
  VOICE_PROVIDERS.stand_in = { speak: async ({ text }) => ({ audio: fs.readFileSync(tone), ext: "mp3", words: [{ text: text.split(" ")[0], start: 0.1, end: 0.6 }] }) };
  try {
    return await makeVoice({ projectDir: dir, narrator: { provider: "stand_in", voice: "x" }, apiKey: "k", env });
  } finally {
    delete VOICE_PROVIDERS.stand_in;
  }
}

test("a ready call clip swapped or taken out: no new reading, the words and the avatar move with it", { skip }, async () => {
  const dir = tmp();
  try {
    const before = await voiced(dir);
    const oldWords = JSON.parse(fs.readFileSync(path.join(dir, "audio", "stt.json"), "utf8")).words;
    const g = before.inserts[0];
    // an avatar clip after the call, made for this narration
    fs.mkdirSync(path.join(dir, "avatar"));
    fs.writeFileSync(path.join(dir, "avatar", "close.mp4"), "clip");
    const vo = path.join(dir, "audio", "vo.mp3");
    fs.writeFileSync(path.join(dir, "avatar", "avatar.json"), JSON.stringify({ lookId: "l", voBytes: fs.statSync(vo).size, segments: [{ name: "open", start: 0, duration: 1, file: "avatar/close.mp4" }, { name: "close", start: oldWords[2].start, duration: 1, file: "avatar/close.mp4" }] }));

    // a longer clip at the same place: 5 s instead of 3 s
    talkingClip(path.join(dir, "segments", "middle.mp4"), 5, 0);
    const sj = path.join(dir, "script.json");
    fs.writeFileSync(sj, JSON.stringify({ ...JSON.parse(fs.readFileSync(sj, "utf8")), segmentCalls: [{ slot: "middle", keyword: "GUIDE", temperature: "cold", file: "segments/middle.mp4", seconds: 5 }] }));
    const r = await rejoinVoice({ projectDir: dir, env });
    const words = JSON.parse(fs.readFileSync(path.join(dir, "audio", "stt.json"), "utf8")).words;
    assert.equal(r.info.inserts[0].keyword, "GUIDE");
    assert.ok(Math.abs(r.info.inserts[0].seconds - 5) < 0.15, `the new clip's sound: ${r.info.inserts[0].seconds}`);
    assert.equal(r.info.inserts[0].start, g.start, "the place is the same");
    assert.deepEqual(words.slice(0, 2), oldWords.slice(0, 2), "the words before it stay");
    const moved = words[2].start - oldWords[2].start;
    assert.ok(Math.abs(moved - 2) < 0.15, `the words after it move by the 2 s more: ${moved}`);
    assert.ok(Math.abs(r.info.seconds - before.seconds - 2) < 0.2, `the narration is 2 s longer: ${r.info.seconds}`);
    const a = shiftAvatar(dir, r.shift);
    assert.equal(a.segments[0].start, 0, "the opening stays");
    assert.equal(a.segments[1].start, words[2].start, "the closing keeps its words");
    assert.equal(a.voBytes, fs.statSync(vo).size, "the clips belong to the new narration");

    // taken out: no call there at all
    fs.writeFileSync(sj, JSON.stringify({ ...JSON.parse(fs.readFileSync(sj, "utf8")), segmentCalls: [] }));
    const out = await rejoinVoice({ projectDir: dir, env });
    assert.deepEqual(out.info.inserts, []);
    const after = JSON.parse(fs.readFileSync(path.join(dir, "audio", "stt.json"), "utf8")).words;
    assert.ok(Math.abs(after[2].start - (oldWords[2].start - 3 - 0.6)) < 0.15, `the clip and its pause are gone: ${after[2].start}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the avatar plan: the call places, each cut to its words; a long clip is cut free; one clip goes, the others stay", { skip }, async () => {
  const dir = tmp();
  try {
    fs.mkdirSync(path.join(dir, "audio"));
    ff(["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", "20", "-c:a", "libmp3lame", path.join(dir, "audio", "vo_bgm.mp3")]);
    ff(["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", "20", "-c:a", "libmp3lame", path.join(dir, "audio", "vo.mp3")]);
    const sentences = [
      { id: "S1", start: 0.1, end: 3, dur: 2.9, words: 4, text: "Hello there." },
      { id: "S2", start: 4, end: 7, dur: 3, words: 3, text: "Comment GUIDE below." },
      { id: "S3", start: 8, end: 12, dur: 4, words: 3, text: "Thanks for watching." },
    ];
    fs.writeFileSync(path.join(dir, "sentences.json"), JSON.stringify(sentences));
    fs.writeFileSync(path.join(dir, "words.json"), JSON.stringify([{ text: "Hello", start: 0.1, end: 3 }, { text: "Comment", start: 4, end: 7 }, { text: "Thanks", start: 8, end: 12 }]));
    fs.writeFileSync(path.join(dir, "audio", "voice.json"), JSON.stringify({ inserts: [], endScreen: { start: 12.6, seconds: 7.4 } }));
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify({ scenes: [{ from: "S1" }, { from: "S2", call: { slot: "start", keyword: "GUIDE", temperature: "cold" } }, { from: "S3" }] }));
    const plan = await avatarPlan(dir, { env });
    assert.deepEqual(plan.segments.map((s) => s.name), ["open", "call-start", "close"], "the comment call the narrator says can have an avatar too");
    assert.match(plan.segments[1].label, /Comment call GUIDE \(start\)/);
    const close = plan.segments[2];
    assert.equal(close.scene.duration, 12, "the closing scene runs to the end screen's end");
    assert.deepEqual({ start: close.start, duration: close.duration }, { start: 8, duration: 4.35 }, "the clip is only its words");

    // a closing clip made over the whole scene, before the cut existed
    fs.mkdirSync(path.join(dir, "avatar"));
    ff(["-f", "lavfi", "-i", "testsrc=size=320x180:rate=15:duration=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", path.join(dir, "avatar", "close.mp4")]);
    ff(["-f", "lavfi", "-i", "testsrc=size=320x180:rate=15:duration=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", path.join(dir, "avatar", "open.mp4")]);
    const voBytes = fs.statSync(path.join(dir, "audio", "vo.mp3")).size;
    fs.writeFileSync(path.join(dir, "avatar", "avatar.json"), JSON.stringify({ lookId: "l", format: "mp4", voBytes, segments: [{ name: "open", label: "Opening", start: 0, duration: 3, file: "avatar/open.mp4" }, { name: "close", label: "Closing", start: 8, duration: 12, file: "avatar/close.mp4" }] }));
    const again = await avatarPlan(dir, { env });
    assert.deepEqual(again.trimmable, [{ name: "close", label: "Closing", from: 12, to: 4.35 }]);
    const t = await trimAvatarClips(dir, { env });
    assert.deepEqual(t.trimmed, [{ name: "close", from: 12, to: 4.35 }]);
    const cut = await duration(path.join(dir, "avatar", "close.mp4"), env);
    assert.ok(cut < 5, `the closing clip is cut: ${cut} s`);
    assert.ok(fs.existsSync(path.join(dir, "avatar", "close.full.mp4")), "the whole clip is kept beside it");
    assert.deepEqual((await avatarPlan(dir, { env })).trimmable, [], "nothing more to cut");

    const left = removeAvatarClip(dir, "close");
    assert.deepEqual(left.segments.map((s) => s.name), ["open"], "the opening stays");
    assert.equal(fs.existsSync(path.join(dir, "avatar", "close.mp4")), false);
    assert.equal(fs.existsSync(path.join(dir, "avatar", "close.full.mp4")), false);
    assert.throws(() => removeAvatarClip(dir, "close"), /already gone/);
    assert.equal(removeAvatarClip(dir, "open"), null, "the last one out: no avatar");
    assert.equal(currentAvatar(dir), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
