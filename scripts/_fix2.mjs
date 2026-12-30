import { readFile, writeFile } from "node:fs/promises";

const file = "app/(panel)/logs/page.tsx";
let t = await readFile(file, "utf8");
t = t.replace('<span className="text-faint">{masked ? \newest 5 of ', '<span className="text-faint">{masked ? `newest 5 of ');
await writeFile(file, t);
console.log(t.includes("`newest") ? "ok" : "still broken");
