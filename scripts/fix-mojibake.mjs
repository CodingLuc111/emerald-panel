import { readFile, writeFile } from "node:fs/promises";
import { globSync } from "node:fs";

// Targeted double-encoding repair (UTF-8 read as Windows-1252). Escapes keep this table stable
// even after it has been run over the repo once.
const PAIRS = [
  ["\u00c3\u00a4", "\u00e4"], ["\u00c3\u00b6", "\u00f6"], ["\u00c3\u00bc", "\u00fc"],
  ["\u00c3\u0178", "\u00df"], ["\u00c3\u201e", "\u00c4"], ["\u00c3\u2013", "\u00d6"],
  ["\u00c3\u0153", "\u00dc"], ["\u00c3\u00a9", "\u00e9"], ["\u00c3\u00a8", "\u00e8"],
  ["\u00c3\u00a1", "\u00e1"], ["\u00c3 ", "\u00e0"],
  ["\u00e2\u20ac\u017e", "\u201e"], ["\u00e2\u20ac\u0153", "\u201c"], ["\u00e2\u20ac\u009d", "\u201d"],
  ["\u00e2\u20ac\u201c", "\u2013"], ["\u00e2\u20ac\u201d", "\u2014"], ["\u00e2\u20ac\u00a6", "\u2026"],
  ["\u00e2\u20ac\u2122", "\u2019"], ["\u00e2\u20ac\u0161", "\u201a"], ["\u00e2\u20ac\u2039", "\u2039"],
  ["\u00e2\u20ac\u00ba", "\u203a"], ["\u00e2\u201a\u00ac", "\u20ac"],
  ["\u00c2\u00b7", "\u00b7"], ["\u00c2\u00bb", "\u00bb"], ["\u00c2\u00ab", "\u00ab"],
  ["\u00c2\u00a7", "\u00a7"], ["\u00c2\u00b0", "\u00b0"], ["\u00c2\u00a3", "\u00a3"],
  ["\u00c2\u00a2", "\u00a2"], ["\u00c2\u00ac", "\u00ac"], ["\u00c2\u00a6", "\u00a6"],
  ["\u00c2\u00b4", "\u00b4"], ["\u00c2\u00b1", "\u00b1"],
  ["\u00c3\u0192", "\u00c3"], ["\u00c3\u00a2", "\u00e2"],
  ["\u00c6\u2019", "\u0192"], ["\u00c5\u00a1", "\u0161"], ["\u00c5\u00be", "\u017e"],
  ["\u00c5\u0153", "\u0153"], ["\u00c5\u00b8", "\u0178"],
  ["\u00c2 ", " "], ["\u00c2", ""],
];

const files = globSync("{app,components,lib,scripts,stub,prisma,public}/**/*.{ts,tsx,mjs,css,md,go,prisma,json,html}", {
  cwd: process.cwd(),
}).filter((f) => !f.includes("node_modules"));

const count = (s) => (s.match(/\u00c3.|\u00e2\u20ac.|\u00c2./g) ?? []).length;

let fixed = 0;
for (const file of files) {
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch {
    continue;
  }
  const before = count(text);
  if (before === 0) continue;

  let next = text;
  for (let pass = 0; pass < 8; pass++) {
    const prev = next;
    for (const [bad, good] of PAIRS) next = next.split(bad).join(good);
    if (next === prev) break;
  }
  if (next !== text && count(next) < before) {
    await writeFile(file, next);
    fixed++;
  }
}
console.log("fixed", fixed);
