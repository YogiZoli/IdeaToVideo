// next-step.test.mjs: the runner's side of Phase 11 item 2 (DECISIONS 203). The "script approved"
// field is set only by the Script tab's own Approve, never by a run approving the gate by itself,
// and is cleared by a new or edited script; list-projects and playlist-guide hand it to the window.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { importCourse } from "./course/index.mjs";
import { saveResearch } from "./planner/index.mjs";
import { loadProject, setGate, saveProject } from "./project.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(HERE, "fixtures", "example-course-content-structure.json");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "itv-next-"));

function run(command, input) {
  const r = spawnSync(process.execPath, [path.join(HERE, "main.mjs"), command], { input: JSON.stringify(input), encoding: "utf8" });
  const last = JSON.parse(r.stdout.trim().split("\n").at(-1));
  assert.equal(last.event, "result", `${command}: ${r.stdout}${r.stderr}`);
  return last.data;
}

function lessonWithScript() {
  const projectsDir = tmp();
  const { lessons } = importCourse({ projectsDir, file: FIXTURE });
  const dir = lessons[0].dir;
  fs.writeFileSync(path.join(dir, "script.md"), "## Opening\nHello.\n");
  saveProject(dir, setGate(loadProject(dir), "script", { state: "pending", mode: "custom" }));
  return { projectsDir, dir };
}

test("script approved: only the Script tab's own Approve sets it, the schema keeps it", () => {
  const { dir } = lessonWithScript();
  // a run (the recipe run, the Night shift) approves the gate without a person
  let r = run("approve-gate", { projectDir: dir, gate: "script" });
  assert.equal(r.scriptApproved, null);
  assert.equal(loadProject(dir).scriptApproved, undefined);
  r = run("approve-gate", { projectDir: dir, gate: "script", byYou: true });
  assert.match(r.scriptApproved.at, /^\d{4}-\d{2}-\d{2}T/);
  // loadProject validates against project.schema.json: the field is allowed
  assert.equal(loadProject(dir).scriptApproved.at, r.scriptApproved.at);
  assert.match(fs.readFileSync(path.join(dir, "log.txt"), "utf8"), /script: approved by you/);
  // byYou on another gate sets nothing
  run("approve-gate", { projectDir: dir, gate: "voice", byYou: true });
  assert.equal(loadProject(dir).scriptApproved.at, r.scriptApproved.at);
});

test("script approved: an edited or new script is not the approved one any more", () => {
  const { dir } = lessonWithScript();
  run("approve-gate", { projectDir: dir, gate: "script", byYou: true });
  run("save-script", { projectDir: dir, markdown: "## Opening\nHello again.\n" });
  assert.equal(loadProject(dir).scriptApproved, undefined);
  run("approve-gate", { projectDir: dir, gate: "script", byYou: true });
  saveProject(dir, setGate(loadProject(dir), "script", { state: "running" }));
  assert.equal(loadProject(dir).scriptApproved, undefined);
});

test("list-projects and playlist-guide carry the state the window shows", () => {
  const { projectsDir, dir } = lessonWithScript();
  run("approve-gate", { projectDir: dir, gate: "script", byYou: true });
  const { projects } = run("list-projects", { projectsDir });
  const mine = projects.find((p) => p.dir === dir);
  assert.ok(mine.scriptApproved?.at);
  assert.equal(mine.upload, null);
  assert.equal(mine.series.playlistPosition, 1);

  const identityDir = tmp();
  let g = run("playlist-guide", { projectsDir, identityDir });
  assert.equal(g.research, null);
  assert.equal(g.playlists.length, 1);
  assert.equal(g.playlists[0].videos.length, 4);
  assert.ok(g.playlists[0].videos[0].scriptApproved?.at);
  assert.equal(g.playlists[0].videos[1].scriptApproved, null);
  saveResearch(identityDir, { seeds: ["a"], keywords: [{ keyword: "a", volume: 1, competition: 1, score: 1 }, { keyword: "b", volume: 1, competition: 1, score: 1 }] }, "2026-11-07T00:00:00Z");
  g = run("playlist-guide", { projectsDir: tmp(), identityDir });
  assert.deepEqual(g, { research: { keywords: 2, at: "2026-11-07T00:00:00Z" }, playlists: [] });
});
