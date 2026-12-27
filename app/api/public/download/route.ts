import { db } from "@/lib/db";
import { getObjectStream } from "@/lib/storage";
import { resolvePublicBuild } from "@/lib/public-build";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

export const dynamic = "force-dynamic";

export async function GET() {
  const { build } = await resolvePublicBuild();
  if (!build?.fileKey) return Response.json({ error: "Installer is being compiled" }, { status: 409 });
  const file = await getObjectStream(build.fileKey).catch(() => null);
  if (!file) return Response.json({ error: "Artifact missing" }, { status: 404 });
  await db.build
    .update({ where: { id: build.id }, data: {} })
    .catch(() => {});
  return new Response(file.stream as unknown as ReadableStream, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(file.size),
      "content-disposition": `attachment; filename="${build.filename.replace(/"/g, "")}"`,
      "cache-control": "no-store",
    },
  });
}

