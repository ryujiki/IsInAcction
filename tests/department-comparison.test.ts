import { expect, test } from "vitest";
import { departmentKpis, exampleDepartmentScores, getDepartmentAssessment, getDepartmentStatus, type DepartmentScores } from "@/lib/department-comparison";

const [readiness, adoption, integration] = departmentKpis;

test.each([
  { kpi: readiness, values: [69.99, 70, 79.99, 80] },
  { kpi: adoption, values: [59.99, 60, 69.99, 70] },
  { kpi: integration, values: [19.99, 20, 29.99, 30] },
])("uses the exact prototype thresholds for $kpi.key", ({ kpi, values }) => {
  expect(values.map((value) => getDepartmentStatus(value, kpi))).toEqual([
    "action-needed", "watch", "watch", "on-target",
  ]);
});

test("uses the configured target and yellow-band width", () => {
  const adjusted = { onTarget: 75, watchGap: 5 };
  expect(getDepartmentStatus(69.99, adjusted)).toBe("action-needed");
  expect(getDepartmentStatus(70, adjusted)).toBe("watch");
  expect(getDepartmentStatus(75, adjusted)).toBe("on-target");
});

test("shows the reported 40 percent adoption share for Production", () => {
  expect(exampleDepartmentScores.find(({ department }) => department === "Production")).toMatchObject({
    adoption: 40, adoptionCounts: { eligible: 35, withAccess: 23, active: 14 },
  });
});

test("derives the recent and overall decline from the Production series", () => {
  const production = exampleDepartmentScores.find(({ department }) => department === "Production")!;
  const assessment = getDepartmentAssessment(production, adoption);
  expect(assessment).toMatchObject({
    value: 40, deviation: -30, lastChange: -5, totalChange: -18, decliningMonths: 5, belowTargetMonths: 6, priority: 3,
  });
  expect(assessment.history.map(({ value }) => value)).toEqual([58, 54, 50, 47, 45, 40]);
});

test("provides six comparable demo months for every heatmap cell ending at the displayed value", () => {
  const expectedScores = [[82, 80, 67], [78, 80, 60], [75, 68, 50], [69, 40, 20], [71, 57, 29], [73, 72, 40]];
  expect(exampleDepartmentScores).toHaveLength(expectedScores.length);

  for (const [rowIndex, department] of exampleDepartmentScores.entries()) {
    for (const [columnIndex, kpi] of departmentKpis.entries()) {
      const assessment = getDepartmentAssessment(department, kpi);
      expect(assessment.history.map(({ period }) => period)).toEqual([
        "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10",
      ]);
      expect(assessment.history.at(-1)?.value).toBe(expectedScores[rowIndex][columnIndex]);
    }
  }
});

test("reports the current status for a cell without monthly measurements", () => {
  const logistics: DepartmentScores = { department: "Logistics", readiness: 71, adoption: 57, integration: 29 };
  expect(getDepartmentAssessment(logistics, adoption)).toMatchObject({
    value: 57, status: "action-needed", history: [], lastChange: null, totalChange: null, decliningMonths: 0, priority: 2,
  });
});

test("limits comparisons and duration to the contiguous months ending at the displayed value", () => {
  const sample: DepartmentScores = {
    department: "Production", readiness: 69, adoption: 40, integration: 20,
    history: { adoption: [
      { period: "2026-07", value: 53 },
      { period: "2026-09", value: 45 },
      { period: "2026-10", value: 40 },
    ] },
  };
  expect(getDepartmentAssessment(sample, adoption)).toMatchObject({ lastChange: -5, totalChange: -5, belowTargetMonths: 2, priority: 2 });
  expect(getDepartmentAssessment({ ...sample, adoption: 41 }, adoption)).toMatchObject({ history: [], lastChange: null });
  expect(getDepartmentAssessment(sample, adoption, "2026-11")).toMatchObject({ history: [], lastChange: null });
});

test("resets the current risk when a recovering measure reaches its target", () => {
  const sample: DepartmentScores = {
    department: "Production", readiness: 69, adoption: 75, integration: 20,
    history: { adoption: [
      { period: "2026-08", value: 55 },
      { period: "2026-09", value: 58 },
      { period: "2026-10", value: 75 },
    ] },
  };
  expect(getDepartmentAssessment(sample, adoption)).toMatchObject({ status: "on-target", lastChange: 17, belowTargetMonths: 0, priority: 0 });
});
