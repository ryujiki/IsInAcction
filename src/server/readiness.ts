import { and, asc, desc, eq, inArray, isNull, lte, max } from "drizzle-orm";
import { calculateReadinessScore, readinessDimensionIds, type ReadinessDimensionId, type ReadinessResponse } from "@/lib/readiness";
import { type Database } from "./db/database";
import { kpiDefinitions, kpiTargets, readinessAssessments } from "./db/schema";
import { getReadinessInsight } from "./readiness-insight";

export function getReadiness(db: Database): ReadinessResponse {
  const organizationReadiness = and(
    isNull(readinessAssessments.departmentId),
    inArray(readinessAssessments.kpiId, readinessDimensionIds),
  );

  const recentDates = db
    .selectDistinct({ assessedOn: readinessAssessments.assessedOn })
    .from(readinessAssessments)
    .where(organizationReadiness)
    .orderBy(desc(readinessAssessments.assessedOn))
    .limit(2)
    .as("recent_dates");

  const latestTargetDate = db
    .select({ effectiveFrom: max(kpiTargets.effectiveFrom) })
    .from(kpiTargets)
    .where(and(
      eq(kpiTargets.kpiId, readinessAssessments.kpiId),
      isNull(kpiTargets.departmentId),
      lte(kpiTargets.effectiveFrom, readinessAssessments.assessedOn),
    ));

  const rows = db
    .select({
      assessedOn: readinessAssessments.assessedOn,
      id: kpiDefinitions.id,
      name: kpiDefinitions.name,
      description: kpiDefinitions.description,
      calculation: kpiDefinitions.calculation,
      value: readinessAssessments.value,
      sourceType: readinessAssessments.sourceType,
      target: { value: kpiTargets.value, isSimulated: kpiTargets.isSimulated },
    })
    .from(readinessAssessments)
    .innerJoin(recentDates, eq(readinessAssessments.assessedOn, recentDates.assessedOn))
    .innerJoin(kpiDefinitions, eq(readinessAssessments.kpiId, kpiDefinitions.id))
    .leftJoin(kpiTargets, and(
      eq(kpiTargets.kpiId, readinessAssessments.kpiId),
      isNull(kpiTargets.departmentId),
      eq(kpiTargets.effectiveFrom, latestTargetDate),
    ))
    .where(organizationReadiness)
    .orderBy(desc(readinessAssessments.assessedOn), asc(kpiDefinitions.sortOrder), asc(kpiDefinitions.id))
    .all();

  const assessedOn = rows[0]?.assessedOn ?? null;
  const metrics = rows.filter((row) => row.assessedOn === assessedOn)
    .map(({ assessedOn: _assessedOn, id, ...metric }) => ({
      ...metric,
      id: id as ReadinessDimensionId,
      isSimulated: metric.sourceType === "simulated",
    }));
  const previous = rows.filter((row) => row.assessedOn !== assessedOn);
  const overallScore = calculateReadinessScore(metrics.map((metric) => metric.value));
  const previousScore = calculateReadinessScore(previous.map((metric) => metric.value));
  const change = overallScore === null || previousScore === null ? null : overallScore - previousScore;
  const firstSource = metrics[0]?.sourceType ?? null;
  const dataSource = metrics.some((metric) => metric.sourceType !== firstSource) ? "mixed" : firstSource;

  return {
    scope: "organization",
    assessedOn,
    overallScore,
    comparisonDate: change === null ? null : previous[0].assessedOn,
    changePercentagePoints: change,
    dataSource,
    isSimulated: metrics.some((metric) => metric.isSimulated || metric.target?.isSimulated) ||
      (change !== null && previous.some((metric) => metric.sourceType === "simulated")),
    insight: overallScore === null ? null : getReadinessInsight(metrics),
    metrics,
  };
}
