import { expect, test } from "vitest";
import type { ReadinessDimensionId, ReadinessMetric } from "@/lib/readiness";
import { getReadinessInsight } from "@/server/readiness-insight";

function metric(id: ReadinessDimensionId, name: string, value: number, target?: number): ReadinessMetric {
  return {
    id,
    name,
    value,
    description: "Test dimension",
    calculation: "Assessment score",
    sourceType: "simulated",
    isSimulated: true,
    target: target === undefined ? null : { value: target, isSimulated: true },
  };
}

test("chooses the lowest score and describes its target gap", () => {
  const insight = getReadinessInsight([
    metric("data-availability", "Daten", 72, 80),
    metric("people-skills", "Menschen & Fähigkeiten", 70, 80),
  ]);

  expect(insight?.dimensionId).toBe("people-skills");
  expect(insight?.summary).toContain("fehlen 10 Punkte");
  expect(insight?.recommendation).toContain("KI-Schulungen");
});

test("breaks a tie in dashboard order and supports missing or met targets", () => {
  const value = metric("business-value", "Nutzen & Anwendungsfälle", 80);
  const data = metric("data-availability", "Daten", 80, 80);

  expect(getReadinessInsight([value, data])).toMatchObject({
    dimensionId: "business-value",
    summary: "Am niedrigsten bewertet ist „Nutzen & Anwendungsfälle“ mit 80 von 100 Punkten.",
  });
  expect(getReadinessInsight([data])?.summary).toContain("Zielwert ist erreicht");
  expect(getReadinessInsight([])).toBeNull();
});
