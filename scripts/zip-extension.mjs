import JSZip from "jszip";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Packages public/extension into a downloadable zip for the admin. */
const dir = path.resolve("public", "extension");
const zip = new JSZip();
for (const name of await readdir(dir)) {
  if (name.endsWith(".zip")) continue;
  zip.file(name, await readFile(path.join(dir, name)));
}
const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
await writeFile(path.resolve("public", "emerald-token-login.zip"), buffer);
console.log("zip", buffer.length, "bytes");
