import { readFile, writeFile } from "node:fs/promises";
import * as pe from "pe-library";
import * as ResEdit from "resedit";

const target = "public/emerald-joiner.exe";
const exe = pe.NtExecutable.from(await readFile(target));
const res = pe.NtExecutableResource.from(exe);

const icon = ResEdit.Data.IconFile.from(await readFile("assets/icon.ico"));
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  icon.icons.map((i) => i.data),
);

const strings = {
  FileDescription: "Emerald Discord Mass Joiner",
  CompanyName: "Emerald Labs",
  ProductName: "Emerald Joiner",
  LegalCopyright: "© 2026 Emerald Labs",
  OriginalFilename: "EmeraldJoiner.exe",
  InternalName: "EmeraldJoiner",
  FileVersion: "1.0.0.0",
  ProductVersion: "1.0.0.0",
};

const list = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
const vi =
  list[0] ??
  ResEdit.Resource.VersionInfo.create({
    lang: 1033,
    fixedInfo: { fileOS: 0x40004, fileType: 1, fileSubtype: 0 },
    strings: [{ lang: 1033, codepage: 1200, values: strings }],
  });
vi.setFileVersion(1, 0, 0, 0, 1033);
vi.setProductVersion(1, 0, 0, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, strings, true);
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);

await writeFile(target, Buffer.from(exe.generate()));
console.log("resources applied");
