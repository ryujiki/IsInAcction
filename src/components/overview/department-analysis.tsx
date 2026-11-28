import { AlertTriangle, Calculator, CalendarDays, Check, KeyRound, Minus, Target, TrendingDown, UserRoundCheck, UsersRound, type LucideIcon } from "lucide-react";
import type { DepartmentKpi, DepartmentScores, DepartmentStatus, getDepartmentAssessment } from "@/lib/department-comparison";
import { KpiTrendChart } from "./kpi-trend-chart";
import styles from "./department-comparison.module.css";

export type DepartmentCell = {
  id: string;
  row: DepartmentScores;
  kpi: DepartmentKpi;
  assessment: ReturnType<typeof getDepartmentAssessment>;
};

export const statusDetails: Record<DepartmentStatus, { label: string; icon: LucideIcon }> = {
  "on-target": { label: "Ziel erreicht", icon: Check },
  watch: { label: "Leicht unter Ziel", icon: Minus },
  "action-needed": { label: "Deutlich unter Ziel", icon: AlertTriangle },
};

const priorities = ["Stabil", "Beobachten", "Erhöhte Aufmerksamkeit", "Priorisierte Prüfung"] as const;
const trendTitles = {
  readiness: "Entwicklung der KI-Bereitschaft",
  adoption: "Entwicklung der Nutzungsquote",
  integration: "Entwicklung der Prozessintegration",
};
const reviewSteps = {
  readiness: "Mit der Abteilung prüfen, welche Voraussetzungen für den KI-Einsatz zuerst verbessert werden sollten.",
  adoption: "Mit den Teams prüfen, ob KI-Zugänge, Anwendungsfälle und praktische Schulungen zu ihren Aufgaben passen.",
  integration: "Bei ausgewählten Geschäftsprozessen prüfen, wo ein KI-Einsatz sinnvoll und umsetzbar ist.",
};

const number = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const monthName = new Intl.DateTimeFormat("de-DE", { month: "long", timeZone: "UTC" });

function formatMonth(period: string) {
  return monthName.format(new Date(`${period}-01T00:00:00Z`));
}

export function formatValue(value: number, key: DepartmentKpi["key"]) {
  return `${number.format(value)}${key === "readiness" ? " / 100" : " %"}`;
}

function formatDifference(value: number, key: DepartmentKpi["key"], withSign = false) {
  const unit = key === "readiness" ? "Punkt" : "Prozentpunkt";
  return `${(withSign ? signed : number).format(value)} ${unit}${Math.abs(value) === 1 ? "" : "e"}`;
}

function reviewStep({ row, kpi, assessment }: DepartmentCell) {
  if (assessment.status === "on-target") return "Festhalten, welche Maßnahmen den erreichten Stand unterstützen, und die Kennzahl im nächsten Messmonat prüfen.";

  const counts = kpi.key === "adoption" ? row.adoptionCounts : undefined;
  if (counts && counts.withAccess < counts.eligible) {
    const withoutAccess = counts.eligible - counts.withAccess;
    return `Prüfen, ob die ${withoutAccess} Mitarbeitenden ohne KI-Zugang einen Zugang für ihre Aufgaben benötigen. Mit den Teams sinnvolle Anwendungsfälle auswählen.`;
  }
  return reviewSteps[kpi.key];
}

export function CurrentAssessment({ cell }: { cell: DepartmentCell }) {
  const { row, kpi, assessment } = cell;
  const StatusIcon = assessment.status === "on-target" ? Check : AlertTriangle;
  const score = formatValue(assessment.value, kpi.key);
  const goal = formatValue(kpi.onTarget, kpi.key);
  const situation = assessment.status === "on-target"
    ? `erreicht mit ${score} das Ziel von ${goal}`
    : `liegt mit ${score} ${assessment.status === "watch" ? "leicht" : "deutlich"} unter dem Ziel von ${goal}`;
  const declineStart = assessment.history[assessment.history.length - 1 - assessment.decliningMonths];

  return (
    <section className={styles.assessment} data-status={assessment.status} aria-labelledby="department-assessment-title">
      <StatusIcon className={styles.assessmentIcon} size={27} strokeWidth={1.8} aria-hidden="true" />
      <div className={styles.assessmentCopy}>
        <h3 id="department-assessment-title">Aktuelle Einschätzung</h3>
        <p>
          Die {kpi.name} in {row.department} {situation}.
          {assessment.decliningMonths >= 2 && ` Seit ${formatMonth(declineStart.period)} ist der Wert jeden Monat gesunken.`}
        </p>
      </div>
      <span className={styles.priority} data-priority={assessment.priority}>{priorities[assessment.priority]}</span>
    </section>
  );
}

