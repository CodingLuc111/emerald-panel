import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else if (/\.(tsx?|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = await walk(process.cwd());
const BAD = [
  ["â€”", "em dash"],
  ["â€“", "en dash"],
  ["â€¦", "ellipsis"],
  ["â€™", "apostrophe"],
  ["Â·", "middot"],
  ["â†’", "arrow"],
];

let hits = 0;
for (const file of files) {
  if (file.includes("node_modules") || file.includes(".next")) continue;
  const text = await readFile(file, "utf8");
  for (const [bad, label] of BAD) {
    if (text.includes(bad)) {
      hits++;
      console.log(`${path.relative(process.cwd(), file)} -> ${label} (${text.split(bad).length - 1}x)`);
      break;
    }
  }
}
console.log("files with mojibake:", hits);
