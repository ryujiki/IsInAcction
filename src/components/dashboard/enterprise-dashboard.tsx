import { UsersRound } from "lucide-react";
import Link from "next/link";
import { departmentPath, share } from "@/lib/dashboard";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import { getCostShareHeatmapCells, getHoursSavedHeatmapCell, getUsageHeatmapCell, hoursSavedBands } from "@/lib/dashboard-heatmap";
import { adoptionKpi } from "@/lib/department-comparison";
import type { DashboardScenario } from "@/server/dashboard";
import { Card, CycleBars, CycleLegend, SatisfactionCard, SkillsCard, ToolRanking } from "./dashboard-cards";
import { DepartmentIcon } from "./dashboard-shell";
import styles from "./dashboard.module.css";

type ViewProps = { scenario: DashboardScenario; copy: DashboardCopy };

function DepartmentList({ scenario, copy }: ViewProps) {
  return (
    <Card className={styles.departmentsCard} title="Departments" description="Click for details."
      help="The total includes all seven departments in the planning scenario." copy={copy}>
      <ul className={styles.departmentList}>
        {scenario.teams.map(({ department, people }) => (
          <li key={department.id}>
            <Link href={departmentPath(department)} className={styles.departmentTile}>
              <DepartmentIcon department={department} />
              <strong>{copy.t(department.name)}</strong>
              <span className={styles.tileCount}><b>{copy.number(people.employees)}</b><small>{copy.t("staff")}</small></span>
            </Link>
          </li>
        ))}
        <li className={styles.departmentTile + " " + styles.totalTile}>
          <UsersRound size={19} strokeWidth={1.8} aria-hidden="true" />
          <strong>{copy.t("Total")}</strong>
          <span className={styles.tileCount}><b>{copy.number(scenario.people.employees)}</b><small>{copy.t("staff")}</small></span>
        </li>
      </ul>
    </Card>
  );
}

