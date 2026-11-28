import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { databasePath, openDatabase } from "../src/server/db/database";

async function main() {
  const path = databasePath();
  await mkdir(dirname(path), { recursive: true });
  const { db, close } = openDatabase(path);

  try {
    migrate(db, { migrationsFolder: "drizzle" });
    console.log(`SQLite migrations applied to ${path}`);
  } finally {
    close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
