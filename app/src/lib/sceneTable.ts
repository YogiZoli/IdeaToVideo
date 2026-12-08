// sceneTable.ts: the Scenes tab's table after a runner command (first video fixes, DECISIONS 212).
// Only an answer that carries the table replaces it. On 2026-12-07 "screen-translate" answered
// { translated: 0, skipped: "no AI" } after the scene plan, that answer became the table, and the
// tab crashed on `table.rows.length` (ui_crash, "Cannot read properties of undefined").
// Pure, no Tauri imports.

export type TableLike = { rows: unknown[]; gaps: unknown[]; warnings: unknown[]; [k: string]: unknown };

/** The new table, or null when the answer has none (the caller reloads it then). */
export function tableFrom<T extends TableLike>(answer: unknown): T | null {
  const r = answer as Partial<T> | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.rows)) return null;
  // a plan made by rule has no AI gaps or notes: the table always has both lists
  return { ...r, gaps: Array.isArray(r.gaps) ? r.gaps : [], warnings: Array.isArray(r.warnings) ? r.warnings : [] } as T;
}
