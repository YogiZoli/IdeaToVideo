// thumbnail/compose.mjs: the finished thumbnail (DECISIONS 131). The AI
// picture fills the frame; the words sit on a panel in the Identity's
// background colour, in its display font, the accent word in its first
// colour. The colours are pushed to a safe contrast against the panel (the
// Brand wizard's rule, brand/card.mjs fixContrast), so the words read at
// phone size whatever the picture shows. The frame is a one-frame HyperFrames
// composition, photographed by the engine's own snapshot, like the contact
// sheet: no renderer of our own. ffmpeg makes it a 1280x720 JPEG under 1 MB,
// so the Video Publishing Card stays under the publishing app's 2 MB.

import fs from "node:fs";
import path from "node:path";
import { runHyperframes, resolveBrowser, engineDir } from "../tools.mjs";
import { ffmpeg } from "../gates/review/index.mjs";
import { libraryDir } from "../gates/build/assemble.mjs";
import { fontFaces, categories } from "../brand/fonts.mjs";
import { loadCard, contrast, fixContrast } from "../brand/card.mjs";
import { cleanWords } from "./ideas.mjs";

export const WIDTH = 1280;
export const HEIGHT = 720;
export const MAX_JPEG_BYTES = 1024 * 1024;
export const TEXT_MIN = 7; // the words against the panel
export const ACCENT_MIN = 4.5; // the accent word against the panel

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fontStack = (family, cat) => `'${family}', ${cat === "serif" ? "Georgia, serif" : "Inter, Arial, sans-serif"}`;

// The colours of the words: the card's own, pushed to the minimum contrast.
export function wordColors(card) {
  const panel = card.colors.background;
  const text = fixContrast(card.colors.text, panel, TEXT_MIN);
  const accent = fixContrast(card.colors.primary, panel, ACCENT_MIN);
  return { panel, text, accent, bar: card.colors.primary, textRatio: contrast(text, panel), accentRatio: contrast(accent, panel) };
}

// The page: picture, panel, words (one word per line, the size fitted to
// the panel once the fonts are in).
export function thumbnailHtml({ words, accent = -1, colors, family, category, fontCss = "", picture = "picture.jpg", language = "en" }) {
  const list = cleanWords(words).split(" ").filter(Boolean);
  const lines = list.map((w, i) => `<span class="w${i === accent ? " a" : ""}">${esc(w)}</span>`).join("\n          ");
  return `<!doctype html>
<html lang="${esc(language)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${WIDTH}, height=${HEIGHT}" />
    <title>Thumbnail</title>
    <style>
${fontCss}
      html, body { margin: 0; background: ${colors.panel}; }
      #main { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
      #pic { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      #panel { position: absolute; left: 0; top: 0; bottom: 0; width: 590px; background: linear-gradient(90deg, ${colors.panel} 0, ${colors.panel} 520px, ${colors.panel}00 590px); }
      #bar { position: absolute; left: 0; top: 0; bottom: 0; width: 16px; background: ${colors.bar}; }
      #words { position: absolute; left: 56px; top: 50%; transform: translateY(-50%); width: 460px; max-height: 620px; display: flex; flex-direction: column; font-family: ${fontStack(family, category)}; font-weight: 900; line-height: 0.98; text-transform: uppercase; letter-spacing: -0.01em; color: ${colors.text}; }
      #words .a { color: ${colors.accent}; }
    </style>
    <script src="gsap.min.js"></script>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="1" data-width="${WIDTH}" data-height="${HEIGHT}" data-fps="30">
      <img id="pic" src="${esc(picture)}" alt="" />
      <div id="panel"></div>
      <div id="bar"></div>
      <div id="words">
          ${lines}
      </div>
    </div>
    <script>
      function fit() {
        var box = document.getElementById("words");
        var size = 190;
        box.style.fontSize = size + "px";
        while (size > 40 && (box.scrollWidth > 460 || box.scrollHeight > 620)) {
          size -= 4;
          box.style.fontSize = size + "px";
        }
      }
      fit();
      if (document.fonts) document.fonts.ready.then(fit);
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
}

// ---- the thumbnail made by code (DECISIONS 214) ------------------------------------------
//
// No AI picture: a deep field in the Brand's own colour, the words huge and in capitals, the key
// word on a bright block, and on the other side the user's cut-out photo with a white outline
// (a sticker, the look that reads at phone size) or, with no photo, a big icon that fits the
// topic, in a ring. Three arrangements, one per variant, so the three never look alike.

/** The colours of the free thumbnail, from the card, every pair at a safe contrast. Pure. */
export function freeColors(card) {
  const c = card.colors;
  const bg = fixContrast(c.primary, "#ffffff", 9);
  const bg2 = fixContrast(c.primary, "#ffffff", 4.6);
  // the brightest Brand colour that stands out on the field: the block behind the key word
  const pool = [c.secondary, c.tertiary, c.primary].filter(Boolean);
  const accent = pool.map((x) => fixContrast(x, bg, 4.5)).sort((x, y) => contrast(y, bg) - contrast(x, bg))[0];
  const accentText = contrast("#ffffff", accent) >= contrast(bg, accent) ? "#ffffff" : bg;
  return { bg, bg2, text: "#ffffff", accent, accentText, ring: fixContrast(c.primary, bg, 3), textRatio: contrast("#ffffff", bg), accentRatio: contrast(accentText, accent) };
}

// About how wide an upper case letter of a heavy font is, in em: a little wide, so the guess errs small.
const EM = 0.7;
export const FREE_BOX = { width: 640, height: 560 };
/** The smallest the words may be: 108 px is about 14 px on YouTube's 168 px wide phone list. */
export const FREE_MIN_PX = 108;
/** The largest the words may be. */
export const FREE_MAX_PX = 190;

/**
 * The words in lines and a size that fills the box (the page fits them once more with the real
 * font). One or two words a line, at most three lines. Pure.
 */
export function freeLayout(words, box = FREE_BOX) {
  const list = cleanWords(words).toUpperCase().split(" ").filter(Boolean);
  const best = { lines: [list.join(" ")], px: 0 };
  // every way to cut the words into at most 3 lines, in order; the biggest size wins
  const cuts = (xs) => {
    if (xs.length <= 1) return [[xs]];
    const out = [[xs]];
    for (let i = 1; i < xs.length; i++) for (const rest of cuts(xs.slice(i))) if (rest.length < 3) out.push([xs.slice(0, i), ...rest]);
    return out;
  };
  for (const cut of cuts(list)) {
    const lines = cut.map((l) => l.join(" "));
    const longest = Math.max(...lines.map((l) => l.length));
    const px = Math.floor(Math.min(FREE_MAX_PX, box.width / (longest * EM), box.height / (lines.length * 1.02)));
    if (px > best.px || (px === best.px && lines.length < best.lines.length)) Object.assign(best, { lines, px });
  }
  return best;
}

/** A 24 px grid stroke icon (the icon library) as an SVG. Pure. */
export function iconSvg(icon, color) {
  if (!icon?.d?.length) return "";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icon.d.map((d) => `<path d="${esc(d)}"/>`).join("")}</svg>`;
}

