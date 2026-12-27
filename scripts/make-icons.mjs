import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import pngToIco from "png-to-ico";

const outDir = path.resolve("assets");
await mkdir(outDir, { recursive: true });

// 256x256 PNG: emerald rounded square with a white diamond.
const size = 256;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" rx="58" fill="#07120D"/>
  <rect x="8" y="8" width="${size - 16}" height="${size - 16}" rx="52" fill="#34D399"/>
  <path d="M128 58 L198 128 L128 198 L58 128 Z" fill="#062117"/>
  <path d="M128 86 L170 128 L128 170 L86 128 Z" fill="#A7F3D0"/>
</svg>`;

const png = await renderPng(svg, size);
const ico = await pngToIco(png);
await writeFile(path.join(outDir, "icon.ico"), ico);
await writeFile(path.join(outDir, "icon.png"), png);
console.log("icons written");

async function renderPng(markup, size) {
  // Use a minimal rasterizer through resvg if present, else fall back to a raw PNG.
  try {
    const { Resvg } = await import("@resvg/resvg-js");
    return new Resvg(markup, { fitTo: { mode: "width", value: size } }).render().asPng();
  } catch {
    return minimalPng(size);
  }
}

function minimalPng(size) {
  // Valid solid emerald PNG so the build never depends on native rasterizers.
  // Generated at 64x64; png-to-ico resizes accepted inputs automatically.
  const rgba = Buffer.alloc(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    rgba[i * 4] = 0x34;
    rgba[i * 4 + 1] = 0xd3;
    rgba[i * 4 + 2] = 0x99;
    rgba[i * 4 + 3] = 255;
  }
  return Buffer.from(encodePng(64, 64, rgba));
}

function encodePng(w, h, rgba) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const t = Buffer.from(type);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
