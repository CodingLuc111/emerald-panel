import { db } from "@/lib/db";
import { resolvePublicBuild } from "@/lib/public-build";
import { ensureArtifact } from "@/lib/artifact";

export const dynamic = "force-dynamic";

/** Public installer download. Self-heals across deploys because storage is ephemeral. */
export async function GET() {
  const { build } = await resolvePublicBuild();
  if (!build) return Response.json({ error: "Installer is being compiled" }, { status: 409 });

  const artifact = await ensureArtifact(build.id);
  if (!artifact) return Response.json({ error: "Installer is being compiled" }, { status: 409 });

  await db.build.update({ where: { id: build.id }, data: {} }).catch(() => {});

  return new Response(artifact.buffer as unknown as BodyInit, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(artifact.buffer.byteLength),
      "content-disposition": `attachment; filename="${build.filename.replace(/"/g, "")}"`,
      "cache-control": "no-store",
    },
  });
}
