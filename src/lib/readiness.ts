export const readinessDimensionIds = [
  "business-value",
  "data-availability",
  "technology-readiness",
  "people-skills",
] as const;

export type ReadinessDimensionId = (typeof readinessDimensionIds)[number];
export type ReadinessSourceType = "simulated" | "operational";

export type ReadinessMetric = {
  id: ReadinessDimensionId;
  name: string;
  description: string;
  calculation: string;
  value: number;
  sourceType: ReadinessSourceType;
  isSimulated: boolean;
  target: { value: number; isSimulated: boolean } | null;
};

export type ReadinessInsight = {
  dimensionId: ReadinessDimensionId;
  summary: string;
  recommendation: string;
};

export type ReadinessResponse = {
  scope: "organization";
  assessedOn: string | null;
  overallScore: number | null;
  comparisonDate: string | null;
  changePercentagePoints: number | null;
  dataSource: ReadinessSourceType | "mixed" | null;
  isSimulated: boolean;
  insight: ReadinessInsight | null;
  metrics: ReadinessMetric[];
};

/** Round the equally weighted mean of the four readiness dimensions to a whole point. */
export function calculateReadinessScore(values: readonly number[]): number | null {
  if (values.length !== readinessDimensionIds.length) return null;

  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}
