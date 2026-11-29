import type { ReactNode } from "react";
import { Database, Layers3, Monitor } from "lucide-react";
import { share } from "@/lib/dashboard";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import { getScenarioPurchase, getTransportCosts, getTransportSavings, trendPoints, type AmountLine } from "@/lib/dashboard-scenario";
import type { DashboardScenario, ScenarioTeam } from "@/server/dashboard";
import { Card, SatisfactionCard, SkillsCard, ToolRanking } from "./dashboard-cards";
import { TrendCard } from "./dashboard-charts";
import { LogisticsOutcomes, ProcessAnalysis, ProductionOutcomes, ResearchOutcomes } from "./operating-outcomes";
import styles from "./dashboard.module.css";

type DepartmentProps = { team: ScenarioTeam; scenario: DashboardScenario; copy: DashboardCopy };

const productionToolOptions = [
  { name: "Siemens Opcenter APS", purpose: "Production planning and scheduling" },
  { name: "DELMIA MOM", purpose: "Production and quality management" },
] as const;

function DepartmentProfile({ team, scenario, copy }: DepartmentProps) {
  const { department, report, rows, people, costs, hoursSaved, laborValue } = team;
  const { t } = copy;
  const description = copy.locale === "de" ? report.descriptionDe ?? report.description : report.description;
  const perMonth = t("per month");
  const monthlyAmount = (value: number | null) => value === null ? copy.amount(null) : `${copy.amount(value)} ${perMonth}`;
  const companyShares = department.id === "rd" || department.id === "production";
  const staffShare = share(people.employees, scenario.people.employees);
  const aiCostShare = share(costs.firstYear, scenario.totals.firstYear);
  let help = "Team size, responsibilities and modeled impact.";
  if (companyShares && staffShare !== null && aiCostShare !== null) {
    const staff = t("{team} of {total} employees", {
      team: copy.number(people.employees), total: copy.number(scenario.people.employees),
    });
    const cost = t("The department accounts for {share} of NuTeX first-year AI costs, including 12 months of software costs and one-time investments.", {
      share: copy.percent(aiCostShare),
    });
    help = `${staff}. ${cost}`;
  }
  let savings = { label: "Estimated value of saved time", value: laborValue };
  if (department.id === "logistics") savings = { label: "Estimated route savings", value: getTransportSavings(rows, scenario.asOf) };
  if (department.id === "purchasing") savings = { label: "Estimated purchasing savings", value: getScenarioPurchase(rows).difference };

  const metrics = companyShares ? [
    { label: "Share of NuTeX staff", value: copy.percent(staffShare) },
    { label: "First-year AI costs", value: copy.amount(costs.firstYear) },
  ] : [
    { label: "Time Saved", value: hoursSaved === null ? copy.hours(null) : `${copy.hours(hoursSaved)} ${perMonth}` },
    { label: savings.label, value: monthlyAmount(savings.value) },
  ];

  return (
    <Card className={styles.profileCard} title="Department Profile" help={help} copy={copy}>
      {report.departmentHead && <p className={styles.departmentHead}>{t("Department lead")} · <strong>{report.departmentHead}</strong></p>}
      {description && <p className={styles.profileDescription}>{description}</p>}
      <div className={styles.impact}>
        <Database size={23} strokeWidth={1.9} aria-hidden="true" />
        {metrics.map(({ label, value }) => (
          <p key={label}>
            <strong>{t(label)}</strong>
            <b>{value}</b>
          </p>
        ))}
      </div>
    </Card>
  );
}

function TeamUsage({ people, copy }: { people: ScenarioTeam["people"]; copy: DashboardCopy }) {
  return (
    <Card className={styles.usageCard} title="Gen AI Usage in the Team" help="Share of team members who actively use generative AI." copy={copy}>
      <div className={styles.usageBody}>
        <strong data-missing={people.usage === null || undefined}>{copy.percent(people.usage)}</strong>
        <p>{people.usage === null ? copy.t("No usage rate reported.") : copy.t("{active} of {total} employees actively use Gen AI.", {
          active: copy.number(people.activeUsers), total: copy.number(people.employees),
        })}</p>
      </div>
    </Card>
  );
}

