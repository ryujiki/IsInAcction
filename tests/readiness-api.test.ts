import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { and, eq, isNull } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/readiness/route";
import type { ReadinessResponse } from "@/lib/readiness";
import { openDatabase } from "@/server/db/database";
import { departments, kpiTargets, readinessAssessments } from "@/server/db/schema";
import { seedDemoData } from "../scripts/demo-data";

let directory: string | undefined;
let connection: ReturnType<typeof openDatabase> | undefined;

async function useTemporaryPath() {
  directory = await mkdtemp(join(tmpdir(), "nutex-readiness-"));
  const path = join(directory, "test.sqlite");
  vi.stubEnv("SQLITE_PATH", path);
  return { path, directory };
}

async function useDatabase() {
  const { path } = await useTemporaryPath();
  connection = openDatabase(path);
  migrate(connection.db, { migrationsFolder: "drizzle" });
  return connection.db;
}

afterEach(async () => {
  connection?.close();
  connection = undefined;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

test("returns the four simulated dimensions, targets, period, change and management insight", async () => {
  const db = await useDatabase();
  seedDemoData(db);
  seedDemoData(db);

  const seededDepartments = db.select().from(departments).all();
  expect(seededDepartments.map((department) => department.name).sort()).toEqual([
    "Logistics", "Marketing", "Production", "Purchasing", "R&D", "Sales",
  ]);
  expect(seededDepartments.every((department) => department.isSimulated)).toBe(true);
  expect(db.select().from(readinessAssessments).all()).toHaveLength(8);
  expect(db.select().from(kpiTargets).all()).toHaveLength(4);

  const response = GET();
  const data: ReadinessResponse = await response.json();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(data).toMatchObject({
    scope: "organization",
    assessedOn: "2026-11-01",
    overallScore: 74,
    comparisonDate: "2026-10-01",
    changePercentagePoints: 4,
    dataSource: "simulated",
    isSimulated: true,
    insight: { dimensionId: "people-skills" },
  });
  expect(data.metrics.map(({ name, value, target }) => [name, value, target?.value])).toEqual([
    ["Nutzen & Anwendungsfälle (Value)", 78, 85],
    ["Daten (Data)", 72, 80],
    ["Technik (Technology)", 76, 85],
    ["Menschen & Fähigkeiten (People & Skills)", 70, 80],
  ]);
  expect(data.metrics.every(({ sourceType, isSimulated, target, description, calculation }) =>
    sourceType === "simulated" && isSimulated && target?.isSimulated && description.length > 0 && calculation.length > 0,
  )).toBe(true);
});

test("recalculates from SQLite and uses the organization target in effect for that period", async () => {
  const db = await useDatabase();
  seedDemoData(db);

  db.update(readinessAssessments).set({ value: 45, sourceType: "operational" }).where(and(
    eq(readinessAssessments.kpiId, "business-value"),
    eq(readinessAssessments.assessedOn, "2026-11-01"),
    isNull(readinessAssessments.departmentId),
  )).run();
  db.insert(readinessAssessments).values({
    kpiId: "business-value", departmentId: "rd", assessedOn: "2026-12-01", value: 20,
  }).run();
  db.insert(kpiTargets).values([
    { kpiId: "business-value", effectiveFrom: "2026-11-01", value: 88 },
    { kpiId: "business-value", effectiveFrom: "2026-12-01", value: 95 },
    { kpiId: "business-value", departmentId: "rd", effectiveFrom: "2026-11-01", value: 10 },
  ]).run();
  seedDemoData(db);

  const response = GET();
  expect(response.status).toBe(200);
  const data: ReadinessResponse = await response.json();
  expect(data).toMatchObject({
    assessedOn: "2026-11-01",
    overallScore: 66,
    changePercentagePoints: -4,
    dataSource: "mixed",
    insight: { dimensionId: "business-value" },
  });
  expect(data.metrics[0]).toMatchObject({
    value: 45,
    sourceType: "operational",
    isSimulated: false,
    target: { value: 88, isSimulated: false },
  });
});

test("keeps incomplete periods separate and represents missing figures explicitly", async () => {
  const db = await useDatabase();
  seedDemoData(db);
  db.insert(readinessAssessments).values({
    kpiId: "business-value", assessedOn: "2026-12-01", value: 0,
  }).run();
  db.delete(kpiTargets).where(eq(kpiTargets.kpiId, "business-value")).run();

  const data: ReadinessResponse = await GET().json();
  expect(data).toMatchObject({
    assessedOn: "2026-12-01",
    overallScore: null,
    comparisonDate: null,
    changePercentagePoints: null,
    dataSource: "operational",
    isSimulated: false,
    insight: null,
  });
  expect(data.metrics.map(({ id, value, target }) => [id, value, target])).toEqual([
    ["business-value", 0, null],
  ]);
});

test("returns an empty response when a migrated database has no assessments", async () => {
  await useDatabase();
  const response = GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    scope: "organization",
    assessedOn: null,
    overallScore: null,
    comparisonDate: null,
    changePercentagePoints: null,
    dataSource: null,
    isSimulated: false,
    insight: null,
    metrics: [],
  });
});

test("returns an unavailable response when the database is missing", async () => {
  await useTemporaryPath();
  vi.spyOn(console, "error").mockImplementation(() => {});

  const response = GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "Readiness data is unavailable." });
});

test("preserves earlier assessments during migration and excludes AI literacy from the readiness dimensions", async () => {
  const location = await useTemporaryPath();
  const legacyMigrations = join(location.directory, "legacy-migrations");
  const legacyMeta = join(legacyMigrations, "meta");
  const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8"));

  await mkdir(legacyMeta, { recursive: true });
  await copyFile("drizzle/0000_initial.sql", join(legacyMigrations, "0000_initial.sql"));
  await writeFile(join(legacyMeta, "_journal.json"), JSON.stringify({ ...journal, entries: journal.entries.slice(0, 1) }));

  connection = openDatabase(location.path);
  const { db } = connection;
  migrate(db, { migrationsFolder: legacyMigrations });
  db.$client.exec(
    "INSERT INTO kpi_definitions (id, area, name, description, unit, sort_order) " +
      "VALUES ('ai-literacy', 'readiness', 'AI Literacy', 'Legacy score', 'percent', 0);" +
    "INSERT INTO readiness_assessments (id, kpi_id, assessed_on, value, is_simulated) " +
      "VALUES (42, 'ai-literacy', '2026-12-01', 98, 1), (43, 'ai-literacy', '2026-09-01', 63, 0);",
  );

  migrate(db, { migrationsFolder: "drizzle" });
  seedDemoData(db);

  const saved = db.select().from(readinessAssessments).where(eq(readinessAssessments.kpiId, "ai-literacy")).all();
  expect(saved).toEqual([
    expect.objectContaining({ id: 42, value: 98, sourceType: "simulated" }),
    expect.objectContaining({ id: 43, value: 63, sourceType: "operational" }),
  ]);
  expect(saved.every((assessment) => Number.isFinite(Date.parse(assessment.createdAt)) &&
    Number.isFinite(Date.parse(assessment.updatedAt)))).toBe(true);

  const data: ReadinessResponse = await GET().json();
  expect(data.assessedOn).toBe("2026-11-01");
  expect(data.overallScore).toBe(74);
  expect(data.metrics.map((metric) => metric.id)).toEqual([
    "business-value", "data-availability", "technology-readiness", "people-skills",
  ]);
});
