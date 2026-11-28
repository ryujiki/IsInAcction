import { sql } from "drizzle-orm";
import { check, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { countMetrics, dashboardMetrics, percentageMetrics } from "../../lib/dashboard";

export const departments = sqliteTable("departments", {
  id: text("id").primaryKey().notNull(),
  name: text("name").notNull(),
  isSimulated: integer("is_simulated", { mode: "boolean" }).notNull().default(false),
});

export const kpiDefinitions = sqliteTable("kpi_definitions", {
  id: text("id").primaryKey().notNull(),
  area: text("area").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  unit: text("unit").notNull(),
  calculation: text("calculation").notNull().default(""),
  sortOrder: integer("sort_order").notNull(),
});

const currentTimestamp = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const readinessAssessments = sqliteTable("readiness_assessments", {
  id: integer("id").primaryKey(),
  kpiId: text("kpi_id").notNull().references(() => kpiDefinitions.id),
  departmentId: text("department_id").references(() => departments.id),
  assessedOn: text("assessed_on").notNull(),
  value: real("value").notNull(),
  sourceType: text("source_type", { enum: ["simulated", "operational"] }).notNull().default("operational"),
  createdAt: text("created_at").notNull().default(currentTimestamp),
  updatedAt: text("updated_at").notNull().default(currentTimestamp).$onUpdate(() => new Date().toISOString()),
}, (table) => [
  check("readiness_assessments_percentage", sql`${table.value} between 0 and 100`),
  check("readiness_assessments_date", sql`date(${table.assessedOn}, '+0 days') is ${table.assessedOn}`),
  check("readiness_assessments_source_type", sql`${table.sourceType} in ('simulated', 'operational')`),
  uniqueIndex("readiness_assessments_org_unique")
    .on(table.assessedOn, table.kpiId)
    .where(sql`${table.departmentId} is null`),
  uniqueIndex("readiness_assessments_department_unique")
    .on(table.departmentId, table.assessedOn, table.kpiId)
    .where(sql`${table.departmentId} is not null`),
]);

export const kpiTargets = sqliteTable("kpi_targets", {
  id: integer("id").primaryKey(),
  kpiId: text("kpi_id").notNull().references(() => kpiDefinitions.id),
  departmentId: text("department_id").references(() => departments.id),
  effectiveFrom: text("effective_from").notNull(),
  value: real("value").notNull(),
  isSimulated: integer("is_simulated", { mode: "boolean" }).notNull().default(false),
}, (table) => [
  check("kpi_targets_date", sql`date(${table.effectiveFrom}, '+0 days') is ${table.effectiveFrom}`),
  uniqueIndex("kpi_targets_org_unique")
    .on(table.kpiId, table.effectiveFrom)
    .where(sql`${table.departmentId} is null`),
  uniqueIndex("kpi_targets_department_unique")
    .on(table.departmentId, table.kpiId, table.effectiveFrom)
    .where(sql`${table.departmentId} is not null`),
]);

export const dashboardReports = sqliteTable("dashboard_reports", {
  id: text("id").primaryKey().notNull(),
  departmentId: text("department_id").references(() => departments.id),
  sourceLabel: text("source_label").notNull(),
  sourceType: text("source_type", { enum: ["reference", "scenario"] }).notNull().default("reference"),
  asOf: text("as_of"),
  departmentHead: text("department_head"),
  description: text("description"),
  descriptionDe: text("description_de"),
  impactNote: text("impact_note"),
});

function metricList(metrics: readonly string[]) {
  return sql.raw(metrics.map((metric) => `'${metric}'`).join(", "));
}

export const dashboardObservations = sqliteTable("dashboard_observations", {
  reportId: text("report_id").notNull().references(() => dashboardReports.id),
  metric: text("metric", { enum: dashboardMetrics }).notNull(),
  category: text("category").notNull().default(""),
  period: text("period").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  value: real("value").notNull(),
  precision: text("precision", { enum: ["reported", "chart_estimate", "modeled"] }).notNull().default("reported"),
  tone: text("tone", { enum: ["good", "medium", "attention"] }),
}, (table) => [
  primaryKey({ columns: [table.reportId, table.metric, table.category, table.period] }),
  check("dashboard_observations_metric", sql`${table.metric} in (${metricList(dashboardMetrics)})`),
  check("dashboard_observations_value", sql`typeof(${table.value}) in ('integer', 'real')`),
  check("dashboard_observations_percentage", sql`${table.metric} not in (${metricList(percentageMetrics)}) or ${table.value} between 0 and 100`),
  check("dashboard_observations_count", sql`${table.metric} not in (${metricList(countMetrics)}) or (${table.value} >= 0 and ${table.value} = cast(${table.value} as integer))`),
  check("dashboard_observations_satisfaction", sql`${table.metric} <> 'satisfaction' or ${table.value} between 0 and 5`),
  check("dashboard_observations_period", sql`${table.period} = '' or strftime('%Y-%m', ${table.period} || '-01') is ${table.period}`),
  check("dashboard_observations_precision", sql`${table.precision} in ('reported', 'chart_estimate', 'modeled')`),
  check("dashboard_observations_tone", sql`${table.tone} in ('good', 'medium', 'attention')`),
]);
