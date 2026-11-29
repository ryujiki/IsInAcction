import { and, eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, expect, test } from "vitest";
import { getObservations, getValue, scenarioReportId } from "@/lib/dashboard";
import { getCostShareHeatmapCells, getHoursSavedHeatmapCell, getUsageHeatmapCell } from "@/lib/dashboard-heatmap";
import { getDefectSavings, getLogisticsComparisons, getScenarioPurchase, getTransportCosts, getTransportSavings, rateTrend, trendPoints } from "@/lib/dashboard-scenario";
import { getDashboardReport, getDashboardScenario } from "@/server/dashboard";
import { openDatabase } from "@/server/db/database";
import { dashboardObservations } from "@/server/db/schema";
import { seedDashboardData } from "../scripts/dashboard-data";
import { seedDashboardScenario } from "../scripts/dashboard-scenario";

let database: ReturnType<typeof openDatabase>;

beforeEach(() => {
  database = openDatabase(":memory:");
  migrate(database.db, { migrationsFolder: "drizzle" });
  seedDashboardScenario(database.db);
});

afterEach(() => database.close());

test("reconciles usage, survey responses and spending across all seven teams", () => {
  const scenario = getDashboardScenario(database.db)!;
  expect(scenario.asOf).toBe("2026-11");
  expect(scenario.teams).toHaveLength(7);
  expect(scenario.people).toMatchObject({
    employees: 300,
    activeUsers: 200,
    skills: { total: 300 },
    satisfaction: { responses: 168 },
  });
  expect(scenario.people.usage).toBeCloseTo(200 / 300 * 100);
  expect(scenario.people.satisfaction.value).toBeCloseTo(711 / 168);
  expect(scenario.people.tools.find(({ category }) => category === "Claude")?.rate).toBe(50);
  expect(scenario.totals).toEqual({ software: 7770, investments: 137100, firstYear: 230340, hours: 511, laborValue: 21578 });
  expect(scenario.totals.firstYear).toBe(scenario.totals.software! * 12 + scenario.totals.investments!);

  for (const team of scenario.teams) {
    const claude = team.people.tools.find(({ category }) => category === "Claude");
    expect(claude?.rate).toBeCloseTo(getValue(team.rows, "tool-users", "Claude")! / team.people.employees! * 100);
    expect(team.people.tools.filter(({ rate }) => rate !== null && rate > claude!.rate!).length).toBeLessThan(3);
    expect(team.rows.every((row) => row.precision === "modeled" ||
      (team.department.id === "marketing" && row.metric === "campaign-revenue" && row.precision === "chart_estimate"))).toBe(true);
    expect(team.people.skills.total).toBe(team.people.employees);
    expect(team.people.satisfaction.responses).toBeLessThanOrEqual(team.people.activeUsers!);
    expect(team.people.activeUsers).toBeLessThanOrEqual(team.people.employees!);
    for (const license of getObservations(team.rows, "license-seats")) {
      expect(getValue(team.rows, "tool-users", license.category)).toBeLessThanOrEqual(license.value);
      expect(license.value).toBeLessThanOrEqual(team.people.employees!);
    }
    for (const tool of getObservations(team.rows, "tool-users")) {
      expect(tool.value).toBeLessThanOrEqual(team.people.activeUsers!);
    }
  }
});

test("uses the twelve monthly campaign revenue points for the Marketing trend", () => {
  const marketing = getDashboardScenario(database.db)!.teams.find(({ department }) => department.id === "marketing")!;
  const points = trendPoints(marketing.rows, "campaign-revenue");

  expect(points).toHaveLength(12);
  expect(points[0]).toMatchObject({ period: "2025-12", value: 535000, precision: "chart_estimate" });
  expect(points.at(-1)).toMatchObject({ period: "2026-11", value: 610000, precision: "modeled" });
  expect(Math.round((points.at(-1)!.value / points[0].value - 1) * 100)).toBe(14);
});

test("shows whole marketing interactions from the reference and prefers recorded counts", () => {
  seedDashboardData(database.db);
  const reference = getDashboardScenario(database.db)!.marketingInteractions;
  expect(reference.referenceImpressions).toBe(1000);
  expect(reference.points).toHaveLength(24);
  expect(reference.points.filter(({ period }) => period === "2026-11")).toMatchObject([
    { category: "AI-assisted content", value: 44 },
    { category: "Other content", value: 30 },
  ]);

  const reportId = scenarioReportId("marketing");
  const entry = { reportId, metric: "content-interactions", period: "2026-11", value: 2435 } as const;

  expect(() => database.db.insert(dashboardObservations).values({ ...entry, value: 6.3 }).run()).toThrow();
  database.db.insert(dashboardObservations).values(entry).run();

  const recorded = getDashboardScenario(database.db)!.marketingInteractions;
  expect(recorded.referenceImpressions).toBeNull();
  expect(recorded.points).toMatchObject([{ period: entry.period, value: entry.value }]);
});

