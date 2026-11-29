import { and, eq, sql } from "drizzle-orm";
import { departmentCatalog, scenarioReportId, type DashboardMetric, type DepartmentId } from "../src/lib/dashboard";
import type { Database } from "../src/server/db/database";
import { dashboardObservations, dashboardReports, departments } from "../src/server/db/schema";

type Fact = Omit<typeof dashboardObservations.$inferInsert, "reportId">;
type Amount = readonly [label: string, value: number];
type Process = readonly [label: string, before: number, withAi: number];

const asOf = "2026-11";
const sourceLabel = "NuTeX planning scenario";
const months = ["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", asOf];
const checkpoints = ["2025-12", "2026-02", "2026-05", "2026-08", asOf];
const skills = ["Basic skills", "Working skills", "Expert skills", "No skills"] as const;
const ratingLevels = ["1", "2", "3", "4", "5"] as const;
const chatgpt = "ChatGPT Business";
const copilot = "Microsoft 365 Copilot";
const marketingDescriptionDe = "Stärkt die Marke und fördert die Nachfrage durch Branchenkampagnen, Produktinformationen und Marktanalysen.";

function entries(metric: DashboardMetric, amounts: readonly Amount[], period = ""): Fact[] {
  return amounts.map(([category, value], sortOrder) => ({ metric, category, value, period, sortOrder }));
}

function series(metric: DashboardMetric, values: readonly number[], dates = months, category = ""): Fact[] {
  if (values.length !== dates.length) throw new Error("A scenario series requires one period per value for " + metric);
  return values.map((value, index) => ({ metric, category, value, period: dates[index] }));
}

function processTimes(unit: "hours" | "days", processes: readonly Process[]): Fact[] {
  return [
    ...entries(`process-before-${unit}`, processes.map(([label, before]) => [label, before])),
    ...entries(`process-with-${unit}`, processes.map(([label, , withAi]) => [label, withAi])),
  ];
}

type Team = {
  id: DepartmentId;
  head: string;
  description: readonly [en: string, de: string];
  employees: number;
  activeUsers: number;
  skills: readonly [basic: number, working: number, expert: number, none: number];
  ratings: readonly [one: number, two: number, three: number, four: number, five: number];
  cycleDays: readonly [before: number, withAi: number];
  laborCost: number;
  hours: number | readonly number[];
  chatgpt: readonly [users: number, seats: number];
  copilot: readonly [users: number, seats: number];
  otherUsers: readonly Amount[];
  software: readonly Amount[];
  investments: readonly Amount[];
  facts?: readonly Fact[];
};

const procurement = [
  ["Raw materials (textile)", 86000, 6.24, 6.40],
  ["Auxiliary materials", 18000, 3.10, 3.20],
  ["Packaging & supplies", 25000, 1.10, 1.14],
  ["Other procurement", 450, 74.40, 76],
] as const;

// Dedicated line-haul miles, separately invoiced final-mile services, warehouse energy,
// handling, and customs or insurance. All amounts are USD per month.
const transportMonths = [
  [46000, 12400, 5000, 12800, 4100],
  [44500, 11900, 5100, 12500, 4000],
  [43400, 12100, 4800, 12600, 4000],
  [44000, 12500, 4900, 12800, 4100],
  [42500, 12200, 4750, 12500, 4000],
  [42100, 11800, 4650, 12500, 3900],
  [41500, 11900, 4600, 12400, 3850],
  [41900, 12000, 4600, 12500, 3900],
  [41300, 11600, 4700, 12500, 3950],
  [40500, 11700, 4550, 12100, 3900],
  [41100, 11500, 4650, 12200, 3900],
  [41000, 11400, 4700, 12300, 3900],
] as const;

