import { Headphones } from "lucide-react";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { SupportChat } from "@/components/support/support-chat";

export const metadata = { title: "Chat / Support" };
export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const user = await requireUser();
  const messages = await db.supportMessage.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          <Headphones className="size-3.5 text-emerald" /> Direct line
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Chat / Support</h1>
        <p className="mt-2 text-[12.5px] text-muted">Private thread with the operator team.</p>
      </div>
      <SupportChat
        username={user.username}
        initialMessages={messages.map((m) => ({
          id: m.id,
          role: m.role,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
