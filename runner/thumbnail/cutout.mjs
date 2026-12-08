// thumbnail/cutout.mjs: the user's profile photo with the background taken away,
// for the thumbnail made by code (DECISIONS 214). The same person model as
// RecCut's cut-out (recorded/matte.mjs: MODNet, Apache 2.0, downloaded once into
// the shared models folder, checked by hash), run once on one picture. The result
// is a PNG with see-through around the person, kept next to the photo
// (<identity>/photos/.cutout/<photo>.<size>.<mtime>.png), so a photo is cut out
// once, and again only when it changes. Nothing leaves this computer.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { bins } from "../audio.mjs";
import { ensureMatte, matteFile, inputSize, toInput, toMask } from "../recorded/matte.mjs";

const run = (bin, args, input = null) =>
  new Promise((resolve, reject) => {
    const p = spawn(bin, args, { windowsHide: true });
    const out = [];
    let err = "";
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg: ${err.trim().split(/\r?\n/).slice(-1)[0] ?? code}`))));
    if (input) p.stdin.end(input);
    else p.stdin.end();
  });

/** Where the cut-out of a photo is kept. Pure. */
export function cutoutPath(photo) {
  const st = fs.statSync(photo);
  return path.join(path.dirname(photo), ".cutout", `${path.basename(photo)}.${st.size}.${Math.round(st.mtimeMs)}.png`);
}

/**
 * The photo's cut-out PNG (made once). `run` and `infer` are swapped only by a test. Returns the
 * file, or throws a plain sentence.
 */
export async function photoCutout({ photo, env = process.env, onProgress = () => {}, parts = {} }) {
  const out = cutoutPath(photo);
  if (fs.existsSync(out)) return out;
  const { ffmpeg } = bins(env);
  const exec = parts.run ?? run;
  // the model's input: the photo at its own aspect ratio, about 512 wide
  const meta = await readSize(photo, ffmpeg, exec);
  const size = inputSize(meta.width, meta.height);
  const rgb = await exec(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", photo, "-vf", `scale=${size.width}:${size.height}:flags=bilinear`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
  onProgress({ step: "cutout" });
  const mask = parts.infer ? await parts.infer(rgb, size) : await infer(rgb, size, env);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const raw = `${out}.mask.gray`;
  fs.writeFileSync(raw, Buffer.from(mask.buffer, mask.byteOffset, mask.byteLength));
  const h = Math.min(1400, meta.height);
  const w = Math.round((meta.width * h) / meta.height / 2) * 2;
  const part = `${out}.part.png`;
  try {
    await exec(ffmpeg, [
      "-y", "-hide_banner", "-loglevel", "error",
      "-i", photo,
      "-f", "rawvideo", "-pix_fmt", "gray", "-s", `${size.width}x${size.height}`, "-i", raw,
      "-filter_complex", `[0:v]scale=${w}:${h}:flags=lanczos,format=rgba[p];[1:v]scale=${w}:${h}:flags=bicubic,gblur=sigma=1.0[a];[p][a]alphamerge[o]`,
      "-map", "[o]", "-frames:v", "1", "-f", "image2", "-vcodec", "png", part,
    ]);
    fs.renameSync(part, out);
  } finally {
    fs.rmSync(raw, { force: true });
    fs.rmSync(part, { force: true });
  }
  return out;
}

async function readSize(photo, ffmpeg, exec) {
  // the size from two raw gray frames: the whole photo (width x height bytes) and one row of it
  const r = await exec(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", photo, "-vf", "scale=iw:ih", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"]);
  // a gray frame has width*height bytes; the width comes from a 1 pixel high copy
  const row = await exec(ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", photo, "-vf", "scale=iw:1", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"]);
  const width = row.length;
  const height = Math.round(r.length / width);
  if (!width || !height) throw new Error("The photo could not be read.");
  return { width, height };
}

async function infer(rgb, size, env) {
  await ensureMatte({ env });
  const ort = await import("onnxruntime-node");
  const session = await ort.InferenceSession.create(matteFile(env), { executionProviders: ["cpu"] });
  try {
    const input = new ort.Tensor("float32", toInput(rgb, size.width, size.height), [1, 3, size.height, size.width]);
    const result = await session.run({ [session.inputNames[0]]: input });
    return toMask(result[session.outputNames[0]].data, null, { low: 0.08, high: 0.92 });
  } finally {
    await session.release();
  }
}