// Keep HR at 30 and allocate the other 270 employees in proportion to the Home reference.
// Claude's 150 modeled users are allocated at roughly half of each team, in whole people.
const teams: readonly Team[] = [
  {
    id: "rd", head: "Dr. Laura Bennett", employees: 36, activeUsers: 31, skills: [13, 14, 7, 2], ratings: [0, 1, 2, 9, 15],
    description: [
      "Develops textiles, fibers and coatings for apparel, marine and automotive applications. The team handles laboratory tests, material formulation and prototyping.",
      "Entwickelt Textilien, Fasern und Beschichtungen für Bekleidung, Schifffahrt und Fahrzeuge. Das Team übernimmt Laborprüfungen, Materialentwicklung und Prototypenbau.",
    ],
    cycleDays: [16, 10], laborCost: 55, hours: [14, 12, 17, 21, 24, 26, 31, 29, 27, 36, 41, 45],
    chatgpt: [22, 25], copilot: [12, 14], otherUsers: [["Adobe Firefly", 5], ["Claude", 18], ["Runway", 1], ["Jasper", 0]],
    software: [["Adobe Firefly", 90], ["Token / API usage", 108], ["Other approved tools", 52]],
    investments: [["AI workstations", 6000], ["Setup and integration", 4800], ["Lab camera and imaging", 4500], ["Server and storage allocation", 3600], ["Training and peripherals", 2100]],
    facts: [
      ...processTimes("days", [["Material formulation", 16, 10], ["Literature research", 8, 3], ["Lab evaluation", 12, 7]]),
      ...series("ai-operations", [310, 337, 350, 360, 378, 400, 420, 440, 453, 470, 488, 500]),
      ...series("ai-errors", [9, 9, 10, 9, 10, 9, 8, 8, 7, 6, 6, 4]),
    ],
  },
  {
    id: "marketing", head: "Emily Rogers", employees: 27, activeUsers: 19, skills: [9, 11, 4, 3], ratings: [0, 1, 1, 3, 13],
    description: [
      "Builds brand awareness and generates demand through industry campaigns, product content and market analysis.",
      marketingDescriptionDe,
    ],
    cycleDays: [8, 5], laborCost: 46, hours: 120, chatgpt: [13, 19], copilot: [6, 10],
    otherUsers: [["Adobe Firefly", 10], ["Claude", 14], ["Jasper", 1], ["Runway", 1]],
    software: [["Adobe Firefly", 270], ["Campaign automation add-on", 160], ["Other approved tools", 70]],
    investments: [["Content AI setup", 4200], ["Campaign automation", 3300], ["Analytics integration", 2800], ["Training and rollout", 2100], ["Configuration and testing", 1600]],
    facts: [
      ...entries("campaign-revenue", [["With AI", 315500], ["Without AI", 299800]]),
      ...series("campaign-revenue", [535000, 500000, 510000, 545000, 560000, 575000, 560000, 530000, 505000, 590000, 600000, 610000])
        .map((point): Fact => ({ ...point, precision: point.period === asOf ? "modeled" : "chart_estimate" })),
    ],
  },
  {
    id: "sales", head: "Michael Carter", employees: 41, activeUsers: 31, skills: [18, 15, 4, 4], ratings: [1, 1, 3, 9, 12],
    description: [
      "Manages leads, quotations and customer relationships for NuTeX's technical textile products.",
      "Betreut Anfragen, Angebote und Kundenbeziehungen für die technischen Textilien von NuTeX.",
    ],
    cycleDays: [12, 6], laborCost: 48, hours: 55, chatgpt: [20, 24], copilot: [16, 19],
    otherUsers: [["Salesforce AI", 9], ["Claude", 21], ["Jasper", 1], ["Runway", 0]],
    software: [["Salesforce AI", 180], ["Sales enablement add-on", 60], ["Other approved tools", 50]],
    investments: [["CRM AI integration", 6400], ["Sales workflow setup", 3800], ["Data and analytics infrastructure", 3000], ["Training and rollout", 2200], ["Configuration and testing", 1400]],
    facts: [
      ...series("sales-revenue", [1980000, 2020000, 2100000, 2060000, 2160000, 2120000, 2180000, 2150000, 2220000, 2250000, 2370000, 2400000]),
      ...series("lead-response-time", [8, 7.1, 6.4, 5.6, 5, 4.5, 4.1, 3.8, 3.5, 3.2, 3, 2.8]),
    ],
  },
  {
    id: "production", head: "Sarah Collins", employees: 99, activeUsers: 54, skills: [50, 22, 5, 22], ratings: [1, 3, 6, 19, 14],
    description: [
      "Oversees textile manufacturing, quality inspection, line setup, packaging and production optimization.",
      "Verantwortet Textilfertigung, Qualitätsprüfung, Einrichtung der Linien, Verpackung und Prozessoptimierung.",
    ],
    cycleDays: [21, 12], laborCost: 35, hours: 140, chatgpt: [14, 16], copilot: [22, 25],
    otherUsers: [["Production assistant", 25], ["Claude", 49], ["Jasper", 0], ["Runway", 0]],
    software: [["Computer vision platform", 390], ["Production analytics", 140], ["Token / API usage", 90]],
    investments: [["Vision cameras and sensors", 14400], ["Line systems integration", 13200], ["Edge computers and workstations", 7000], ["Server and data infrastructure", 5400], ["Setup and training", 4000]],
    facts: [
      ...processTimes("hours", [["Quality inspection", 14, 8], ["Line setup", 10, 6], ["Fault diagnosis", 8, 4]]),
      { metric: "unit-defect-cost", value: 12 },
      ...series("units-produced", [24500, 24800, 25600, 25300, 26000, 26350, 26700, 27100, 25500, 27300, 28100, 28500]),
      ...series("faulty-units", [1078, 1071, 1101, 980, 910, 896, 801, 759, 740, 655, 590, 513]),
      ...series("ai-operations", [3550, 3620, 3740, 3920, 4070, 4180, 4300, 4400, 4570, 4700, 4820, 5000]),
      ...series("ai-errors", [153, 147, 139, 149, 124, 120, 112, 112, 94, 87, 79, 70]),
    ],
  },
  {
    id: "logistics", head: "Daniel Weber", employees: 40, activeUsers: 28, skills: [19, 11, 4, 6], ratings: [0, 1, 2, 8, 12],
    description: [
      "Coordinates freight, warehousing and distribution to keep shipments reliable and control transport costs.",
      "Koordiniert Transporte, Lagerung und Auslieferung, damit Sendungen zuverlässig ankommen und die Logistikkosten planbar bleiben.",
    ],
    cycleDays: [12, 7], laborCost: 39, hours: 65, chatgpt: [11, 13], copilot: [10, 12],
    otherUsers: [["Dispatch assistant", 12], ["Claude", 20], ["Jasper", 0], ["Runway", 0]],
    software: [["Routing and dispatch add-on", 145], ["Warehouse analytics", 65], ["Token / API usage", 50]],
    investments: [["Routing and dispatch integration", 6400], ["Warehouse system connector", 3800], ["Data and testing", 2800], ["Training and rollout", 2400], ["Handheld devices", 1800]],
    facts: [
      { metric: "transport-mile-price", value: 2.55 },
      { metric: "linehaul-emission-factor", value: 1.298 },
      { metric: "transport-mile-target", value: 37500 },
      { metric: "unoptimized-miles", value: 45000, period: asOf },
      ...transportMonths.flatMap(([miles, lastMile, energy, handling, other], index): Fact[] => [
        { metric: "transport-miles", value: miles, period: months[index] },
        ...entries("transport-amount", [
          ["Last-mile delivery", lastMile], ["Warehouse energy", energy],
          ["Warehousing and handling", handling], ["Customs, insurance and other costs", other],
        ], months[index]),
      ]),
      ...series("order-processing-hours", [8.2, 8, 7.4, 6.9, 6.2, 5.6, 5.2, 5.3, 4.9, 4.5, 4.2, 4]),
      ...series("deliveries", [1300, 1390], [months[0], asOf]),
      ...series("on-time-deliveries", [1170, 1334], [months[0], asOf]),
      ...series("inventory-actual", [24000, 28500], [months[0], asOf]),
      ...series("inventory-absolute-error", [5200, 2750], [months[0], asOf]),
      ...entries("operating-target-rate", [["On-Time Delivery", 98], ["Inventory Forecast Accuracy", 95]]),
    ],
  },
  {
    id: "purchasing", head: "James Mitchell", employees: 27, activeUsers: 19, skills: [12, 10, 3, 2], ratings: [0, 1, 2, 6, 6],
    description: [
      "Manages supplier sourcing, price comparisons and purchasing plans for raw materials and indirect supplies.",
      "Verantwortet Lieferantenauswahl, Preisvergleiche und die Beschaffungsplanung für Rohstoffe und Betriebsbedarf.",
    ],
    cycleDays: [10, 6], laborCost: 44, hours: 40, chatgpt: [11, 14], copilot: [8, 11],
    otherUsers: [["SAP Joule", 8], ["Claude", 13], ["Jasper", 1], ["Runway", 0]],
    software: [["SAP Joule", 95], ["Spend analysis add-on", 60], ["Token / API usage", 45]],
    investments: [["Supplier data integration", 4000], ["Purchasing workflow setup", 3100], ["Analytics integration", 2600], ["Training and rollout", 1900], ["Configuration and testing", 1400]],
    facts: [
      ...entries("purchase-quantity", procurement.map(([label, quantity]) => [label, quantity])),
      ...entries("purchase-unit-with", procurement.map(([label, , withAi]) => [label, withAi])),
      ...entries("purchase-unit-without", procurement.map(([label, , , withoutAi]) => [label, withoutAi])),
      ...series("forecast-accuracy", [82, 85, 87, 90, 92], checkpoints),
    ],
  },
  {
    id: "hr", head: "Emma Richardson", employees: 30, activeUsers: 18, skills: [13, 10, 2, 5], ratings: [0, 0, 3, 5, 8],
    description: [
      "Handles recruiting, people operations, staff onboarding and internal training. AI assists with drafting and administrative work.",
      "Betreut Recruiting, Personalverwaltung, Einarbeitung und interne Schulungen. KI unterstützt bei Textentwürfen und Verwaltungsaufgaben.",
    ],
    cycleDays: [14, 10], laborCost: 38, hours: 46, chatgpt: [10, 11], copilot: [7, 8],
    otherUsers: [["ATS AI assistant", 8], ["Claude", 15], ["Jasper", 1], ["Runway", 0]],
    software: [["ATS AI assistant", 125], ["Job posting add-on", 60], ["Other approved tools", 55]],
    investments: [["ATS integration", 4200], ["HR workflow setup", 2500], ["Data and testing", 1800], ["Training and rollout", 1600], ["Configuration and testing", 1000]],
    facts: [
      ...series("screening-time", [7.6, 6.8, 5.9, 4.6, 3.2], checkpoints),
      ...series("posting-time", [4.8, 3.9, 2.8, 2, 1.4], checkpoints),
    ],
  },
];

