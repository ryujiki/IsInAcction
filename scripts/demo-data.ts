import { and, eq, isNull, ne, sql } from "drizzle-orm";
import type { ReadinessDimensionId } from "../src/lib/readiness";
import { type Database } from "../src/server/db/database";
import { departments, kpiDefinitions, kpiTargets, readinessAssessments } from "../src/server/db/schema";

const previousDate = "2026-10-01";
const assessmentDate = "2026-11-01";

const demoDepartments = [
  { id: "rd", name: "R&D" },
  { id: "marketing", name: "Marketing" },
  { id: "sales", name: "Sales" },
  { id: "production", name: "Production" },
  { id: "logistics", name: "Logistics" },
  { id: "purchasing", name: "Purchasing" },
];

const demoMetrics = [
  {
    id: "business-value",
    name: "Nutzen & Anwendungsfälle (Value)",
    description: "Haben wir klare und wertvolle Einsatzbereiche für KI?",
    calculation: "Assessment of expected business value and identified AI use cases on a 0–100 scale.",
    current: 78,
    previous: 74,
    target: 85,
  },
  {
    id: "data-availability",
    name: "Daten (Data)",
    description: "Stehen qualitativ gute und nutzbare Daten zur Verfügung?",
    calculation: "Assessment of data availability, quality and usability on a 0–100 scale.",
    current: 72,
    previous: 68,
    target: 80,
  },
  {
    id: "technology-readiness",
    name: "Technik (Technology)",
    description: "Sind unsere Systeme und Tools für KI geeignet?",
    calculation: "Assessment of system and tool suitability for AI on a 0–100 scale.",
    current: 76,
    previous: 72,
    target: 85,
  },
  {
    id: "people-skills",
    name: "Menschen & Fähigkeiten (People & Skills)",
    description: "Haben unsere Teams das nötige Wissen und die Fähigkeiten im Umgang mit KI?",
    calculation: "Assessment of AI knowledge and practical capabilities on a 0–100 scale.",
    current: 70,
    previous: 66,
    target: 80,
  },
] satisfies {
  id: ReadinessDimensionId;
  name: string;
  description: string;
  calculation: string;
  current: number;
  previous: number;
  target: number;
}[];

export function seedDemoData(db: Database) {
  db.transaction((tx) => {
    tx.insert(departments).values(demoDepartments.map((department) => ({
      ...department,
      isSimulated: true,
    }))).onConflictDoNothing({ target: departments.id }).run();

    tx.insert(kpiDefinitions).values(demoMetrics.map(({ id, name, description, calculation }, sortOrder) => ({
      id,
      name,
      description,
      calculation,
      sortOrder,
      unit: "score_100",
      area: "readiness",
    }))).onConflictDoUpdate({
      target: kpiDefinitions.id,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        calculation: sql`excluded.calculation`,
        sortOrder: sql`excluded.sort_order`,
        unit: sql`excluded.unit`,
      },
    }).run();

    tx.insert(readinessAssessments).values(demoMetrics.flatMap(({ id, current, previous }) => [
      { kpiId: id, assessedOn: assessmentDate, value: current, sourceType: "simulated" as const },
      { kpiId: id, assessedOn: previousDate, value: previous, sourceType: "simulated" as const },
    ])).onConflictDoUpdate({
      target: [readinessAssessments.assessedOn, readinessAssessments.kpiId],
      targetWhere: isNull(readinessAssessments.departmentId),
      set: { value: sql`excluded.value` },
      setWhere: and(eq(readinessAssessments.sourceType, "simulated"), ne(readinessAssessments.value, sql`excluded.value`)),
    }).run();

    tx.insert(kpiTargets).values(demoMetrics.map(({ id, target }) => ({
      kpiId: id,
      effectiveFrom: previousDate,
      value: target,
      isSimulated: true,
    }))).onConflictDoUpdate({
      target: [kpiTargets.kpiId, kpiTargets.effectiveFrom],
      targetWhere: isNull(kpiTargets.departmentId),
      set: { value: sql`excluded.value` },
      setWhere: eq(kpiTargets.isSimulated, true),
    }).run();
  });
}
