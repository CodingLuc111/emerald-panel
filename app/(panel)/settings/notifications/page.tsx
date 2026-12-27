import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { NotificationForms } from "@/components/settings/notification-forms";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser();
  const hooks = await db.webhook.findMany({ where: { ownerId: user.id } });
  const discord = hooks.find((h) => h.type === "discord") ?? null;
  const telegram = hooks.find((h) => h.type === "telegram") ?? null;

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-5">
        <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          Workspace settings
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Notifications</h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
          Get pinged the moment a new log arrives. Each destination is scoped to your account.
        </p>
      </div>
      <NotificationForms
        discord={discord ? { url: discord.url, secret: discord.secret } : null}
        telegram={telegram ? { url: telegram.url, secret: telegram.secret } : null}
      />
    </div>
  );
}
