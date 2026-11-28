import { databasePath, openDatabase } from "@/server/db/database";
import { getReadiness } from "@/server/readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

export function GET() {
  try {
    const { db, close } = openDatabase(databasePath(), { readonly: true, fileMustExist: true });

    try {
      return Response.json(getReadiness(db), { headers });
    } finally {
      close();
    }
  } catch (error) {
    console.error("Unable to load readiness from SQLite:", error);
    return Response.json({ error: "Readiness data is unavailable." }, { status: 503, headers });
  }
}