function teamFacts(team: Team): Fact[] {
  return [
    { metric: "employees", value: team.employees },
    { metric: "active-users", value: team.activeUsers },
    { metric: "cycle-before", value: team.cycleDays[0] },
    { metric: "cycle-with", value: team.cycleDays[1] },
    { metric: "hourly-labor-cost", value: team.laborCost },
    ...entries("skill-count", skills.map((label, index) => [label, team.skills[index]])),
    ...entries("rating-count", ratingLevels.map((label, index) => [label, team.ratings[index]])),
    ...entries("tool-users", [[chatgpt, team.chatgpt[0]], [copilot, team.copilot[0]], ...team.otherUsers]),
    ...entries("license-seats", [[chatgpt, team.chatgpt[1]], [copilot, team.copilot[1]]]),
    ...entries("license-price", [[chatgpt, 20], [copilot, 30]]),
    ...entries("software-amount", team.software),
    ...entries("investment-amount", team.investments),
    ...series("hours-saved", typeof team.hours === "number" ? [team.hours] : team.hours, typeof team.hours === "number" ? [asOf] : months),
    ...(team.facts ?? []),
  ];
}

export function seedDashboardScenario(db: Database) {
  db.transaction((tx) => {
    tx.insert(departments).values(departmentCatalog.map(({ id, name }) => ({ id, name, isSimulated: true }))).onConflictDoNothing().run();
    tx.insert(dashboardReports).values({ id: scenarioReportId("home"), asOf, sourceLabel, sourceType: "scenario" })
      .onConflictDoNothing().run();

    tx.update(dashboardReports).set({ descriptionDe: marketingDescriptionDe }).where(and(
      eq(dashboardReports.id, scenarioReportId("marketing")),
      eq(dashboardReports.sourceType, "scenario"),
      eq(dashboardReports.descriptionDe, "Stärkt die Marke und gewinnt Nachfrage durch Branchenkampagnen, Produktinhalte und Marktanalysen."),
    )).run();

    for (const team of teams) {
      const reportId = scenarioReportId(team.id);
      tx.insert(dashboardReports).values({
        id: reportId, departmentId: team.id, asOf, sourceLabel, sourceType: "scenario", departmentHead: team.head,
        description: team.description[0], descriptionDe: team.description[1],
      }).onConflictDoNothing().run();
      tx.insert(dashboardObservations).values(teamFacts(team).map((fact) => ({
        ...fact, reportId, precision: fact.precision ?? "modeled",
      }))).onConflictDoUpdate({
        target: [dashboardObservations.reportId, dashboardObservations.metric, dashboardObservations.category, dashboardObservations.period],
        set: { value: sql`excluded.value`, sortOrder: sql`excluded.sort_order` },
        setWhere: eq(dashboardObservations.precision, "modeled"),
      }).run();
    }
  });
}