function PerformanceTable({ scenario, copy }: ViewProps) {
  const { teams, totals, people } = scenario;
  const { t } = copy;
  const target = adoptionKpi.onTarget;
  const watchFrom = target - adoptionKpi.watchGap;
  const annualSoftware = totals.software === null ? null : totals.software * 12;
  const softwareComparison = totals.firstYear === null
    ? t("per year")
    : t("of {total} in first-year AI costs", { total: copy.amount(totals.firstYear) });
  const columns = [
    { title: "Gen AI Usage", subtitle: "% of employees", cells: teams.map(({ people }) => getUsageHeatmapCell(people.usage)) },
    { title: "Software Cost", subtitle: "% of total", cells: getCostShareHeatmapCells(teams.map(({ costs }) => share(costs.softwareTotal, totals.software))) },
    { title: "Investment in AI", subtitle: "% of total", cells: getCostShareHeatmapCells(teams.map(({ costs }) => share(costs.investmentTotal, totals.investments))) },
    { title: "Hours Saved", subtitle: "% of total", cells: teams.map(({ hoursSaved }) => getHoursSavedHeatmapCell(share(hoursSaved, totals.hours))) },
  ];

  return (
    <Card
      className={styles.performanceCard}
      title="AI Metrics by Department"
      description="Department figures and company totals"
      help="Gen AI usage divides active users by headcount. The other columns show shares of their respective NuTeX totals. Colors use rounded percentages. The software total covers 12 months of recurring costs. First-year AI costs include that amount and the one-time investments."
      copy={copy}
    >
      <div id="department-metrics" className={styles.tableScroll} role="region" aria-label={t("Department performance table")} tabIndex={0}>
        <table className={styles.performanceTable}>
          <thead>
            <tr>
              <th scope="col">{t("Department")}</th>
              {columns.map(({ title, subtitle }) => (
                <th key={title} scope="col">{t(title)}<small>{t(subtitle)}</small></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {teams.map(({ department }, index) => (
              <tr key={department.id}>
                <th scope="row"><Link href={departmentPath(department)}>{t(department.name)}</Link></th>
                {columns.map(({ title, cells }) => {
                  const { value, tone, label } = cells[index];
                  return (
                    <td key={title} data-tone={tone}>
                      {copy.percent(value)}
                      {label && <span className="sr-only"> {t(label)}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t("NuTeX Total")}</th>
              <td>{copy.percent(people.usage)}</td>
              <td>
                {copy.amount(annualSoftware)}{annualSoftware !== null && <small>{softwareComparison}</small>}
              </td>
              <td>
                {copy.amount(totals.investments)}{totals.investments !== null && <small>{t("invested to date")}</small>}
              </td>
              <td>{copy.hours(totals.hours)}<small>{t("per month")}</small></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className={styles.heatmapLegend}>
        <div>
          <strong>{t("Gen AI Usage")}</strong>
          <ul className={styles.toneLegend} aria-label={t("Gen AI usage thresholds")}>
            <li><span data-tone="good" aria-hidden="true" />{t("At least {min}", { min: copy.percent(target) })}</li>
            <li><span data-tone="medium" aria-hidden="true" />{copy.percent(watchFrom)}–{copy.percent(target - 1)}</li>
            <li><span data-tone="attention" aria-hidden="true" />{t("Below {min}", { min: copy.percent(watchFrom) })}</li>
          </ul>
        </div>
        <div>
          <strong>{t("Hours Saved")}</strong>
          <ul className={styles.toneLegend} aria-label={t("Hours saved thresholds")}>
            <li><span data-tone="good" aria-hidden="true" />{t("Above {max}", { max: copy.percent(hoursSavedBands.upper) })}</li>
            <li><span data-tone="medium" aria-hidden="true" />{copy.percent(hoursSavedBands.lower)}–{copy.percent(hoursSavedBands.upper)}</li>
            <li><span data-tone="attention" aria-hidden="true" />{t("Below {min}", { min: copy.percent(hoursSavedBands.lower) })}</li>
          </ul>
        </div>
        <p>{t("Smaller cost shares are green, and middle shares are yellow.")}</p>
      </div>
    </Card>
  );
}

function CycleTimes({ scenario, copy }: ViewProps) {
  const cycles = scenario.teams.map(({ department, cycle }) => ({ category: department.name, ...cycle }));
  const reductions = cycles.flatMap(({ category, before, withAi }) =>
    before === null || withAi === null ? [] : [{ category, change: before - withAi }]);
  const largest = Math.max(0, ...reductions.map(({ change }) => change));
  const best = reductions.filter(({ change }) => change === largest).map(({ category }) => copy.t(category));

  return (
    <Card
      className={styles.cycleCard}
      title="Process Cycle Time"
      description="Example workflows before and after AI adoption (days)"
      help="Duration with AI is compared with the baseline for the same workflow."
      headerAside={<CycleLegend copy={copy} />}
      copy={copy}
    >
      <CycleBars rows={cycles} copy={copy} />
      {largest > 0 && (
        <p className={styles.cycleCallout}>
          {copy.t("Largest cycle-time reduction · {departments} (−{days})", { departments: best.join(", "), days: copy.days(largest) })}
        </p>
      )}
    </Card>
  );
}

export function EnterpriseDashboard({ scenario, copy }: ViewProps) {
  return (
    <div className={styles.enterpriseGrid}>
      <DepartmentList scenario={scenario} copy={copy} />
      <PerformanceTable scenario={scenario} copy={copy} />
      <SatisfactionCard satisfaction={scenario.people.satisfaction} className={styles.homeSatisfaction} copy={copy} />
      <SkillsCard skills={scenario.people.skills} organization className={styles.homeSkills} copy={copy} />
      <ToolRanking tools={scenario.people.tools} className={styles.homeRanking} copy={copy} />
      <CycleTimes scenario={scenario} copy={copy} />
    </div>
  );
}
