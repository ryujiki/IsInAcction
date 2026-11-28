"use client";

import { ChartNoAxesColumn, Factory, FlaskConical, Megaphone, ShoppingCart, Truck, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { departmentKpis, exampleDepartmentScores, getDepartmentAssessment } from "@/lib/department-comparison";
import { CurrentAssessment, DepartmentAnalysis, DepartmentTrend, formatValue, statusDetails, type DepartmentCell } from "./department-analysis";
import styles from "./department-comparison.module.css";

const departmentIcons: Record<string, LucideIcon> = {
  "R&D": FlaskConical,
  Marketing: Megaphone,
  Sales: ChartNoAxesColumn,
  Production: Factory,
  Logistics: Truck,
  Purchasing: ShoppingCart,
};

const rows = exampleDepartmentScores.map((row) => ({
  row,
  cells: departmentKpis.map((kpi): DepartmentCell => ({
    id: `${row.department}-${kpi.key}`,
    row,
    kpi,
    assessment: getDepartmentAssessment(row, kpi),
  })),
}));
const cells = rows.flatMap((row) => row.cells);
const priorityCell = cells.reduce((current, candidate) => {
  const first = current.assessment;
  const second = candidate.assessment;
  const outranks = second.priority > first.priority ||
    (second.priority === first.priority && second.deviation < first.deviation);
  return outranks ? candidate : current;
});

export function DepartmentComparison() {
  const [selectionId, setSelectionId] = useState<string | null>(priorityCell.id);
  const selected = cells.find((cell) => cell.id === selectionId);

  return (
    <section id="abteilungen-vergleichen" className={styles.comparison} aria-labelledby="department-comparison-title">
      <header className={styles.header}>
        <span className={styles.headerIcon}>
          <ChartNoAxesColumn size={23} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h2 id="department-comparison-title">Abteilungen vergleichen</h2>
      </header>

      <div className={styles.content}>
        <CurrentAssessment cell={priorityCell} />
        <div className={styles.matrix} data-has-trend={Boolean(selected)}>
          <div className={styles.tableFrame}>
            <table className={styles.table}>
              <caption className="sr-only">Simulierte KI-Kennzahlen je Abteilung</caption>
              <thead>
                <tr>
                  <th scope="col">Abteilung</th>
                  {departmentKpis.map((kpi) => (
                    <th key={kpi.key} scope="col">
                      {kpi.label}
                      <span className={styles.target}><span className={styles.targetLabel}>Ziel </span>≥ {kpi.onTarget} {kpi.key === "readiness" ? "Pkt." : "%"}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ row, cells }) => {
                  const DepartmentIcon = departmentIcons[row.department] ?? ChartNoAxesColumn;
                  return (
                    <tr key={row.department} data-selected={row.department === selected?.row.department}>
                      <th scope="row"><span className={styles.departmentName}><DepartmentIcon size={19} strokeWidth={1.75} aria-hidden="true" />{row.department}</span></th>
                      {cells.map(({ id, kpi, assessment }) => {
                        const displayValue = formatValue(assessment.value, kpi.key);
                        const { icon: StatusIcon, label } = statusDetails[assessment.status];

                        return (
                          <td key={id} data-status={assessment.status}>
                            <button
                              type="button"
                              className={styles.value}
                              aria-label={`${row.department}, ${kpi.name}, ${displayValue}, ${label}`}
                              aria-pressed={id === selectionId}
                              aria-controls={selected && "department-cell-trend department-cell-insight"}
                              title={`${label} · Vorläufiges Ziel ${formatValue(kpi.onTarget, kpi.key)}`}
                              onClick={() => setSelectionId((currentId) => currentId === id ? null : id)}
                            >
                              <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
                              <span>{displayValue}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selected && <DepartmentTrend cell={selected} />}
        </div>
        {selected && <DepartmentAnalysis cell={selected} />}
      </div>
      <p className={styles.note}>Simulierte Beispieldaten · Vorläufige Bewertungsregeln für den Prototyp</p>
    </section>
  );
}
