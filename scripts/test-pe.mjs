import { readFile, writeFile } from "node:fs/promises";

const file = process.argv[2];
console.log("reading", file);
const buf = await readFile(file);
console.log("read", buf.length);
const pe = await import("pe-library");
const ResEdit = await import("resedit");
const exe = pe.NtExecutable.from(buf);
const res = pe.NtExecutableResource.from(exe);
const iconFile = ResEdit.Data.IconFile.from(await readFile("assets/icon.ico"));
console.log("icons", iconFile.icons.length);
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  iconFile.icons.map((i) => i.data),
);
let vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
console.log("vi", Boolean(vi));
if (vi) {
  vi.setFileVersion(1, 2, 3, 4, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, { FileDescription: "Test", ProductName: "Test" }, true);
  vi.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
const out = Buffer.from(exe.generate());
console.log("generated", out.length);
await writeFile("assets/pe-test.exe", out);
console.log("written");