function CostLedger({ copy, title, columnTitle = "Amount", items, total, totalTitle = "Total", monthly, companyTotal, icon, amountFirst = false }: {
  copy: DashboardCopy;
  title: string;
  columnTitle?: string;
  items: readonly AmountLine[];
  total: number | null;
  totalTitle?: string;
  monthly?: boolean;
  companyTotal?: number | null;
  icon?: ReactNode;
  amountFirst?: boolean;
}) {
  const { t } = copy;
  const shareLabel = (value: number | null) => copy.precisePercent(share(value, total));
  const companyShare = share(total, companyTotal ?? null);
  return (
    <div className={styles.tableScroll + " " + styles.costStructure} role="region" aria-label={t(title)} tabIndex={0}>
      <table className={styles.costLedger} data-amount-first={amountFirst || undefined}>
        <thead>
          <tr>
            <th scope="col"><span>{icon}{t(title)}</span></th>
            <th scope="col">{t(amountFirst ? columnTitle : "Share")}</th>
            <th scope="col">{t(amountFirst ? "Share" : columnTitle)}</th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ category, value, seats, unitPrice }) => (
            <tr key={category}>
              <th scope="row">
                {t(category)}
                {seats != null && unitPrice != null && <small>{t("{seats} seats × {price}", { seats: copy.number(seats), price: copy.amount(unitPrice) })}</small>}
              </th>
              <td>{amountFirst ? copy.amount(value) : shareLabel(value)}</td>
              <td>{amountFirst ? shareLabel(value) : copy.amount(value)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={amountFirst ? 1 : 2}>
              {t(totalTitle)}
              {!amountFirst && companyShare !== null && <small>{t("{share} of company total", { share: copy.percent(companyShare) })}</small>}
            </th>
            {amountFirst ? (
              <><td>{copy.amount(total)}{monthly && total !== null && <small>{t("per month")}</small>}</td><td>{shareLabel(total)}</td></>
            ) : (
              <td>{copy.amount(total)}{monthly && total !== null && <small>{t("per month")}</small>}</td>
            )}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function CostStructure({ team, scenario, copy }: DepartmentProps) {
  return (
    <Card className={styles.costCard} title="AI Cost Breakdown"
      help="First-year AI costs include 12 months of software costs plus one-time investments. Software costs include licenses and other recurring charges. Percentages are rounded." copy={copy}>
      <div className={styles.costGrid}>
        <CostLedger title="Monthly Software Cost" items={team.costs.software} total={team.costs.softwareTotal} monthly
          companyTotal={scenario.totals.software} icon={<Monitor size={18} strokeWidth={1.85} aria-hidden="true" />} copy={copy} />
        <CostLedger title="One-time Investments" items={team.costs.investments} total={team.costs.investmentTotal}
          companyTotal={scenario.totals.investments} icon={<Layers3 size={18} strokeWidth={1.85} aria-hidden="true" />} copy={copy} />
      </div>
    </Card>
  );
}

function TransportCosts({ team, scenario, copy }: DepartmentProps) {
  const costs = getTransportCosts(team.rows, scenario.asOf);
  return (
    <Card title="Transport Costs" help="Line-haul includes carrier fuel. Warehouse energy and last-mile services are invoiced separately." copy={copy}>
      <div className={styles.transportLedger}>
        <CostLedger title="Cost Component" columnTitle="Monthly Cost" items={costs.lines} total={costs.total}
          totalTitle="Total Transport Costs" monthly amountFirst copy={copy} />
      </div>
    </Card>
  );
}

function PurchasingCostComparison({ team, copy }: Pick<DepartmentProps, "team" | "copy">) {
  const { amounts, withAi, withoutAi } = getScenarioPurchase(team.rows);

  return (
    <Card
      className={styles.varianceCard}
      title="Purchasing Cost Comparison"
      description="Monthly costs for the same order quantities with and without AI."
      help="Each amount is the order quantity multiplied by the unit price in that scenario."
      copy={copy}
    >
      <div className={styles.tableScroll} role="region" aria-label={copy.t("Purchasing cost comparison table")} tabIndex={0}>
        <table className={styles.varianceTable}>
          <thead><tr><th scope="col">{copy.t("Category")}</th><th scope="col">{copy.t("With AI")}</th><th scope="col">{copy.t("Without AI")}</th></tr></thead>
          <tbody>
            {amounts.map((row) => (
              <tr key={row.category}>
                <th scope="row">{copy.t(row.category)}</th>
                <td>{copy.amount(row.withAi)}</td>
                <td>{copy.amount(row.withoutAi)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">{copy.t("Total")}</th><td>{copy.amount(withAi)}</td><td>{copy.amount(withoutAi)}</td></tr></tfoot>
        </table>
      </div>
    </Card>
  );
}

function ContentInteractions({ interactions, copy }: { interactions: DashboardScenario["marketingInteractions"]; copy: DashboardCopy }) {
  const { points, referenceImpressions } = interactions;
  const step = referenceImpressions === null ? Math.max(1, Math.ceil(Math.max(0, ...points.map(({ value }) => value)) / 5)) : 10;
  const description = referenceImpressions === null
    ? "Number of clicks, likes, shares and replies."
    : copy.t("Interactions per {impressions} impressions (clicks, likes, shares, replies).", { impressions: copy.number(referenceImpressions) });

  return (
    <TrendCard copy={copy} points={points} title="Content Interactions"
      description={description}
      help={referenceImpressions === null ? undefined : "The comparison converts the reference chart to whole interactions on a fixed number of impressions. Earlier values are approximate chart readings."}
      emptyMessage="Monthly interaction counts are unavailable."
      range={[0, step * 5, step]} format={copy.number} wideAxis={referenceImpressions === null}
      area latestBadge="blue" change="comparison" changeInHeader />
  );
}

function DepartmentOutcomes({ team, scenario, copy }: DepartmentProps) {
  const { department, rows } = team;
  switch (department.id) {
    case "rd":
      return <ResearchOutcomes team={team} scenario={scenario} copy={copy} />;
    case "production":
      return <ProductionOutcomes team={team} copy={copy} />;
    case "logistics":
      return <LogisticsOutcomes team={team} scenario={scenario} copy={copy} />;
    case "marketing":
      return (
        <div id="marketing-results" className={styles.departmentOutcomes} data-department={department.id}>
          <TrendCard copy={copy} points={trendPoints(rows, "campaign-revenue")} title="Campaign Revenue / Month"
            description="Revenue attributed to marketing campaigns."
            help="The November value is labeled in the reference. Earlier values are approximate chart readings. The change compares November with December 2025."
            range={[400000, 700000, 100000]} format={copy.amount}
            axisFormat={(value) => copy.compactAmount(value).replace(/K$/, "k")}
            area latestBadge="blue" change="percent" changeInHeader wideAxis={copy.locale === "de"} />
          <ContentInteractions interactions={scenario.marketingInteractions} copy={copy} />
        </div>
      );
    case "sales":
      return (
        <div className={styles.departmentOutcomes} data-department={department.id}>
          <TrendCard copy={copy} points={trendPoints(rows, "sales-revenue")} title="Department Revenue" description="Monthly revenue from the Sales team's account portfolio."
            range={[1500000, 2500000, 250000]} format={copy.compactAmount} area latestBadge="blue" wideAxis />
          <TrendCard copy={copy} points={trendPoints(rows, "lead-response-time")} title="Lead Response Time" description="Time until the first response to a customer inquiry."
            range={[0, 10, 2]} format={copy.hours} area latestBadge="blue" />
        </div>
      );
    case "purchasing":
      return (
        <div className={styles.departmentOutcomes} data-department={department.id}>
          <PurchasingCostComparison team={team} copy={copy} />
          <TrendCard copy={copy} points={trendPoints(rows, "forecast-accuracy")} title="Price Forecast Accuracy" description="Forecast accuracy for textile raw material prices."
            range={[70, 100, 5]} format={copy.percent} />
        </div>
      );
    case "hr":
      return (
        <div className={styles.departmentOutcomes} data-department={department.id}>
          <TrendCard copy={copy} points={trendPoints(rows, "screening-time")} title="Application Screening Time" description="Time required to evaluate a batch of job applications."
            range={[2, 8, 1]} format={copy.hours} latestBadge="green" />
          <TrendCard copy={copy} points={trendPoints(rows, "posting-time")} title="Job Posting Creation Time" description="Time required to create one job advertisement."
            range={[1, 5, 0.5]} format={copy.hours} latestBadge="green" />
        </div>
      );
  }
}

export function DepartmentDashboard({ team, scenario, copy }: DepartmentProps) {
  const { department, people } = team;
  return (
    <>
      <div className={styles.departmentGrid}>
        <DepartmentProfile team={team} scenario={scenario} copy={copy} />
        <TeamUsage people={people} copy={copy} />
        <SatisfactionCard satisfaction={people.satisfaction} className={styles.teamSatisfaction} copy={copy} />
        <SkillsCard skills={people.skills} className={styles.teamSkills} copy={copy} />
      </div>
      <div className={styles.departmentBreakdowns} data-department={department.id}>
        <CostStructure team={team} scenario={scenario} copy={copy} />
        {department.id === "production" ? (
          <>
            <ProcessAnalysis team={team} copy={copy} unit="hours" />
            <ToolRanking tools={people.tools} options={productionToolOptions} className={styles.teamRanking} copy={copy} />
          </>
        ) : department.id === "logistics" ? (
          <TransportCosts team={team} scenario={scenario} copy={copy} />
        ) : <ToolRanking tools={people.tools} className={styles.teamRanking} copy={copy} />}
      </div>
      <DepartmentOutcomes team={team} scenario={scenario} copy={copy} />
    </>
  );
}
