import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Wipes captured data (clients + every captured row) so the panel starts clean.
 * Keeps operators, builds, campaigns, settings and audit trail.
 */
const db = new PrismaClient();
const logs = await db.logEntry.deleteMany({});
const sessions = await db.session.deleteMany({});
const shots = await db.loginEvent.count();
console.log(JSON.stringify({ logs: logs.count, sessions: sessions.count, loginEvents: shots }));
await db.$disconnect();
