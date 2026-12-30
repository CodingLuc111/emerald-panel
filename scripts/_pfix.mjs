import { readFile, writeFile } from "node:fs/promises";

const file = "stub/windows/persist.go";
let t = await readFile(file, "utf8");
t = t.split("
").join("\n");
// the two runCmd arguments lost their trailing quote through earlier edits
t = t.replace('"/v", value, "/t", "REG_SZ", "/d", `"`+target+`"`, "/f")', '"/v", value, "/t", "REG_SZ", "/d", `"`+target+`"`, "/f")');
await writeFile(file, t);
console.log("ok");
