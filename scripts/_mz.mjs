import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const candidates = [".tools/final.exe", "Standardprojekt/.tools/final.exe", "C:/Users/ihasd/Documents/Standardprojekt/.tools/final.exe"];
for (const c of candidates) {
  try {
    const info = await stat(c);
    const buf = await readFile(c);
    console.log(c, info.size, buf.subarray(0, 2).toString());
    break;
  } catch {
    // next
  }
}
void path;
