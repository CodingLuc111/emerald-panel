import { readFile, writeFile } from "node:fs/promises";

const file = "app/(public)/page.tsx";
let text = await readFile(file, "utf8");

const pairs = [
  ["`${reach.toLocaleString(\"en-US\")} campaign hits`", "`${reach.toLocaleString(\"en-US\")} campaign visit${reach === 1 ? \"\" : \"s\"}`"],
  ["`${installs > 0 ? `${installs.toLocaleString(\"en-US\")} installs` : `${sessionTotal.toLocaleString(\"en-US\")} sessions`}`", ""],
];

text = text.split(pairs[0][0]).join(pairs[0][1]);

// Pluralise the trust row + stats block.
text = text.split('{installs > 0 ? `${installs.toLocaleString("en-US")} installs` : `${sessionTotal.toLocaleString("en-US")} sessions`}')
  .join('{installs > 0 ? `${installs.toLocaleString("en-US")} install${installs === 1 ? "" : "s"}` : `${sessionTotal.toLocaleString("en-US")} session${sessionTotal === 1 ? "" : "s"}`}');
text = text.split('`${sessionTotal.toLocaleString("en-US")}`, "Sessions"')
  .join('`${sessionTotal.toLocaleString("en-US")}`, sessionTotal === 1 ? "Session" : "Sessions"');
text = text.split('`${buildTotal}`, "Live builds"')
  .join('`${buildTotal}`, buildTotal === 1 ? "Live build" : "Live builds"');

await writeFile(file, text);
console.log("ok");