export function freeHtml({ words, accent = -1, colors, family, category, fontCss = "", cutout = null, icon = null, slot = 1, language = "en" }) {
  const { lines, px } = freeLayout(words);
  let k = 0;
  const lineHtml = lines
    .map((l) => `<div class="line">${l.split(" ").map((w) => `<span class="w${k++ === accent ? " a" : ""}">${esc(w)}</span>`).join(" ")}</div>`)
    .join("\n          ");
  // 1: words left, person right; 2: person left, words right; 3: words left, a slanted split field
  const v = ((slot - 1) % 3) + 1;
  const flip = v === 2;
  const art = cutout
    ? `<div id="ring"></div><img id="person" src="${esc(cutout)}" alt="" />`
    : icon
      ? `<div id="ring"></div><div id="icon">${iconSvg(icon, colors.bg)}</div>`
      : `<div id="ring"></div>`;
  return `<!doctype html>
<html lang="${esc(language)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${WIDTH}, height=${HEIGHT}" />
    <title>Thumbnail</title>
    <style>
${fontCss}
      html, body { margin: 0; background: ${colors.bg}; }
      #main { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: ${colors.bg}; }
      #glow { position: absolute; inset: 0; background: radial-gradient(circle at ${flip ? "26%" : "74%"} 52%, ${colors.bg2} 0, ${colors.bg2}00 62%); }
      #band { position: absolute; top: -20%; bottom: -20%; width: ${v === 3 ? 900 : 120}px; ${flip ? "left" : "right"}: ${v === 3 ? -260 : 470}px; background: ${v === 3 ? colors.bg2 : colors.accent}; opacity: ${v === 3 ? 1 : 0.9}; transform: skewX(${flip ? 12 : -12}deg); }
      #ring { position: absolute; width: 560px; height: 560px; border-radius: 50%; top: 110px; ${flip ? "left" : "right"}: 10px; background: ${colors.accent}; box-shadow: 0 0 0 18px ${colors.ring}55; }
      #person { position: absolute; bottom: 0; ${flip ? "left" : "right"}: -10px; height: 700px; max-width: 640px; object-fit: contain; object-position: bottom; filter: drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff) drop-shadow(0 18px 30px rgba(0,0,0,0.45)); }
      #icon { position: absolute; width: 330px; height: 330px; top: 225px; ${flip ? "left" : "right"}: 125px; }
      #icon svg { width: 100%; height: 100%; }
      #words { position: absolute; ${flip ? "right" : "left"}: 52px; top: 50%; transform: translateY(-50%); width: ${FREE_BOX.width}px; display: flex; flex-direction: column; align-items: ${flip ? "flex-end" : "flex-start"}; gap: 0.06em; font-family: ${fontStack(family, category)}; font-weight: 900; font-size: ${px}px; line-height: 0.96; letter-spacing: -0.02em; color: ${colors.text}; text-shadow: 0 6px 0 rgba(0,0,0,0.35); z-index: 2; }
      #words .line { white-space: nowrap; }
      #words .a { display: inline-block; background: ${colors.accent}; color: ${colors.accentText}; padding: 0 0.12em; border-radius: 0.08em; transform: rotate(-2deg); text-shadow: none; box-shadow: 0 8px 0 rgba(0,0,0,0.3); }
    </style>
    <script src="gsap.min.js"></script>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="1" data-width="${WIDTH}" data-height="${HEIGHT}" data-fps="30">
      <div id="glow"></div>
      <div id="band"></div>
      ${art}
      <div id="words">
          ${lineHtml}
      </div>
    </div>
    <script>
      // fit the words to the box with the real font: the widest line and the whole height, measured
      // without the accent block's tilt (offsetWidth ignores transforms); grows as well as shrinks
      function fit() {
        var box = document.getElementById("words");
        var size = ${px};
        for (var i = 0; i < 4; i++) {
          box.style.fontSize = size + "px";
          var wide = 1;
          var lines = box.querySelectorAll(".line");
          for (var j = 0; j < lines.length; j++) wide = Math.max(wide, lines[j].offsetWidth);
          var k = Math.min(${FREE_BOX.width} / wide, ${FREE_BOX.height} / Math.max(1, box.offsetHeight));
          var next = Math.max(40, Math.min(${FREE_MAX_PX}, Math.floor(size * k)));
          if (Math.abs(next - size) < 2) { size = Math.min(size, next); break; }
          size = next;
        }
        box.style.fontSize = size + "px";
      }
      fit();
      if (document.fonts) document.fonts.ready.then(fit);
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
}

// Picture + words -> out (JPEG), or with `layout: "free"` the thumbnail made by code (no picture;
// `cutout` the user's cut-out photo or null, `icon` an icon of the library or null).
// Returns { file, bytes, textRatio, accentRatio }.
export async function compose({ identityDir, picture = null, words, accent, out, language = "en", env = process.env, work, layout = "picture", cutout = null, icon = null, slot = 1 }) {
  const { card } = loadCard(identityDir);
  const free = layout === "free";
  const colors = free ? freeColors(card) : wordColors(card);
  const family = card.fonts.display.family;
  const dir = work ?? path.join(path.dirname(out), ".compose");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const fonts = fontFaces([family], { dir: libraryDir(env) });
  for (const f of fonts.files) {
    fs.mkdirSync(path.dirname(path.join(dir, f.to)), { recursive: true });
    fs.copyFileSync(f.from, path.join(dir, f.to));
  }
  const gsap = path.join(engineDir(env), "node_modules", "gsap", "dist", "gsap.min.js");
  if (fs.existsSync(gsap)) fs.copyFileSync(gsap, path.join(dir, "gsap.min.js"));
  let html;
  if (free) {
    if (cutout) fs.copyFileSync(cutout, path.join(dir, "person.png"));
    html = freeHtml({ words, accent, colors, family, category: categories()[family], fontCss: fonts.css, cutout: cutout ? "person.png" : null, icon, slot, language });
  } else {
    fs.copyFileSync(picture, path.join(dir, "picture.jpg"));
    html = thumbnailHtml({ words, accent, colors, family, category: categories()[family], fontCss: fonts.css, language });
  }
  fs.writeFileSync(path.join(dir, "index.html"), html);
  const browser = resolveBrowser(env);
  if (!browser) throw new Error("The render browser is not downloaded yet. Use Download now on the Projects page.");
  const shots = path.join(dir, "shots");
  const r = await runHyperframes(["snapshot", "-o", shots, "--at", "0.5", "--no-end", "--describe", "false"], { env, cwd: dir, browser: browser.path });
  if (r.code !== 0) throw new Error(`The thumbnail picture could not be made: ${r.tail.split("\n").slice(-4).join(" ")}`);
  const png = fs.existsSync(shots) ? fs.readdirSync(shots).find((f) => f.endsWith(".png")) : null;
  if (!png) throw new Error("The thumbnail snapshot made no picture.");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // JPEG quality 2 (best) to 8, the first one under 1 MB; written as .part, then renamed
  const part = `${out}.part.jpg`;
  for (let q = 2; q <= 8; q++) {
    await ffmpeg(["-i", path.join(shots, png), "-vf", `scale=${WIDTH}:${HEIGHT}`, "-q:v", String(q), "-frames:v", "1", part], env);
    if (fs.statSync(part).size <= MAX_JPEG_BYTES) break;
  }
  const bytes = fs.statSync(part).size;
  fs.rmSync(dir, { recursive: true, force: true });
  if (bytes > MAX_JPEG_BYTES) {
    fs.rmSync(part, { force: true });
    throw new Error("The thumbnail stayed larger than 1 MB. Try another variant.");
  }
  fs.renameSync(part, out);
  return { file: out, bytes, textRatio: colors.textRatio, accentRatio: colors.accentRatio };
}
