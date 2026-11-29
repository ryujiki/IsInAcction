import { departmentCatalog, marketingEngagementReferenceId, type DashboardMetric, type MetricTone } from "../src/lib/dashboard";
import type { Database } from "../src/server/db/database";
import { dashboardObservations, dashboardReports, departments } from "../src/server/db/schema";

type Reading = Omit<typeof dashboardObservations.$inferInsert, "reportId">;
type LineItem = readonly [name: string, value: number];
type MonthReading = readonly [period: string, value: number, precision?: Reading["precision"]];

function breakdown(metric: DashboardMetric, rows: readonly LineItem[]): Reading[] {
  return rows.map(([category, value], sortOrder) => ({ metric, category, value, sortOrder }));
}

function trend(metric: DashboardMetric, rows: readonly MonthReading[], category = ""): Reading[] {
  return rows.map(([period, value, precision = "chart_estimate"]) => ({ metric, category, period, value, precision }));
}

// The home and department screenshots disagree on coverage, counts, and costs.
// Keep each supplied report intact and calculate only within the same report.
const homeDepartments = [
  { id: "rd", employees: 40, percentages: [85, 21, 10, 11], tones: ["good", "good", "medium", "medium"], cycle: [16, 10] },
  { id: "marketing", employees: 30, percentages: [83, 15, 6, 8], tones: ["good", "medium", "medium", "medium"], cycle: [8, 5] },
  { id: "sales", employees: 45, percentages: [76, 18, 13, 14], tones: ["medium", "medium", "good", "good"], cycle: [12, 6] },
  { id: "production", employees: 110, percentages: [55, 26, 45, 41], tones: ["attention", "attention", "attention", "attention"], cycle: [21, 12] },
  { id: "logistics", employees: 45, percentages: [71, 11, 21, 19], tones: ["medium", "good", "medium", "medium"], cycle: [12, 7] },
  { id: "purchasing", employees: 30, percentages: [53, 9, 4, 7], tones: ["attention", "good", "good", "medium"], cycle: [10, 6] },
] as const satisfies readonly {
  id: string;
  employees: number;
  percentages: readonly [number, number, number, number];
  tones: readonly [MetricTone, MetricTone, MetricTone, MetricTone];
  cycle: readonly [number, number];
}[];

const shareMetrics = ["usage", "software-share", "investment-share", "hours-share"] as const;
const home: Reading[] = [
  ...homeDepartments.flatMap(({ id, employees, percentages, tones, cycle }): Reading[] => [
    { metric: "employees", category: id, value: employees },
    ...shareMetrics.map((metric, index) => ({ metric, category: id, value: percentages[index], tone: tones[index] })),
    { metric: "cycle-before", category: id, value: cycle[0] },
    { metric: "cycle-with", category: id, value: cycle[1] },
  ]),
  { metric: "software-cost", value: 8280 },
  { metric: "investment-cost", value: 286000 },
  { metric: "hours-saved", value: 399 },
  { metric: "satisfaction", value: 4.5 },
  ...breakdown("skill-count", [["Basic skills", 138], ["Working skills", 81], ["Expert skills", 27], ["No skills", 54]]),
  ...breakdown("tool-usage", [
    ["Microsoft Copilot", 57], ["ChatGPT Enterprise", 49], ["Adobe Firefly", 25],
    ["Claude", 6], ["Jasper", 4], ["Runway", 2],
  ]),
];

const marketing: Reading[] = [
  { metric: "employees", value: 38 },
  { metric: "usage", value: 72 },
  { metric: "satisfaction", value: 4.6 },
  { metric: "hours-saved", value: 120 },
  { metric: "savings-monthly", value: 48000 },
  { metric: "software-cost", value: 1460 },
  { metric: "investment-cost", value: 120000 },
  ...breakdown("skill-count", [
    ["Content creation & editing", 15], ["Campaign & channel optimization", 11],
    ["Data analysis & insights", 8], ["No AI skills", 4],
  ]),
  ...breakdown("software-item-share", [
    ["ChatGPT Enterprise", 38], ["Adobe Firefly", 24], ["Marketing automation", 18],
    ["Analytics & optimization", 12], ["Other approved tools", 8],
  ]),
  ...breakdown("investment-item-share", [
    ["Content AI setup", 36], ["Campaign automation", 28], ["Data & analytics infrastructure", 20],
    ["Training & enablement", 10], ["Other (licenses, integration)", 6],
  ]),
  ...breakdown("tool-usage", [
    ["ChatGPT Enterprise", 63], ["Adobe Firefly", 52], ["Microsoft Copilot", 37],
    ["Claude", 5], ["Jasper", 4], ["Runway", 3],
  ]),
  ...breakdown("campaign-revenue", [["With AI", 400000], ["Without AI", 250000]]),
  ...trend("engagement-rate", [["2025-12", 4.6], ["2026-02", 6], ["2026-05", 7.1], ["2026-08", 8.2], ["2026-11", 9.1]], "With AI"),
  ...trend("engagement-rate", [["2025-12", 2.3], ["2026-02", 3], ["2026-05", 3.7], ["2026-08", 4.3], ["2026-11", 4.9]], "Without AI"),
];

