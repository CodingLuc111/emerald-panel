import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Deep check: does the database actually answer? The public probes hit the proxy instead. */
export async function GET() {
  const started = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true, db: "up", ms: Date.now() - started });
  } catch (error) {
    return Response.json({ ok: false, db: "down", error: String(error).slice(0, 200) }, { status: 500 });
  }
}
