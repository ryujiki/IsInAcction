export type DepartmentKpi = {
  key: "readiness" | "adoption" | "integration";
  label: string;
  name: string;
  onTarget: number;
  watchGap: number;
};

export const adoptionKpi = { key: "adoption", label: "Nutzung", name: "KI-Nutzung", onTarget: 70, watchGap: 10 } satisfies DepartmentKpi;

export const departmentKpis: readonly DepartmentKpi[] = [
  { key: "readiness", label: "Grundlagen", name: "KI-Bereitschaft", onTarget: 80, watchGap: 10 },
  adoptionKpi,
  { key: "integration", label: "Einsatz", name: "Prozessintegration", onTarget: 30, watchGap: 10 },
];

type AdoptionCounts = { eligible: number; withAccess: number; active: number };
type MonthlyValue = { period: string; value: number };

export type DepartmentScores = {
  department: string;
  adoptionCounts?: AdoptionCounts;
  history?: Partial<Record<DepartmentKpi["key"], readonly MonthlyValue[]>>;
} & Record<DepartmentKpi["key"], number>;

export type DepartmentStatus = "on-target" | "watch" | "action-needed";

export const departmentReportPeriod = "2026-10";
const precedingDemoPeriods = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09"] as const;
const productionAdoption = { eligible: 35, withAccess: 23, active: 14 };
const productionAdoptionRate = productionAdoption.active / productionAdoption.eligible * 100;

function withDemoHistory(
  row: Omit<DepartmentScores, "history">,
  precedingValues: Record<DepartmentKpi["key"], readonly [number, number, number, number, number]>,
): DepartmentScores {
  const monthlyValues = (key: DepartmentKpi["key"]): MonthlyValue[] => [
    ...precedingDemoPeriods.map((period, index) => ({ period, value: precedingValues[key][index] })),
    { period: departmentReportPeriod, value: row[key] },
  ];

  return {
    ...row,
    history: {
      readiness: monthlyValues("readiness"),
      adoption: monthlyValues("adoption"),
      integration: monthlyValues("integration"),
    },
  };
}

export const exampleDepartmentScores: readonly DepartmentScores[] = [
  withDemoHistory({ department: "R&D", readiness: 82, adoption: 80, integration: 67 }, {
    readiness: [71, 74, 76, 79, 80],
    adoption: [49, 56, 64, 72, 77],
    integration: [33, 38, 46, 53, 61],
  }),
  withDemoHistory({ department: "Marketing", readiness: 78, adoption: 80, integration: 60 }, {
    readiness: [70, 72, 75, 76, 79],
    adoption: [45, 51, 61, 67, 75],
    integration: [24, 31, 39, 47, 54],
  }),
  withDemoHistory({ department: "Sales", readiness: 75, adoption: 68, integration: 50 }, {
    readiness: [68, 69, 72, 74, 76],
    adoption: [42, 48, 52, 59, 64],
    integration: [20, 25, 29, 36, 44],
  }),
  withDemoHistory({
    department: "Production",
    readiness: 69,
    adoption: productionAdoptionRate,
    integration: 20,
    adoptionCounts: productionAdoption,
  }, {
    readiness: [74, 75, 74, 72, 70],
    adoption: [58, 54, 50, 47, 45],
    integration: [24, 25, 24, 22, 21],
  }),
  withDemoHistory({ department: "Logistics", readiness: 71, adoption: 57, integration: 29 }, {
    readiness: [68, 64, 67, 67, 69],
    adoption: [49, 50, 55, 56, 60],
    integration: [17, 19, 22, 24, 27],
  }),
  withDemoHistory({ department: "Purchasing", readiness: 73, adoption: 72, integration: 40 }, {
    readiness: [65, 66, 68, 71, 71],
    adoption: [44, 50, 55, 63, 68],
    integration: [16, 21, 26, 31, 36],
  }),
];

export function getDepartmentStatus(value: number, kpi: Pick<DepartmentKpi, "onTarget" | "watchGap">): DepartmentStatus {
  if (value >= kpi.onTarget) return "on-target";
  if (value >= kpi.onTarget - kpi.watchGap) return "watch";
  return "action-needed";
}

function monthIndex(period: string) {
  const [year, month] = period.split("-").map(Number);
  return year * 12 + month;
}

function comparableHistory(history: readonly MonthlyValue[] = [], period: string, value: number) {
  const months = [...history].sort((a, b) => a.period.localeCompare(b.period));
  const latest = months.at(-1);
  if (latest?.period !== period || latest.value !== value) return [];

  let start = months.length - 1;
  while (start > 0 && monthIndex(months[start].period) - monthIndex(months[start - 1].period) === 1) {
    start--;
  }
  return months.slice(start);
}

export function getDepartmentAssessment(row: DepartmentScores, kpi: DepartmentKpi, period = departmentReportPeriod) {
  const value = row[kpi.key];
  const status = getDepartmentStatus(value, kpi);
  const history = comparableHistory(row.history?.[kpi.key], period, value);
  const previous = history.at(-2) ?? null;
  const criticalMonths = history.length - 1 - history.findLastIndex((month) => getDepartmentStatus(month.value, kpi) !== "action-needed");
  const belowTargetMonths = history.length - 1 - history.findLastIndex((month) => month.value >= kpi.onTarget);
  const lastNonDecline = history.findLastIndex((month, index) => index > 0 && month.value >= history[index - 1].value);
  const decliningMonths = Math.max(0, history.length - 1 - Math.max(0, lastNonDecline));

  let priority: 0 | 1 | 2 | 3 = 0;
  if (criticalMonths >= 3) priority = 3;
  else if (belowTargetMonths >= 2 || status === "action-needed") priority = 2;
  else if (status === "watch") priority = 1;

  return {
    value,
    status,
    deviation: value - kpi.onTarget,
    history,
    previous,
    lastChange: previous ? value - previous.value : null,
    totalChange: previous ? value - history[0].value : null,
    decliningMonths,
    belowTargetMonths,
    priority,
  };
}
