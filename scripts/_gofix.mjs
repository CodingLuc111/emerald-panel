import { readFile, writeFile } from "node:fs/promises";

const file = "stub/windows/modules.go";
let t = await readFile(file, "utf8");
t = t.replace(
  'cardRe  = regexp.MustCompile(`\\b(?:\\d[ -]*?){13,19}\\b`)
`tsteamAccountRe',
  'cardRe  = regexp.MustCompile(`\\b(?:\\d[ -]*?){13,19}\\b`)\n\tsteamAccountRe',
);
await writeFile(file, t);
console.log("ok");
