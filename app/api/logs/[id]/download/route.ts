import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { operatorId } from "@/lib/operator";
import { getObjectBuffer } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Single-row download. Cookies become a Netscape jar (drop straight into Cookie-Editor/curl),
 * everything else a formatted .txt / .json so it is usable outside the panel.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const ownerId = await operatorId();
  const { id } = await ctx.params;

  const row = await db.logEntry.findFirst({
    where: { id, ownerId },
    include: { session: { select: { hostname: true, user: true, ip: true, os: true } } },
  });
  if (!row) return json({ error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && row.category !== "cookies") {
    return json({ error: "Operators only" }, { status: 403 });
  }

  const data = row.data as Record<string, unknown>;
  const format = new URL(req.url).searchParams.get("format") === "json" ? "json" : null;
  const stamp = new Date(row.createdAt).toISOString().slice(0, 10);
  const base = `${row.session.hostname}-${row.category}-${stamp}`.replace(/[^\w.-]+/g, "-");

  if (format === "json") {
    const body = JSON.stringify(
      { category: row.category, module: row.module, capturedAt: row.createdAt, session: row.session, data },
      null,
      2,
    );
    return new Response(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${base}.json"`,
        "cache-control": "no-store",
      },
    });
  }

  if (row.category === "cookies") {
    const expires = Number(data.expires ?? 0);
    const unix = Number.isFinite(expires) && expires > 0 ? expires : 0;
    const domain = String(data.domain ?? "");
    const line = [
      domain,
      domain.startsWith(".") ? "TRUE" : "FALSE",
      String(data.path ?? "/"),
      data.secure === false ? "FALSE" : "TRUE",
      unix,
      String(data.name ?? "session"),
      String(data.value ?? ""),
    ].join("\t");
    const body = [
      "# Netscape HTTP Cookie File",
      `# ${row.session.hostname} · ${row.session.user} · ${row.session.ip}`,
      `# captured ${row.createdAt.toISOString()}`,
      "",
      line,
      "",
    ].join("\n");
    return new Response(body, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="${base}.txt"`,
        "cache-control": "no-store",
      },
    });
  }

  const lines = [
    `# ${row.category} · ${row.module}`,
    `# ${row.session.hostname} (${row.session.user}) · ${row.session.ip} · ${row.session.os}`,
    `# captured ${row.createdAt.toISOString()}`,
    "",
    ...Object.entries(data).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v ?? "")}`),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="${base}.txt"`,
      "cache-control": "no-store",
    },
  });
}

void getObjectBuffer;
