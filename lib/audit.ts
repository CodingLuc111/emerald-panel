import { db } from "@/lib/db";

export async function audit(ownerId: string, action: string, meta?: Record<string, unknown>) {
  try {
    await db.auditLog.create({ data: { ownerId, action, meta: (meta ?? {}) as object } });
  } catch {
    // audit must never break the feature
  }
}

export function clientIp(headers: Headers) {
  return (
    headers.get("cf-connecting-ip") ||
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}

export async function lookupGeo(ip: string) {
  const header = "";
  if (
    ip === "127.0.0.1" ||
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip.startsWith("172.")
  ) {
    return "Local";
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=country,city`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return header || "Unknown";
    const data = (await res.json()) as { country?: string; city?: string };
    return [data.city, data.country].filter(Boolean).join(", ") || "Unknown";
  } catch {
    return "Unknown";
  }
}