export function DepartmentTrend({ cell }: { cell: DepartmentCell }) {
  const { kpi, row, assessment } = cell;
  const caption = `${trendTitles[kpi.key]} (${row.department})`;
  const change = assessment.totalChange;
  const direction = change === null || change === 0 ? undefined : change < 0 ? "down" : "up";

  return (
    <aside id="department-cell-trend" className={styles.trendCard} data-direction={direction} aria-label={caption}>
      {change === null ? (
        <div className={styles.emptyTrend}>
          <h3>{caption}</h3>
          <p>Für einen Monatsvergleich fehlen vergleichbare Messwerte.</p>
        </div>
      ) : (
        <>
          <KpiTrendChart
            caption={caption}
            series={assessment.history.map(({ period, value }) => ({ month: formatMonth(period), rate: value }))}
            unit={kpi.key === "readiness" ? "Pkt." : "%"}
            compact
          />
          <p className={styles.trendChange}>
            {direction === "down" && <TrendingDown size={16} aria-hidden="true" />}
            <strong>{formatDifference(change, kpi.key, true)}</strong> seit {formatMonth(assessment.history[0].period)}
          </p>
        </>
      )}
    </aside>
  );
}

export function DepartmentAnalysis({ cell }: { cell: DepartmentCell }) {
  const { row, kpi, assessment } = cell;
  const { label, icon: StatusIcon } = statusDetails[assessment.status];
  const counts = kpi.key === "adoption" ? row.adoptionCounts : undefined;
  const value = formatValue(assessment.value, kpi.key);
  const { deviation, lastChange, previous } = assessment;
  const targetSummary = deviation === 0 ? "Der Wert erreicht genau das vorläufige Ziel."
    : `Der Wert liegt ${formatDifference(Math.abs(deviation), kpi.key)} ${deviation < 0 ? "unter" : "über"} dem Ziel.`;
  const changeSummary = previous && lastChange !== null
    ? lastChange === 0 ? `Seit ${formatMonth(previous.period)} ist der Wert stabil.`
      : `Gegenüber ${formatMonth(previous.period)} ist der Wert um ${formatDifference(Math.abs(lastChange), kpi.key)} ${lastChange < 0 ? "gesunken" : "gestiegen"}.`
    : null;

  return (
    <section id="department-cell-insight" className={styles.analysis} aria-labelledby="department-cell-title">
      <h3 id="department-cell-title" aria-live="polite">
        <UsersRound size={24} aria-hidden="true" /> Detailanalyse für {row.department} – {kpi.label}
      </h3>
      <div className={styles.analysisGrid}>
        <div className={styles.score} data-status={assessment.status}>
          <strong>{value}</strong>
          <span><StatusIcon size={17} aria-hidden="true" /> {label}</span>
        </div>
        <dl className={styles.measurements}>
          {counts ? (
            <>
              <div><dt><UsersRound size={16} aria-hidden="true" /> KI-relevante Mitarbeitende</dt><dd>{counts.eligible}</dd></div>
              <div><dt><KeyRound size={16} aria-hidden="true" /> Mit KI-Zugang</dt><dd>{counts.withAccess}</dd></div>
              <div><dt><UserRoundCheck size={16} aria-hidden="true" /> Im letzten Monat aktiv</dt><dd>{counts.active}</dd></div>
              <div><dt><Calculator size={16} aria-hidden="true" /> Berechnung</dt><dd>{counts.active} ÷ {counts.eligible} × 100 = {value}</dd></div>
            </>
          ) : assessment.history.slice(-2).reverse().map(({ period, value: reading }) => (
            <div key={period}>
              <dt><CalendarDays size={16} aria-hidden="true" /> Messwert {formatMonth(period)} {period.slice(0, 4)}</dt>
              <dd>{formatValue(reading, kpi.key)}</dd>
            </div>
          ))}
          <div><dt><Target size={16} aria-hidden="true" /> Vorläufiges Ziel</dt><dd>{formatValue(kpi.onTarget, kpi.key)}</dd></div>
        </dl>
        <div className={styles.evaluation}>
          <h4><Target size={20} aria-hidden="true" /> Kurzbewertung</h4>
          <ul>
            <li>{targetSummary}</li>
            {changeSummary && <li>{changeSummary}</li>}
            {assessment.belowTargetMonths >= 2 && <li>Seit {assessment.belowTargetMonths} abgeschlossenen Monaten unter dem Ziel.</li>}
          </ul>
          <h5>Was das Management prüfen kann</h5>
          <p>{reviewStep(cell)}</p>
        </div>
      </div>
    </section>
  );
}
