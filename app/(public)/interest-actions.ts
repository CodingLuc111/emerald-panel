"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";

export type InterestState = { ok?: boolean; error?: string };

/** Public "I want to buy the project" form — no login needed, lands in the admin's inbox. */
export async function submitInterestAction(_: InterestState, formData: FormData): Promise<InterestState> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 140);
  const budget = String(formData.get("budget") ?? "").trim().slice(0, 40);
  const message = String(formData.get("message") ?? "").trim().slice(0, 800);

  if (name.length < 2) return { error: "Please enter your name." };
  if (contact.length < 3) return { error: "Leave a Discord tag, Telegram or e-mail so the owner can reach you." };

  const h = await headers();
  const ua = h.get("user-agent")?.slice(0, 300) ?? null;
  const ip = (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0].trim() || "unknown";

  const body = [
    `NAME: ${name}`,
    `CONTACT: ${contact}`,
    budget ? `BUDGET: ${budget}` : null,
    message ? `MESSAGE: ${message}` : null,
    `IP: ${ip}`,
    ua ? `UA: ${ua}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const admin = await db.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
  if (!admin) return { error: "No owner account configured yet." };

  await db.supportMessage.create({ data: { ownerId: admin.id, role: "interest", body } });
  await db.auditLog.create({ data: { ownerId: admin.id, action: "site.interest", meta: { name, contact, budget } } });
  return { ok: true };
}
