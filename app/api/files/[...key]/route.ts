import { Readable } from "node:stream";
import { apiUser, unauthorized } from "@/lib/api";
import { getObjectStream } from "@/lib/storage";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const { key } = await ctx.params;
  const objectKey = key.join("/");

  // Keys are namespaced by owner for all private artifacts.
  const ownPrefixes = [`icons/${user.id}/`, `screenshots/${user.id}/`, `builds/`, `seed/`];
  if (!ownPrefixes.some((p) => objectKey.startsWith(p))) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const { stream, size, contentType } = await getObjectStream(objectKey);
    return new Response(stream as unknown as ReadableStream, {
      headers: {
        "content-type": contentType || "application/octet-stream",
        "content-length": String(size),
        "cache-control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

