import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { WormEditor } from "@/components/settings/worm-editor";
import { DEFAULT_WORM_MESSAGES } from "@/lib/defaults";

export const metadata = { title: "Discord Worm" };
export const dynamic = "force-dynamic";

export default async function WormPage() {
  const user = await requireUser();
  const [flag, stored] = await Promise.all([
    db.featureFlag.findUnique({ where: { ownerId_key: { ownerId: user.id, key: "discord_worm" } } }),
    db.wormMessage.findMany({ where: { ownerId: user.id }, orderBy: { position: "asc" } }),
  ]);
  const messages = Array.from(
    { length: 5 },
    (_, i) => stored.find((s) => s.position === i)?.text ?? DEFAULT_WORM_MESSAGES[i],
  );

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-5">
        <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          Workspace settings
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Discord Worm</h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
          Five messages, rotated across victim friend lists. Keep them human — links get the most
          clicks from a familiar sender.
        </p>
      </div>
      <WormEditor initialEnabled={flag?.enabled ?? true} initialMessages={messages} />
    </div>
  );
}
