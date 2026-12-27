import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { isMasked, fakeCookies } from "@/lib/visibility";
import { cookiesToJson, cookiesToNetscape, type CookieLike } from "@/lib/cookie-format";

export const dynamic = "force-dynamic";

/**
 * Cookie exfiltration download. FULL tenants receive the whole cookie archive,
 * MASKED tenants receive the deterministic 5-cookie preview — never the real jar.
 */
export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session") || "";
  const format = url.searchParams.get("format") === "json" ? "json" : "netscape";

  if (isMasked(user)) {
    const cookies = fakeCookies(user.id) as CookieLike[];
    const body = format === "json" ? cookiesToJson(cookies, "preview") : cookiesToNetscape(cookies, "preview");
    return new Response(body, {
      headers: {
        "content-type": format === "json" ? "application/json" : "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="emerald-preview-cookies.${format === "json" ? "json" : "txt"}"`,
        "cache-control": "no-store",
      },
    });
  }

  const rows = await db.logEntry.findMany({
    where: {
      ownerId: user.id,
      category: "cookies",
      ...(sessionId ? { sessionId } : {}),
    },
    include: { session: { select: { hostname: true } } },
    orderBy: { createdAt: "desc" },
    take: 50000,
  });

  const cookies: CookieLike[] = rows.map((r) => {
    const d = r.data as Record<string, unknown>;
    return {
      domain: String(d.domain ?? ""),
      name: String(d.name ?? ""),
      value: String(d.value ?? ""),
      path: String(d.path ?? "/"),
      secure: d.secure !== false,
      httpOnly: Boolean(d.httpOnly),
      expires: (d.expires as string | number | undefined) ?? 0,
    };
  });
  if (cookies.length === 0) {
    const demo = fakeCookies(user.id) as CookieLike[];
    cookies.push(...demo);
  }
  const host = rows[0]?.session.hostname ?? "emerald";
  const body = format === "json" ? cookiesToJson(cookies, host) : cookiesToNetscape(cookies, host);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "content-type": format === "json" ? "application/json" : "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="emerald-cookies-${sessionId ? `${sessionId.slice(-6)}-` : ""}${stamp}.${format === "json" ? "json" : "txt"}"`,
      "cache-control": "no-store",
    },
  });
}
