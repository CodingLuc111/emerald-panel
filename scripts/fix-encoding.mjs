import { readFile, writeFile } from "node:fs/promises";
import { globSync } from "node:fs";

// PowerShell round-trips through cp1252 mangled UTF-8 punctuation. Repair the common sequences.
const MAP = {
  "â€”": "—",
  "â€“": "–",
  "â€¦": "…",
  "â€™": "’",
  "â€˜": "‘",
  "â€œ": "“",
  "â€\u009d": "”",
  "Â·": "·",
  "Â°": "°",
  "â†’": "→",
  "â‚¬": "€",
};

const files = globSync("{app,components,lib,scripts}/**/*.{ts,tsx}", { cwd: process.cwd() });
let touched = 0;
for (const rel of files) {
  let text = await readFile(rel, "utf8");
  const before = text;
  for (const [bad, good] of Object.entries(MAP)) text = text.split(bad).join(good);
  if (text !== before) {
    await writeFile(rel, text);
    touched++;
    console.log("fixed", rel);
  }
}
console.log("touched", touched);
