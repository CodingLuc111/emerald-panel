import { readFile, writeFile } from "node:fs/promises";

const file = "components/admin/discord-settings.tsx";
let t = await readFile(file, "utf8");
t = t.replace(
  "const [autoOn, setAutoOn] = useState(auto);
  const [boostText, setBoostText] = useState(boost);",
  "const [autoOn, setAutoOn] = useState(auto);\n  const [boostText, setBoostText] = useState(boost);",
);
await writeFile(file, t);
console.log("ok");
