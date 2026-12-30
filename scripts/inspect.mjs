import { readFile } from "node:fs/promises";

const file = process.argv[2];
const needle = process.argv[3];
const text = await readFile(file, "utf8");
const i = text.indexOf(needle);
const seg = text.slice(i, i + 70);
console.log(JSON.stringify(seg));
console.log([...seg].map((c) => c.codePointAt(0).toString(16)).join(" "));
