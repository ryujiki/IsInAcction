export const departmentCatalog = [
  { id: "rd", slug: "rd", name: "R&D" },
  { id: "marketing", slug: "marketing", name: "Marketing" },
  { id: "sales", slug: "sales", name: "Sales" },
  { id: "production", slug: "production", name: "Production" },
  { id: "logistics", slug: "logistics", name: "Logistics" },
  { id: "purchasing", slug: "purchasing", name: "Purchasing" },
  { id: "hr", slug: "hr", name: "HR" },
] as const;

export type Department = typeof departmentCatalog[number];
export type DepartmentId = Department["id"];
export const departmentPath = (department: Department) => `/departments/${department.slug}`;
export const scenarioReportId = (id: DepartmentId | "home") => "scenario-" + id;
export const marketingEngagementReferenceId = "marketing-engagement-reference";

export const percentageMetrics = [
  "usage", "software-share", "investment-share", "hours-share", "software-item-share",
  "investment-item-share", "tool-usage", "engagement-rate", "forecast-accuracy", "operating-target-rate",
] as const;
export const countMetrics = [
  "employees", "skill-count", "active-users", "rating-count", "tool-users", "license-seats",
  "content-interactions",
  "purchase-quantity", "units-produced", "faulty-units", "ai-operations", "ai-errors",
  "deliveries", "on-time-deliveries", "inventory-actual", "inventory-absolute-error",
] as const;
export const dashboardMetrics = [
  ...percentageMetrics, ...countMetrics, "satisfaction", "software-cost", "investment-cost",
  "hours-saved", "cycle-before", "cycle-with", "savings-total", "savings-monthly", "savings-yearly",
  "sales-revenue", "lead-response-time", "campaign-revenue", "purchase-price-with", "purchase-price-without",
  "screening-time", "posting-time", "hourly-labor-cost", "license-price", "software-amount",
  "investment-amount", "purchase-unit-with", "purchase-unit-without", "process-before-hours", "process-with-hours",
  "process-before-days", "process-with-days",
  "unit-defect-cost", "order-processing-hours", "transport-miles", "transport-mile-price", "transport-amount",
  "transport-mile-target", "unoptimized-miles", "linehaul-emission-factor",
] as const;

export type DashboardMetric = typeof dashboardMetrics[number];
export type MetricTone = "good" | "medium" | "attention";
export type Observation = {
  metric: DashboardMetric;
  category: string;
  period: string;
  value: number;
  precision: "reported" | "chart_estimate" | "modeled";
  tone: MetricTone | null;
};

export function getObservations(rows: readonly Observation[], metric: DashboardMetric) {
  return rows.filter((row) => row.metric === metric);
}

export function getObservation(rows: readonly Observation[], metric: DashboardMetric, category = "", period = "") {
  return rows.find((row) => row.metric === metric && row.category === category && row.period === period);
}

export function getValue(rows: readonly Observation[], metric: DashboardMetric, category = "", period = "") {
  return getObservation(rows, metric, category, period)?.value ?? null;
}

export function sumAvailable(values: readonly (number | null)[]): number | null {
  if (values.length === 0 || values.some((value) => value === null)) return null;
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

export function share(part: number | null, whole: number | null) {
  return part !== null && whole !== null && whole > 0 ? part / whole * 100 : null;
}

export function overviewDepartments(rows: readonly Observation[]) {
  return departmentCatalog.flatMap((department) => {
    const employees = getValue(rows, "employees", department.id);
    return employees === null ? [] : [{ department, employees, usage: getValue(rows, "usage", department.id) }];
  });
}

export function getOverviewWorkforce(rows: readonly Observation[]) {
  const teams = overviewDepartments(rows);
  const employees = sumAvailable(teams.map((team) => team.employees));
  const weightedUsage = sumAvailable(teams.map((team) => team.usage === null ? null : team.employees * team.usage));
  return { employees, usage: weightedUsage === null || !employees ? null : weightedUsage / employees };
}

export function getSkills(rows: readonly Observation[]) {
  const skills = getObservations(rows, "skill-count");
  const total = sumAvailable(skills.map((skill) => skill.value));
  return {
    total,
    categories: skills.map(({ category, value }) => ({ category, count: value, percent: share(value, total ?? 0) })),
  };
}

export function getPurchaseVariance(rows: readonly Observation[]) {
  const categories = new Set([
    ...getObservations(rows, "purchase-price-with").map((row) => row.category),
    ...getObservations(rows, "purchase-price-without").map((row) => row.category),
  ]);
  const amounts = [...categories].map((category) => ({
    category,
    withAi: getValue(rows, "purchase-price-with", category),
    withoutAi: getValue(rows, "purchase-price-without", category),
  }));
  return {
    amounts,
    withAi: sumAvailable(amounts.map((row) => row.withAi)),
    withoutAi: sumAvailable(amounts.map((row) => row.withoutAi)),
  };
}
