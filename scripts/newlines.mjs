import { readFile, writeFile } from "node:fs/promises";
import { globSync } from "node:fs";

const files = globSync("{app,components,lib,scripts}/**/*.{ts,tsx,mjs}", { cwd: process.cwd() });
const BAD = "`" + "n";
let touched = 0;
for (const rel of files) {
  let t = await readFile(rel, "utf8");
  if (!t.includes(BAD)) continue;
  t = t.split(BAD).join("\n");
  await writeFile(rel, t);
  touched++;
  console.log("fixed", rel);
}
console.log("touched", touched);
