import { resolvePublicBuild } from "@/lib/public-build";

export const dynamic = "force-dynamic";

export async function GET() {
  const { build } = await resolvePublicBuild();
  return Response.json({
    ready: Boolean(build?.fileKey),
    filename: build?.filename ?? null,
    size: build?.fileSize ?? null,
    status: build?.status ?? "MISSING",
  });
}
