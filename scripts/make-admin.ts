import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

/**
 * Creates the operator account (first account = ADMIN/FULL) and pins a fresh public build.
 * Idempotent: reruns just reset the password.
 */
const db = new PrismaClient();

const EMAIL = process.env.ADMIN_EMAIL || "luca1411w@gmail.com";
const PASSWORD = process.env.ADMIN_PASSWORD || "Emerald!2026";
const USERNAME = process.env.ADMIN_USERNAME || "luca";

const passwordHash = await hash(PASSWORD, 10);
const existing = await db.user.findUnique({ where: { email: EMAIL } });

const user = existing
  ? await db.user.update({
      where: { id: existing.id },
      data: { passwordHash, role: "ADMIN", visibility: "FULL" },
    })
  : await db.user.create({
      data: {
        email: EMAIL,
        username: USERNAME,
        passwordHash,
        role: "ADMIN",
        visibility: "FULL",
        plan: "LIFETIME",
        agentToken: process.env.ADMIN_TOKEN || undefined,
      },
    });

await db.user.updateMany({ where: { id: { not: user.id }, role: "ADMIN" }, data: { role: "USER" } });

console.log(JSON.stringify({ id: user.id, email: user.email, role: user.role, token: user.agentToken }, null, 1));
await db.$disconnect();
