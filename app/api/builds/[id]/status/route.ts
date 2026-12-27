import { apiUser, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const build = await db.build.findFirst({
    where: { id, ownerId: user.id },
    select: {
      id: true,
      status: true,
      progress: true,
      stage: true,
      error: true,
      filename: true,
      fileUrl: true,
      zipKey: true,
      fileSize: true,
    },
  });
  if (!build) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(build);
}
