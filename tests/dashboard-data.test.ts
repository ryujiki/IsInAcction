import { and, eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, expect, test } from "vitest";
import { getObservations, getOverviewWorkforce, getPurchaseVariance, getSkills, getValue } from "@/lib/dashboard";
import { getDashboardReport } from "@/server/dashboard";
import { openDatabase } from "@/server/db/database";
import { dashboardObservations } from "@/server/db/schema";
import { seedDashboardData } from "../scripts/dashboard-data";

let database: ReturnType<typeof openDatabase>;

beforeEach(() => {
  database = openDatabase(":memory:");
  migrate(database.db, { migrationsFolder: "drizzle" });
  seedDashboardData(database.db);
});

afterEach(() => database.close());

test("uses the Home scope for the workforce and the department scopes for skills and satisfaction", () => {
  const home = getDashboardReport(database.db, "home")!.observations;
  const marketing = getDashboardReport(database.db, "marketing")!.observations;
  const purchasing = getDashboardReport(database.db, "purchasing")!.observations;
  const sales = getDashboardReport(database.db, "sales")!.observations;
  const hr = getDashboardReport(database.db, "hr")!.observations;
  const workforce = getOverviewWorkforce(home);

  expect(workforce.employees).toBe(300);
  expect(workforce.usage).toBeCloseTo(67.15);
  expect(getSkills(home).categories.map(({ percent }) => percent)).toEqual([46, 27, 9, 18]);
  expect(getValue(home, "employees", "marketing")).toBe(30);
  expect(getValue(marketing, "employees")).toBe(38);
  expect(getValue(home, "employees", "purchasing")).toBe(30);
  expect(getValue(purchasing, "employees")).toBe(32);
  expect(getValue(home, "employees", "hr")).toBeNull();
  expect(getValue(hr, "employees")).toBe(30);
  expect(getSkills(marketing).categories.map(({ percent }) => Math.round(percent!))).toEqual([39, 29, 21, 11]);
  expect([home, marketing, purchasing, sales, hr].map((rows) => getValue(rows, "satisfaction"))).toEqual([4.5, 4.6, null, null, 4.3]);
  expect(getObservations(purchasing, "forecast-accuracy").every((row) => row.precision === "chart_estimate")).toBe(true);
});

test("sums purchase dollars by column and leaves an incomplete total unavailable", () => {
  const report = () => getDashboardReport(database.db, "purchasing")!.observations;
  expect(getPurchaseVariance(report())).toMatchObject({ withAi: 2400000, withoutAi: 1200000 });

  database.db.delete(dashboardObservations).where(and(
    eq(dashboardObservations.reportId, "purchasing"),
    eq(dashboardObservations.metric, "purchase-price-with"),
    eq(dashboardObservations.category, "Auxiliary materials"),
  )).run();

  expect(getPurchaseVariance(report())).toMatchObject({ withAi: null, withoutAi: 1200000 });
});

test("reseeding preserves adjustments and does not duplicate observations", () => {
  const { db } = database;
  const size = db.select().from(dashboardObservations).all().length;
  db.update(dashboardObservations).set({ value: 4.7 }).where(and(
    eq(dashboardObservations.reportId, "marketing"),
    eq(dashboardObservations.metric, "satisfaction"),
  )).run();

  seedDashboardData(db);

  expect(db.select().from(dashboardObservations).all()).toHaveLength(size);
  expect(getValue(getDashboardReport(db, "marketing")!.observations, "satisfaction")).toBe(4.7);
});
