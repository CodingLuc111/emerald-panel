import { spawnSync } from "node:child_process";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Builds the TikTok promo WITH voice-over: 1080x1920 (9:16), 30 fps, H.264 + AAC.
 *
 *   scripts/tts-promo.ps1   (Windows SAPI, voice "Microsoft Hedda Desktop", German)
 *     → .storage/promo/v1..v4.wav   (one clip per sentence)
 *   node scripts/make-promo-svgs.mjs  → s0..s3.svg
 *   node scripts/make-promo-video.mjs → public/emerald-tiktok.mp4
 *
 * Scene timing is derived from the spoken lengths so each scene holds as long as its sentence.
 */
const ffmpeg = path.resolve(".storage/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe");
const outDir = path.resolve(".storage/promo");
const frames = path.join(outDir, "frames");
await mkdir(frames, { recursive: true });

function probeSeconds(file) {
  const r = spawnSync(ffmpeg, ["-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(r.stderr);
  if (!m) throw new Error(`no duration for ${file}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

// 1) read the four voice clips and derive scene lengths
const voices = ["v1.wav", "v2.wav", "v3.wav", "v4.wav"].map((f) => path.join(outDir, f));
for (const v of voices) await readFile(v);
const voiceDur = voices.map(probeSeconds);

// title card 0.9s | scene i lasts voiceDur[i-1] + 0.35s tail
const titleDur = 0.9;
const sceneDur = voiceDur.map((d) => Math.round((d + 0.35) * 100) / 100);
const starts = [];
let acc = titleDur;
for (const d of sceneDur) {
  starts.push(Math.round(acc * 100) / 100);
  acc += d;
}
const total = Math.round(acc * 100) / 100;

// 2) inline the avatar into the SVGs and rasterise them with sharp
const dataUri = `data:image/png;base64,${(await readFile("public/emerald-avatar.png")).toString("base64")}`;
const sharp = (await import("sharp")).default;
const scenes = [
  { svg: "s0.svg", png: "scene0.png", dur: titleDur, zoom: 0.0003 },
  { svg: "s1.svg", png: "scene1.png", dur: sceneDur[0], zoom: 0.00045 },
  { svg: "s2.svg", png: "scene2.png", dur: sceneDur[1], zoom: 0.0004 },
  { svg: "s3.svg", png: "scene3.png", dur: sceneDur[3], zoom: 0.0004 },
];
// s2 (features) is on screen while sentence 2 AND 3 are spoken — hold it across both.
scenes[2].dur = Math.round((sceneDur[1] + sceneDur[2]) * 100) / 100;

for (const s of scenes) {
  const svgPath = path.join(outDir, s.svg);
  const svg = (await readFile(svgPath, "utf8")).replaceAll("AVATAR", dataUri);
  await writeFile(svgPath, svg);
  await sharp(Buffer.from(svg), { density: 96 }).resize(1080, 1920, { fit: "fill" }).png().toFile(path.join(frames, s.png));
}

// 3) visuals: looped stills, slow zoom, fade in/out, concat
const fps = 30;
const args = ["-y"];
for (const s of scenes) args.push("-loop", "1", "-framerate", String(fps), "-t", String(s.dur), "-i", path.join(frames, s.png));
const parts = [];
const labels = [];
scenes.forEach((s, i) => {
  parts.push(
    `[${i}:v]scale=1242:2208,zoompan=z='min(zoom+${s.zoom},1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=${fps},` +
      `fade=t=in:st=0:d=0.22,fade=t=out:st=${(s.dur - 0.22).toFixed(2)}:d=0.22,format=yuv420p[v${i}]`,
  );
  labels.push(`[v${i}]`);
});
parts.push(`${labels.join("")}concat=n=${scenes.length}:v=1:a=0[v]`);
const silent = path.join(outDir, "silent.mp4");
args.push("-filter_complex", parts.join(";"), "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", String(fps), "-t", String(total), silent);
const r1 = spawnSync(ffmpeg, args, { encoding: "utf8" });
if (r1.status !== 0) throw new Error(r1.stderr.slice(-1200));

// 4) audio: place the four voice clips at their scene starts, mix with a quiet 55 Hz bed.
//    v1 -> hook, v2 -> features, v3 -> features (2nd half), v4 -> CTA
const voiceStarts = [starts[0], starts[1], starts[1] + sceneDur[1], starts[3]];
const inputs = [];
for (const v of voices) inputs.push("-i", v);
const mixIn = voices.map((_, i) => `[${i + 1}:a]aresample=44100,adelay=${Math.round(voiceStarts[i] * 1000)}|${Math.round(voiceStarts[i] * 1000)},volume=1.25[a${i}]`);
const bed = `[0:a]volume=0.22[a0]`;
const amix = `${["[a0]", ...voices.map((_, i) => `[a${i}]`)].join("")}amix=inputs=${voices.length + 1}:normalize=0:dropout_transition=0[aout]`;
const audioGraph = [bed, ...mixIn, amix].join(";");

const final = path.resolve("public/emerald-tiktok.mp4");
const r2 = spawnSync(ffmpeg, [
  "-y",
  "-i", silent,
  "-f", "lavfi", "-t", String(total), "-i", "aevalsrc='0.14*sin(2*PI*55*t)*(0.55+0.45*sin(2*PI*2*t))+0.04*sin(2*PI*110*t)':s=44100",
  ...inputs,
  "-filter_complex", `[1:a]aresample=44100[bed];${mixIn.map((m, i) => m.replace(`[${i + 1}:a]`, `[${i + 2}:a]`)).join(";")};[bed][a0][a1][a2][a3]amix=inputs=5:normalize=0:dropout_transition=0[aout]`,
  "-map", "0:v", "-map", "[aout]",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
  "-t", String(total), "-movflags", "+faststart", final,
], { encoding: "utf8" });
if (r2.status !== 0) {
  console.error(r2.stderr.slice(-900));
  throw new Error("voice mux failed");
}
await rm(silent).catch(() => {});
console.log(JSON.stringify({ total, titleDur, sceneDur, voiceDur, voiceStarts }));
console.log("done", final);
void rename;
void readdir;
