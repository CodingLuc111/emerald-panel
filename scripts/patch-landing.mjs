import { readFile, writeFile } from "node:fs/promises";

const file = "app/(public)/page.tsx";
let text = await readFile(file, "utf8");
const before = '${buildTotal} live build${buildTotal === 1 ? "" : "s"}';
const after = '${sessionTotal.toLocaleString("en-US")} session${sessionTotal === 1 ? "" : "s"} captured';
if (!text.includes(before)) {
  console.log("pattern missing");
  process.exit(1);
}
text = text.split(before).join(after);
await writeFile(file, text);
console.log("patched");
