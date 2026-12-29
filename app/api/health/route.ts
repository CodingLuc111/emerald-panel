import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({
      ok: true,
      service: "emerald-web",
      time: new Date().toISOString(),
      storage: process.env.STORAGE_DRIVER || "local",
    });
  } catch (err) {
    return Response.json({ ok: false, error: String(err).slice(0, 200) }, { status: 500 });
  }
}
