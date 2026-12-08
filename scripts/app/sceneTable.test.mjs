// The Scenes tab's table (DECISIONS 212): an answer without rows never becomes the table.
import test from "node:test";
import assert from "node:assert/strict";
import { tableFrom } from "../../app/src/lib/sceneTable.ts";

test("the answer of screen-translate is not a table (the ui_crash of 2026-12-07)", () => {
  assert.equal(tableFrom({ translated: 0, skipped: "no AI" }), null);
  assert.equal(tableFrom(null), null);
  assert.equal(tableFrom(undefined), null);
});

test("a rule-made plan gets empty gaps and notes", () => {
  const t = tableFrom({ rows: [{ index: 0 }], fellBack: true, gaps: undefined });
  assert.deepEqual(t.gaps, []);
  assert.deepEqual(t.warnings, []);
  assert.equal(t.rows.length, 1);
  assert.equal(t.fellBack, true);
});