const sales: Reading[] = [
  { metric: "employees", value: 45 },
  { metric: "usage", value: 76 },
  { metric: "savings-total", value: 286000 },
  { metric: "software-cost", value: 1980 },
  { metric: "investment-cost", value: 178000 },
  ...breakdown("skill-count", [
    ["Sales AI skills (e.g., lead scoring, outreach)", 17], ["Communication & content (e.g., emails, proposals)", 14],
    ["Data & customer insights (e.g., CRM analysis)", 9], ["No AI skills", 5],
  ]),
  ...breakdown("software-item-share", [
    ["ChatGPT Enterprise", 46], ["Microsoft Copilot", 27], ["Salesforce AI", 15],
    ["Adobe Firefly", 7], ["Other approved tools", 5],
  ]),
  ...breakdown("investment-item-share", [
    ["CRM AI integration", 34], ["Sales automation setup", 26], ["Data & analytics infrastructure", 20],
    ["Training & enablement", 12], ["Other (licenses, configuration)", 8],
  ]),
  ...breakdown("tool-usage", [
    ["ChatGPT Enterprise", 61], ["Microsoft Copilot", 48], ["Salesforce AI", 36],
    ["Claude", 5], ["Jasper", 3], ["Runway", 2],
  ]),
  ...trend("sales-revenue", [["2025-12", 700000], ["2026-05", 1600000], ["2026-11", 2400000, "reported"]]),
  ...trend("lead-response-time", [["2025-12", 8], ["2026-05", 3.3], ["2026-11", 2.8, "reported"]]),
];

const purchasing: Reading[] = [
  { metric: "employees", value: 32 },
  { metric: "usage", value: 68 },
  { metric: "savings-monthly", value: 215000 },
  { metric: "software-cost", value: 1620 },
  { metric: "investment-cost", value: 132000 },
  ...breakdown("skill-count", [
    ["Supplier & price analysis", 13], ["Demand & inventory planning", 9],
    ["Contract & risk analysis", 7], ["No AI skills", 3],
  ]),
  ...breakdown("software-item-share", [
    ["ChatGPT Enterprise", 40], ["Microsoft Copilot", 27], ["SAP / Procurement AI", 18],
    ["Analytics & optimization", 10], ["Other approved tools", 5],
  ]),
  ...breakdown("investment-item-share", [
    ["Supplier data integration", 36], ["Procurement automation setup", 24], ["Data & analytics infrastructure", 20],
    ["Training & enablement", 12], ["Other (licenses, configuration)", 8],
  ]),
  ...breakdown("tool-usage", [
    ["ChatGPT Enterprise", 62], ["Microsoft Copilot", 51], ["SAP Joule", 34],
    ["Claude", 6], ["Jasper", 4], ["Runway", 2],
  ]),
  ...breakdown("purchase-price-with", [
    ["Raw materials (textile)", 1200000], ["Auxiliary materials", 480000],
    ["Packaging & supplies", 320000], ["Other procurement", 400000],
  ]),
  ...breakdown("purchase-price-without", [
    ["Raw materials (textile)", 600000], ["Auxiliary materials", 240000],
    ["Packaging & supplies", 160000], ["Other procurement", 200000],
  ]),
  ...trend("forecast-accuracy", [["2025-12", 80], ["2026-02", 86], ["2026-05", 90], ["2026-08", 94], ["2026-11", 96]]),
];

