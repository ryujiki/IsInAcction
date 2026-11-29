import { asc, eq, inArray } from "drizzle-orm";
import { departmentCatalog, getValue, marketingEngagementReferenceId, scenarioReportId, sumAvailable } from "@/lib/dashboard";
import { getLaborValue, getMarketingInteractions, summarizeCosts, summarizePeople } from "@/lib/dashboard-scenario";
import { openDatabase, type Database } from "./db/database";
import { dashboardObservations, dashboardReports } from "./db/schema";

export function getDashboardReport(db: Database, id: string) {
  return db.transaction((tx) => {
    const report = tx.select().from(dashboardReports).where(eq(dashboardReports.id, id)).get();
    if (!report) return null;

    const observations = tx.select().from(dashboardObservations)
      .where(eq(dashboardObservations.reportId, id))
      .orderBy(asc(dashboardObservations.sortOrder), asc(dashboardObservations.period), asc(dashboardObservations.category))
      .all();
    return { ...report, observations };
  });
}

export function getDashboardScenario(db: Database) {
  return db.transaction((tx) => {
    const ids = departmentCatalog.map((department) => scenarioReportId(department.id));
    const home = tx.select().from(dashboardReports).where(eq(dashboardReports.id, scenarioReportId("home"))).get();
    if (!home?.asOf || !/^\d{4}-(0[1-9]|1[0-2])$/.test(home.asOf) || home.sourceType !== "scenario") return null;
    const asOf = home.asOf;

    const reports = tx.select().from(dashboardReports).where(inArray(dashboardReports.id, ids)).all();
    if (reports.length !== ids.length || reports.some((report) => report.asOf !== asOf || report.sourceType !== "scenario")) return null;
    const allRows = tx.select().from(dashboardObservations).where(inArray(dashboardObservations.reportId, ids))
      .orderBy(asc(dashboardObservations.sortOrder), asc(dashboardObservations.period), asc(dashboardObservations.category)).all();
    const marketingReference = tx.select().from(dashboardObservations)
      .where(eq(dashboardObservations.reportId, marketingEngagementReferenceId))
      .orderBy(asc(dashboardObservations.period), asc(dashboardObservations.category)).all();
    const teams = departmentCatalog.map((department) => {
      const id = scenarioReportId(department.id);
      const report = reports.find((entry) => entry.id === id)!;
      const rows = allRows.filter((row) => row.reportId === id);
      const hoursSaved = getValue(rows, "hours-saved", "", asOf);
      return {
        department, report, rows,
        people: summarizePeople(rows, getValue(rows, "employees"), getValue(rows, "active-users")),
        costs: summarizeCosts(rows),
        hoursSaved, laborValue: getLaborValue(rows, hoursSaved),
        cycle: { before: getValue(rows, "cycle-before"), withAi: getValue(rows, "cycle-with") },
      };
    });

    return {
      asOf,
      teams,
      marketingInteractions: getMarketingInteractions(
        allRows.filter(({ reportId }) => reportId === scenarioReportId("marketing")),
        marketingReference,
      ),
      people: summarizePeople(allRows, sumAvailable(teams.map(({ people }) => people.employees)), sumAvailable(teams.map(({ people }) => people.activeUsers))),
      totals: {
        software: sumAvailable(teams.map(({ costs }) => costs.softwareTotal)),
        investments: sumAvailable(teams.map(({ costs }) => costs.investmentTotal)),
        firstYear: sumAvailable(teams.map(({ costs }) => costs.firstYear)),
        hours: sumAvailable(teams.map(({ hoursSaved }) => hoursSaved)),
        laborValue: sumAvailable(teams.map(({ laborValue }) => laborValue)),
      },
    };
  });
}

export type DashboardScenario = NonNullable<ReturnType<typeof getDashboardScenario>>;
export type ScenarioTeam = DashboardScenario["teams"][number];

export function loadDashboardScenario() {
  try {
    const { db, close } = openDatabase(undefined, { readonly: true, fileMustExist: true });
    try {
      return getDashboardScenario(db);
    } finally {
      close();
    }
  } catch (error) {
    console.error("Unable to load dashboard scenario", error);
    return null;
  }
}
