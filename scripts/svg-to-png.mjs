import { spawnSync } from "node:child_process";
import path from "node:path";
import { readFileSync, writeFileSync } from "node:fs";

/**
 * Rasterises an SVG to PNG with Windows' built-in Edge (headless, 1080x1920).
 *   node scripts/svg-to-png.mjs in.svg out.png [width height]
 */
const [svg, png, w = "1080", h = "1920"] = process.argv.slice(2);
const edgeCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const edge = edgeCandidates.find((p) => {
  try {
    readFileSync(p);
    return true;
  } catch {
    return false;
  }
});
if (!edge) throw new Error("No Edge/Chrome found");

const svgUrl = "file:///" + path.resolve(svg).replace(/\\/g, "/");
const out = path.resolve(png);
const r = spawnSync(
  edge,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    `--window-size=${w},${h}`,
    "--default-background-color=000000ff",
    `--screenshot=${out}`,
    svgUrl,
  ],
  { encoding: "utf8" },
);
if (!(await import("node:fs")).existsSync(out)) throw new Error(`edge screenshot failed: ${r.stderr.slice(-400)}`);
console.log("rendered", png);
