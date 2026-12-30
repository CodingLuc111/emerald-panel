import { readFile, writeFile } from "node:fs/promises";

const file = "app/api/cookies/export/route.ts";
let t = await readFile(file, "utf8");

t = t.replace(
  'const format = url.searchParams.get("format") === "json" ? "json" : "netscape";',
  'const raw = url.searchParams.get("format");\n  const format = raw === "json" ? "json" : raw === "cookieeditor" ? "cookieeditor" : "netscape";',
);

t = t.replace(
  `  const host = rows[0]?.session.hostname ?? "emerald";
  const body = format === "json" ? cookiesToJson(cookies, host) : cookiesToNetscape(cookies, host);
  const stamp = new Date().toISOString().slice(0, 10);`,
  `  const host = rows[0]?.session.hostname ?? "emerald";
  const stamp = new Date().toISOString().slice(0, 10);

  // Cookie-Editor / EditThisCookie import shape — paste straight into the extension.
  const body =
    format === "cookieeditor"
      ? JSON.stringify(
          cookies.map((c) => ({
            domain: c.domain ?? "",
            name: c.name ?? "",
            value: c.value ?? "",
            path: c.path || "/",
            secure: c.secure !== false,
            httpOnly: Boolean(c.httpOnly),
            hostOnly: !(c.domain ?? "").startsWith("."),
            sameSite: "no_restriction",
            session: false,
            expirationDate: Number(c.expires ?? 0) || undefined,
          })),
          null,
          2,
        )
      : format === "json"
        ? cookiesToJson(cookies, host)
        : cookiesToNetscape(cookies, host);`,
);

t = t.replace(
  `      "content-type": format === "json" ? "application/json" : "text/plain; charset=utf-8",
      "content-disposition": \`attachment; filename="emerald-cookies-\${sessionId ? \`\${sessionId.slice(-6)}-\` : ""}\${stamp}.\${format === "json" ? "json" : "txt"}"\`,`,
  `      "content-type": format === "netscape" ? "text/plain; charset=utf-8" : "application/json",
      "content-disposition": \`attachment; filename="cookies_\${host.replace(/[^\\w.-]+/g, "_")}-\${stamp}.\${format === "netscape" ? "txt" : "json"}"\`,`,
);

await writeFile(file, t);
console.log("ok");
