import SQLite from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { resolve } from "node:path";

export function databasePath() {
  return resolve(process.env.SQLITE_PATH ?? "data/nutex.sqlite");
}

export function openDatabase(path = databasePath(), options?: SQLite.Options) {
  const client = new SQLite(path, options);

  try {
    client.pragma("foreign_keys = ON");
    return { db: drizzle(client), close: () => client.close() };
  } catch (error) {
    client.close();
    throw error;
  }
}

export type Database = ReturnType<typeof openDatabase>["db"];
