import { readFile, writeFile } from "node:fs/promises";

const file = "components/shell/app-shell.tsx";
let t = await readFile(file, "utf8");

t = t.replace(
  "const [pinned, setPinned] = useState(false);`n  const [hovered, setHovered] = useState(false);`n  const expanded = pinned || hovered;",
  "const [pinned, setPinned] = useState(false);\n  const [hovered, setHovered] = useState(false);\n  const expanded = pinned || hovered;",
);

t = t.replace(
  '<aside`n        onMouseEnter={() => setHovered(true)}`n        onMouseLeave={() => setHovered(false)}`n        className="fixed inset-y-0 left-0 z-40 hidden w-[60px] flex-col items-center border-r border-border bg-[#080B09] md:flex"`n      >',
  `<aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="fixed inset-y-0 left-0 z-40 hidden w-[60px] flex-col items-center border-r border-border bg-[#080B09] md:flex"
      >`,
);

await writeFile(file, t);
console.log("ok");
