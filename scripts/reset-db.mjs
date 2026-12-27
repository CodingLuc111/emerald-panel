import { Client } from "pg";

const client = new Client({
  connectionString: "postgresql://postgres:postgres@localhost:5433/postgres",
});
await client.connect();
await client.query("DROP DATABASE IF EXISTS emerald WITH (FORCE)");
await client.query("CREATE DATABASE emerald WITH ENCODING 'UTF8' TEMPLATE template0");
console.log("recreated emerald as UTF8");
await client.end();
