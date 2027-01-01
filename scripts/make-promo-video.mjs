import { spawnSync } from "node:child_process";
import { readFile, writeFile, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";

/**
 * Builds the TikTok promo: 1080x1920 (9:16), 12 s, H.264 + AAC, faststart.
 * Scenes: title 0.9 s → hook 3.4 s → features 4.2 s → CTA 3.5 s.
 *   node scripts/make-promo-svgs.mjs && node scripts/make-promo-video.mjs
 */
const ffmpeg = path.resolve(".storage/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe");
const outDir = path.resolve(".storage/promo");
const frames = path.join(outDir, "frames");
await mkdir(frames, { recursive: true });

// 1) inline the avatar into the SVGs (base64 data URI), then rasterise with sharp.
const dataUri = `data:image/png;base64,${(await readFile("public/emerald-avatar.png")).toString("base64")}`;
const sharp = (await import("sharp")).default;
const scenes = [
  { svg: "s0.svg", png: "scene0.png", dur: 0.9, zoom: 0.0003 },
  { svg: "s1.svg", png: "scene1.png", dur: 3.4, zoom: 0.00045 },
  { svg: "s2.svg", png: "scene2.png", dur: 4.2, zoom: 0.0004 },
  { svg: "s3.svg", png: "scene3.png", dur: 3.5, zoom: 0.0004 },
];
for (const s of scenes) {
  const svgPath = path.join(outDir, s.svg);
  const svg = (await readFile(svgPath, "utf8")).replaceAll("AVATAR", dataUri);
  await writeFile(svgPath, svg);
  await sharp(Buffer.from(svg), { density: 96 }).resize(1080, 1920, { fit: "fill" }).png().toFile(path.join(frames, s.png));
}

// 2) ffmpeg: one input per scene (looped still), gentle zoom, fade in/out, then concat.
const fps = 30;
const args = ["-y"];
for (const s of scenes) {
  args.push("-loop", "1", "-framerate", String(fps), "-t", String(s.dur), "-i", path.join(frames, s.png));
}
const parts = [];
const labels = [];
scenes.forEach((s, i) => {
  const framesN = Math.round(s.dur * fps);
  parts.push(
    `[${i}:v]scale=1242:2208,zoompan=z='min(zoom+${s.zoom},1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=${fps},` +
      `fade=t=in:st=0:d=0.22,fade=t=out:st=${(s.dur - 0.22).toFixed(2)}:d=0.22,format=yuv420p[v${i}]`,
  );
  labels.push(`[v${i}]`);
});
parts.push(`${labels.join("")}concat=n=${scenes.length}:v=1:a=0[v]`);
const total = scenes.reduce((n, s) => n + s.dur, 0);

const silent = path.join(outDir, "silent.mp4");
args.push(
  "-filter_complex", parts.join(";"),
  "-map", "[v]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
  "-r", String(fps), "-t", String(total), silent,
);
const r1 = spawnSync(ffmpeg, args, { encoding: "utf8" });
if (r1.status !== 0) throw new Error(r1.stderr.slice(-1200));

// 3) soundtrack: 55 Hz bass pulse (one "note" per second) low in the mix — no external audio needed.
const audio = "aevalsrc='0.14*sin(2*PI*55*t)*(0.55+0.45*sin(2*PI*2*t))+0.04*sin(2*PI*110*t)':s=44100:d=12[a]";
const final = path.resolve("public/emerald-tiktok.mp4");
const r2 = spawnSync(ffmpeg, [
  "-y", "-i", silent,
  "-filter_complex", audio,
  "-map", "0:v", "-map", "[a]",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
  "-shortest", "-movflags", "+faststart", final,
], { encoding: "utf8" });
if (r2.status !== 0) {
  await rename(silent, final);
  console.log("no audio track:", r2.stderr.slice(-200));
} else {
  await rm(silent).catch(() => {});
}
console.log("done", final);
