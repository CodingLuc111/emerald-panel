import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const databaseDir = "./.pgdata";
const alreadyInitialised = existsSync(path.join(databaseDir, "PG_VERSION"));

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: 5433,
  persistent: true,
  authMethod: "password",
  onLog: (msg) => {
    const text = String(msg);
    if (text.includes("database system is ready")) console.log("[db] ready on :5433");
  },
  onError: (err) => {
    const text = String(err);
    if (!/already exists/i.test(text)) console.error("[db]", text.trim());
  },
});

let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`\n[db] ${signal}, stopping postgres…`);
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

async function main() {
  if (!alreadyInitialised) await pg.initialise();
  await pg.start();
  try {
    await pg.createDatabase("emerald");
  } catch {
    // already exists
  }
  console.log("[db] PostgreSQL ready at postgresql://postgres:postgres@localhost:5433/emerald");
}

main().catch(async (err) => {
  console.error(err);
  await pg.stop().catch(() => {});
  process.exit(1);
});