test("gives identical displayed Gen AI usage rates the same color", () => {
  const scenario = getDashboardScenario(database.db)!;
  const cells = scenario.teams.map(({ people }) => getUsageHeatmapCell(people.usage));

  expect(cells.map(({ value, tone }) => [value, tone])).toEqual([
    [86, "good"],
    [70, "good"],
    [76, "good"],
    [55, "attention"],
    [70, "good"],
    [70, "good"],
    [60, "medium"],
  ]);
  expect([59.49, 59.5, 69.49, 69.5].map((value) => getUsageHeatmapCell(value).tone))
    .toEqual(["attention", "medium", "medium", "good"]);
  expect(getUsageHeatmapCell(null)).toEqual({ value: null });
});

test("groups rounded shares by column and preserves ties and missing values", () => {
  const shares = [9.6, 10.4, 18, 31, null];

  expect(getCostShareHeatmapCells(shares).map(({ value, tone }) => [value, tone])).toEqual([
    [10, "good"], [10, "good"], [18, "medium"], [31, "attention"], [null, undefined],
  ]);
  expect(getCostShareHeatmapCells([12.2, 12.3]).map(({ tone }) => tone)).toEqual(["medium", "medium"]);
});

test("colors rounded hours-saved shares below 5, from 5 to 15, and above 15 percent", () => {
  expect([null, 4.49, 4.5, 15, 15.49, 15.5].map(getHoursSavedHeatmapCell).map(({ value, tone }) => [value, tone])).toEqual([
    [null, undefined], [4, "attention"], [5, "medium"], [15, "medium"], [15, "medium"], [16, "good"],
  ]);
});

test("ties procurement, logistics and production totals to their underlying inputs", () => {
  const scenario = getDashboardScenario(database.db)!;
  const rows = (id: string) => scenario.teams.find(({ department }) => department.id === id)!.rows;
  expect(getScenarioPurchase(rows("purchasing"))).toMatchObject({ withAi: 653420, withoutAi: 670700, difference: 17280 });

  const production = rows("production");
  const faulty = rateTrend(production, "faulty-units", "units-produced");
  expect(faulty[0].value).toBeCloseTo(4.4);
  expect(faulty.at(-1)!.value).toBeCloseTo(1.8);
  expect(rateTrend(production, "ai-errors", "ai-operations").at(-1)!.value).toBeCloseTo(1.4);
  expect(getDefectSavings(production, scenario.asOf)).toBe(8892);

  const logistics = rows("logistics");
  const figures = trendPoints(logistics, "transport-miles").map(({ period }) => getTransportCosts(logistics, period));
  expect(figures).toHaveLength(12);
  expect(figures.at(-1)).toMatchObject({ total: 136850 });
  expect(figures.at(-1)!.lines.reduce((total, { value }) => total + value!, 0)).toBe(136850);
  expect(getTransportSavings(logistics, scenario.asOf)).toBe(10200);
  const comparisons = getLogisticsComparisons(logistics, scenario.asOf);
  expect(comparisons.emissions[1]).toBeCloseTo(53.218);
  expect(comparisons.delivery[1]).toBeCloseTo(1334 / 1390 * 100);
  expect(comparisons.inventory[1]).toBeCloseTo(100 - 2750 / 28500 * 100);
});

test("refreshes modeled inputs and preserves archived and explicitly sourced values", () => {
  const { db } = database;
  seedDashboardData(db);
  const size = db.select().from(dashboardObservations).all().length;
  const license = (tool: string) => and(
    eq(dashboardObservations.reportId, scenarioReportId("rd")),
    eq(dashboardObservations.metric, "license-seats"),
    eq(dashboardObservations.category, tool),
  );
  db.update(dashboardObservations).set({ value: 26 }).where(license("ChatGPT Business")).run();
  db.update(dashboardObservations).set({ value: 15, precision: "reported" }).where(license("Microsoft 365 Copilot")).run();
  expect(getDashboardScenario(db)!.totals.software).toBe(7820);

  seedDashboardScenario(db);

  expect(db.select().from(dashboardObservations).all()).toHaveLength(size);
  expect(getDashboardScenario(db)!.totals.software).toBe(7800);
  expect(getValue(getDashboardReport(db, "home")!.observations, "software-cost")).toBe(8280);
});
