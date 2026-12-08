// Delete a video (first video fixes, part 8, DECISIONS 212): from the ONE Video list and from
// Today's Latest videos. The app asks once; the folder goes to the recycle bin (the Trash on a
// Mac), so it can be brought back from there. Nothing is deleted for good.
import { ask } from "@tauri-apps/plugin-dialog";
import { deleteVideo } from "./api";

/** Asks once, then moves the video to the recycle bin. True when it went. */
export async function askDeleteVideo(p: { title: string; dir: string }): Promise<boolean> {
  const ok = await ask(`Delete "${p.title}"? It goes to the recycle bin (the Trash on a Mac), so you can still get it back from there.`, { title: "Delete a video", kind: "warning", okLabel: "Delete", cancelLabel: "Keep it" });
  if (!ok) return false;
  await deleteVideo(p.dir);
  return true;
}
