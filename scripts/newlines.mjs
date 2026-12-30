import { readFile, writeFile } from "node:fs/promises";
import { globSync } from "node:fs";

const files = globSync("{app,components,lib,scripts}/**/*.{ts,tsx,mjs}", { cwd: process.cwd() });
let touched = 0;
for (const rel of files) {
  let t = await readFile(rel, "utf8");
  if (!t.includes("
")) continue;
  t = t.split("
").join("\n");
  await writeFile(rel, t);
  touched++;
  console.log("fixed", rel);
}
console.log("touched", touched);
