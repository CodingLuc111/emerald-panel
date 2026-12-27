"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const schema = z.object({
  enabled: z.boolean(),
  messages: z.array(z.string().max(1500)).length(5),
});

export async function saveWormAction(payload: {
  enabled: boolean;
  messages: string[];
}) {
  const user = await requireUser();
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Messages must be 1,500 characters or fewer." };

  await db.$transaction([
    db.featureFlag.upsert({
      where: { ownerId_key: { ownerId: user.id, key: "discord_worm" } },
      create: { ownerId: user.id, key: "discord_worm", enabled: parsed.data.enabled },
      update: { enabled: parsed.data.enabled },
    }),
    ...parsed.data.messages.map((text, position) =>
      db.wormMessage.upsert({
        where: { ownerId_position: { ownerId: user.id, position } },
        create: { ownerId: user.id, position, text },
        update: { text },
      }),
    ),
  ]);
  await audit(user.id, "worm.save", { enabled: parsed.data.enabled });
  revalidatePath("/settings/discord");
  return { ok: true };
}
