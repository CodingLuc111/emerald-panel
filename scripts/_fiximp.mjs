import { readFile, writeFile } from "node:fs/promises";

const file = "components/logs/logs-table.tsx";
let t = await readFile(file, "utf8");
t = t.replace('import Link from "next/link";`nimport { useRouter }', 'import Link from "next/link";\nimport { useRouter }');
await writeFile(file, t);
console.log("ok");