const hr: Reading[] = [
  { metric: "employees", value: 30 },
  { metric: "usage", value: 61 },
  { metric: "satisfaction", value: 4.3 },
  { metric: "savings-yearly", value: 64000 },
  { metric: "software-cost", value: 1260 },
  { metric: "investment-cost", value: 96000 },
  ...breakdown("skill-count", [
    ["HR AI skills (e.g., screening, summarizing)", 10], ["Communication & drafting (e.g., job ads, emails)", 9],
    ["Data & HR insights", 6], ["No AI skills", 5],
  ]),
  ...breakdown("software-item-share", [
    ["ChatGPT Enterprise", 34], ["Microsoft Copilot", 26], ["ATS AI assistant", 18],
    ["Job ad automation tools", 12], ["Other approved tools", 10],
  ]),
  ...breakdown("investment-item-share", [
    ["ATS integration", 32], ["HR workflow automation setup", 24], ["Data & analytics infrastructure", 18],
    ["Training & enablement", 16], ["Other (licenses, configuration)", 10],
  ]),
  ...breakdown("tool-usage", [
    ["ChatGPT Enterprise", 58], ["Microsoft Copilot", 46], ["ATS AI assistant", 31],
    ["Claude", 6], ["Jasper", 4], ["Runway", 1],
  ]),
  ...trend("screening-time", [["2025-12", 7.6], ["2026-02", 6.8], ["2026-05", 5.9], ["2026-08", 4.6], ["2026-11", 3.2, "reported"]]),
  ...trend("posting-time", [["2025-12", 4.8], ["2026-02", 3.9], ["2026-05", 2.8], ["2026-08", 2], ["2026-11", 1.4, "reported"]]),
];

// Earlier points are read from the latest Marketing reference chart. The November badges give 4.4 and a difference of 1.4.
const monthlyEngagement = [
  ["2025-12", 3.1, 2.9], ["2026-01", 3.0, 2.8], ["2026-02", 3.3, 3.0],
  ["2026-03", 3.5, 3.1], ["2026-04", 3.4, 2.9], ["2026-05", 3.7, 3.0],
  ["2026-06", 3.8, 3.1], ["2026-07", 3.6, 2.9], ["2026-08", 3.9, 2.8],
  ["2026-09", 4.1, 3.0], ["2026-10", 4.2, 3.1], ["2026-11", 4.4, 3.0],
] as const;

const marketingEngagement = [
  ...trend("engagement-rate", monthlyEngagement.map(([period, ai]) => [period, ai, period === "2026-11" ? "reported" : "chart_estimate"]), "AI-assisted content"),
  ...trend("engagement-rate", monthlyEngagement.map(([period, , other]) => [period, other, period === "2026-11" ? "reported" : "chart_estimate"]), "Other content"),
];

const reports: { report: typeof dashboardReports.$inferInsert; observations: Reading[] }[] = [
  { report: { id: "home", sourceLabel: "Home screenshot" }, observations: home },
  {
    report: {
      id: "marketing", departmentId: "marketing", sourceLabel: "Marketing screenshot", departmentHead: "Emily Rogers",
      description: "Drives brand awareness, demand and customer engagement through content, campaigns and market analysis, using AI to create content faster, optimize campaigns and improve performance.",
    },
    observations: marketing,
  },
  {
    report: { id: marketingEngagementReferenceId, departmentId: "marketing", sourceLabel: "Marketing engagement chart reference", asOf: "2026-11" },
    observations: marketingEngagement,
  },
  {
    report: {
      id: "sales", departmentId: "sales", sourceLabel: "Sales screenshot", departmentHead: "Michael Carter",
      description: "Drives revenue growth by managing leads, customer interactions and opportunities, using AI to qualify leads, personalize outreach and accelerate deals.",
      impactNote: "through AI-powered lead qualification and sales process automation.",
    },
    observations: sales,
  },
  {
    report: {
      id: "purchasing", departmentId: "purchasing", sourceLabel: "Purchase screenshot", departmentHead: "James Mitchell",
      description: "Manages supplier sourcing, price negotiations and procurement planning, using AI to identify better prices, reduce cost variance and improve supply reliability.",
      impactNote: "through AI-driven price analysis and smarter supplier selection.",
    },
    observations: purchasing,
  },
  {
    report: {
      id: "hr", departmentId: "hr", sourceLabel: "HR screenshot", departmentHead: "Emma Richardson",
      description: "Manages recruiting, screening, onboarding and HR operations, using AI to speed up repetitive people processes and improve hiring efficiency.",
      impactNote: "Less manual screening, faster job ad creation and reduced admin effort.",
    },
    observations: hr,
  },
];

export function seedDashboardData(db: Database) {
  db.transaction((tx) => {
    tx.insert(departments).values(departmentCatalog.map(({ id, name }) => ({ id, name, isSimulated: true }))).onConflictDoNothing().run();

    for (const { report, observations } of reports) {
      tx.insert(dashboardReports).values(report).onConflictDoNothing().run();
      tx.insert(dashboardObservations).values(observations.map((row) => ({
        ...row, reportId: report.id,
      }))).onConflictDoNothing().run();
    }
  });
}
