import { apiUser, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { dataOwnerId } from "@/lib/operator";
import { humanCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  const text = typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const ownerId = await dataOwnerId();
  const limited = user.role !== "ADMIN" && user.visibility !== "FULL";
  const url = new URL(req.url);
  const tab = limited ? "cookies" : (url.searchParams.get("tab") ?? "hits");
  const q = (url.searchParams.get("q") ?? "").trim();
  const time = url.searchParams.get("time") ?? "all";
  const format = url.searchParams.get("format") === "json" ? "json" : "csv";

  const timeFilter =
    time === "today"
      ? new Date(new Date().setHours(0, 0, 0, 0))
      : time === "week"
        ? new Date(Date.now() - 7 * 86400000)
        : undefined;

  const rows = await db.logEntry.findMany({
    where: {
      ownerId,
      category: tab,
      ...(timeFilter ? { createdAt: { gte: timeFilter } } : {}),
      ...(q
        ? {
            OR: [
              { session: { hostname: { contains: q, mode: "insensitive" } } },
              { session: { user: { contains: q, mode: "insensitive" } } },
              { session: { ip: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      session: { select: { hostname: true, user: true, ip: true, os: true, browser: true, version: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limited ? 5 : 50000,
  });

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === "json") {
    return new Response(
      JSON.stringify(
        rows.map((r) => ({
          id: r.id,
          category: r.category,
          module: r.module,
          createdAt: r.createdAt,
          data: r.data,
          session: r.session,
        })),
        null,
        2,
      ),
      {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": `attachment; filename="emerald-${tab}-${stamp}.json"`,
        },
      },
    );
  }

  const header = [
    "id",
    "category",
    "module",
    "hostname",
    "windows_user",
    "ip",
    "os",
    "browser",
    "stub_version",
    "created_at",
    "data",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.category,
        r.module,
        r.session.hostname,
        r.session.user,
        r.session.ip,
        r.session.os,
        r.session.browser,
        r.session.version,
        r.createdAt.toISOString(),
        r.data,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="emerald-${humanCategory(tab).toLowerCase().replace(/\s+/g, "-")}-${stamp}.csv"`,
    },
  });
}
