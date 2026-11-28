import { Database } from "lucide-react";
import { share } from "@/lib/dashboard";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import {
  getDefectSavings, getLaborValue, getLogisticsComparisons, getProcessTimes, getTransportCosts,
  rateTrend, trendPoints,
} from "@/lib/dashboard-scenario";
import type { DashboardScenario, ScenarioTeam } from "@/server/dashboard";
import { Card, CycleBars, CycleLegend } from "./dashboard-cards";
import { BarComparisonCard, TrendCard } from "./dashboard-charts";
import styles from "./dashboard.module.css";

type TeamProps = { team: ScenarioTeam; copy: DashboardCopy };
type ScenarioProps = TeamProps & { scenario: DashboardScenario };

export function ProcessAnalysis({ team, copy, unit }: TeamProps & { unit: "hours" | "days" }) {
  const title = copy.t("Process Analysis ({department})", { department: copy.t(team.department.name) });
  return (
    <Card title={title} description="Cycle time before and after AI" help="Duration with AI is compared with the baseline for the same workflow."
      className={styles.processCard} headerAside={<CycleLegend copy={copy} />} copy={copy}>
      <CycleBars rows={getProcessTimes(team.rows, unit)} unit={unit} copy={copy} />
    </Card>
  );
}

export function ResearchOutcomes({ team, scenario, copy }: ScenarioProps) {
  const hours = trendPoints(team.rows, "hours-saved");
  const savings = hours.flatMap((point) => {
    const value = getLaborValue(team.rows, point.value);
    return value === null ? [] : [{ ...point, value }];
  });
  return (
    <>
      <div id="research-trends" className={styles.departmentOutcomes} data-department="rd">
        <TrendCard copy={copy} points={hours} title="Hours Saved / Month" range={[0, 50, 25]}
          format={copy.hours} shareOfCompany={share(team.hoursSaved, scenario.totals.hours)} area latestBadge="blue" />
        <TrendCard copy={copy} points={savings} title="Value of Time Saved / Month" range={[0, 3000, 1000]}
          help="Hours saved multiplied by the full labor cost per hour, including employer costs." format={copy.amount}
          shareOfCompany={share(team.laborValue, scenario.totals.laborValue)} area latestBadge="blue" wideAxis />
      </div>
      <div className={styles.departmentOutcomes + " " + styles.researchProcesses} data-department="rd">
        <ProcessAnalysis team={team} copy={copy} unit="days" />
        <TrendCard copy={copy} points={rateTrend(team.rows, "ai-errors", "ai-operations")} title="AI Error Rate / Month"
          help="AI-related incidents per AI-assisted operation." range={[0, 3, 1.5]} format={copy.precisePercent} area latestBadge="blue" />
      </div>
    </>
  );
}

const productionBenefits = [
  ["Reduced waste", "Less material loss at comparable output."],
  ["Reduced rework", "Flagged products can be checked earlier."],
  ["Faster setup", "Faster line setup and troubleshooting."],
  ["Higher output", "More units from the existing lines."],
] as const;

export function ProductionSavings({ team, copy, asOf }: TeamProps & { asOf: string }) {
  const savings = getDefectSavings(team.rows, asOf);
  return (
    <Card title="Production savings" help="Avoided faulty units at current output × variable cost per faulty unit." className={styles.savingsCard} copy={copy}
      headerAside={<span className={styles.latestBadge}>{copy.amount(savings)} <small>{copy.t("per month")}</small></span>}>
      <div className={styles.savingsSummary}>
        <Database size={22} strokeWidth={1.85} aria-hidden="true" />
        <p>{copy.t("Estimated variable costs avoided per month.")}</p>
      </div>
      <ul className={styles.benefitList}>
        {productionBenefits.map(([label, detail]) => (
          <li key={label}><strong>{copy.t(label)}</strong> <span>{copy.t(detail)}</span></li>
        ))}
      </ul>
    </Card>
  );
}

export function ProductionOutcomes({ team, copy }: TeamProps) {
  const { rows } = team;
  return (
    <div className={styles.operatingGrid}>
      <TrendCard copy={copy} points={rateTrend(rows, "faulty-units", "units-produced")} title="Faulty Product Rate / Month"
        help="Faulty units divided by total produced units." range={[0, 6, 2]}
        format={copy.precisePercent} area latestBadge="blue" change="points" />
      <TrendCard copy={copy} points={trendPoints(rows, "units-produced")} title="Produced Units / Month"
        range={[20000, 30000, 5000]} format={(value) => copy.t("{count} units", { count: copy.number(value) })}
        axisFormat={copy.number} area latestBadge="blue" change="percent" wideAxis />
      <TrendCard copy={copy} points={rateTrend(rows, "ai-errors", "ai-operations")} title="Error Rate / Month"
        help="AI-related incidents per AI-assisted operation." range={[0, 6, 2]}
        format={copy.precisePercent} area latestBadge="blue" change="points" />
    </div>
  );
}

const comparisonPeriods = ["Start of implementation", "Current", "Goal"] as const;
const milestoneRows = (values: readonly (number | null)[]) =>
  comparisonPeriods.map((category, index) => ({ category, value: values[index] }));

export function LogisticsOutcomes({ team, scenario, copy }: ScenarioProps) {
  const { rows } = team;
  const comparisons = getLogisticsComparisons(rows, scenario.asOf);
  const transport = trendPoints(rows, "transport-miles").flatMap((point) => {
    const { total } = getTransportCosts(rows, point.period);
    return total === null ? [] : [{ ...point, value: total }];
  });
  return (
    <>
      <div className={styles.operatingGrid}>
        <BarComparisonCard copy={copy} rows={milestoneRows(comparisons.emissions)} title="CO₂ Reduction"
          description="Monthly CO₂ from dedicated line-haul trucks." help="Miles multiplied by the EPA emission factor for medium and heavy trucks."
          range={[0, 80, 20]} format={copy.tonnes} milestones />
        <BarComparisonCard copy={copy} rows={milestoneRows(comparisons.delivery)} title="On-Time Delivery"
          description="Orders delivered on time as a share of all deliveries." range={[0, 100, 25]} format={copy.percent} milestones />
        <BarComparisonCard copy={copy} rows={milestoneRows(comparisons.inventory)} title="Inventory Forecast Accuracy"
          description="100% minus the absolute forecast error relative to actual volume." range={[0, 100, 25]} format={copy.percent} milestones />
      </div>
      <div className={styles.departmentOutcomes}>
        <TrendCard copy={copy} points={trendPoints(rows, "order-processing-hours")} title="Order Processing Time"
          description="Average time required to process an order." range={[0, 10, 2]} format={copy.hours} area latestBadge="blue" />
        <TrendCard copy={copy} points={transport} title="Transport Costs Over Time" description="Total monthly transport costs."
          range={[120000, 160000, 10000]} format={copy.amount} axisFormat={copy.compactAmount} area latestBadge="blue" wideAxis />
      </div>
    </>
  );
}
