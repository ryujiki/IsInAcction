import { databasePath, openDatabase } from "../src/server/db/database";
import { seedDashboardData } from "./dashboard-data";
import { seedDashboardScenario } from "./dashboard-scenario";
import { seedDemoData } from "./demo-data";

function main() {
  const { db, close } = openDatabase(databasePath(), { fileMustExist: true });

  try {
    seedDemoData(db);
    seedDashboardData(db);
    seedDashboardScenario(db);
    console.log("NuTeX readiness, screenshot reports and planning scenario seeded.");
  } finally {
    close();
  }
}

try {
  main();
} catch (error) {
  console.error("Seeding failed. Apply the SQLite migrations with npm run db:migrate first.", error);
  process.exitCode = 1;
}
