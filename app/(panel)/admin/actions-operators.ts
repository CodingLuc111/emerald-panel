"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { FEATURES, defaultFeatureConfig } from "@/lib/features";
import { DEFAULT_WORM_MESSAGES } from "@/lib/defaults";

export async function setVisibilityAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const visibility = String(formData.get("visibility") ?? "");
  if (!["MASKED", "FULL"].includes(visibility)) return;
  await db.user.update({ where: { id }, data: { visibility } });
  await audit(admin.id, "admin.visibility", { targetId: id, visibility });
  revalidatePath("/admin");
}

export async function createOperatorAction(formData: FormData) {
  const admin = await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const visibility = String(formData.get("visibility") ?? "FULL") === "MASKED" ? "MASKED" : "FULL";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return;
  if (username.length < 3 || password.length < 8) return;
  if (await db.user.findUnique({ where: { email } })) return;

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.user.create({
    data: { email, username, passwordHash, visibility, plan: "Lifetime", role: "ADMIN" },
  });
  await db.featureFlag.createMany({
    data: FEATURES.map((f) => {
      const cfg = defaultFeatureConfig(f.key);
      return {
        ownerId: user.id,
        key: f.key,
        enabled: cfg.enabled,
        config: { browsers: cfg.browsers, options: cfg.options },
      };
    }),
  });
  await db.wormMessage.createMany({
    data: DEFAULT_WORM_MESSAGES.map((text, position) => ({ ownerId: user.id, position, text })),
  });
  await audit(admin.id, "admin.createOperator", { targetId: user.id, email });
  revalidatePath("/admin");
}

