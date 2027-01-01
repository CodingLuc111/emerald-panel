import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Render pings this every few seconds with a 5 s budget, so the answer must never wait for a cold
 * Neon instance. The DB probe races a short timeout and only annotates the payload.
 */
export async function GET() {
  const probe = db.$queryRaw`SELECT 1`.then(
    () => "up" as const,
    () => "down" as const,
  );
  const dbState = await Promise.race([probe, new Promise<"slow">((r) => setTimeout(() => r("slow"), 1200))]);
  return Response.json({
    ok: true,
    service: "emerald-web",
    db: dbState,
    time: new Date().toISOString(),
    storage: process.env.STORAGE_DRIVER || "local",
  });
}
