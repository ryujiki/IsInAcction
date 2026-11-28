import { Database, Info, Laptop, Lightbulb, Target, UsersRound, type LucideIcon } from "lucide-react";
import type { ReadinessDimensionId, ReadinessInsight, ReadinessMetric, ReadinessResponse } from "@/lib/readiness";
import { MethodLink } from "./kpi-detail-panel";
import detailStyles from "./kpi-detail.module.css";
import styles from "./overview.module.css";

const icons: Record<ReadinessDimensionId, LucideIcon> = {
  "business-value": Target,
  "data-availability": Database,
  "technology-readiness": Laptop,
  "people-skills": UsersRound,
};

const formatNumber = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const formatDate = new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" });

function MetricRow({ metric }: { metric: ReadinessMetric }) {
  const Icon = icons[metric.id];

  return (
    <li className={styles.metric}>
      <span className={styles.metricIcon}>
        <Icon strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className={styles.metricCopy}>
        <h4 className="font-[730] tracking-[-.03em] text-ink">{metric.name}</h4>
        <p className="mt-0.5 text-muted">{metric.description}</p>
      </div>
      <div className={styles.metricBar} aria-hidden="true">
        <span style={{ width: `${metric.value}%` }} />
      </div>
      <strong className={styles.metricValue}>{formatNumber.format(metric.value)}%</strong>
      <span className={styles.target}>
        {metric.target ? `Ziel ≥ ${formatNumber.format(metric.target.value)}%` : "Ziel offen"}
      </span>
    </li>
  );
}

function ManagementInsight({ insight, simulated }: { insight: ReadinessInsight; simulated: boolean }) {
  return (
    <aside className={styles.insightColumn} aria-label="Einordnung für die Geschäftsleitung">
      <div className="rounded-2xl bg-[#e8f0f9] p-[clamp(1.05rem,1.35vw,1.4rem)]">
        <h4 className={styles.insightHeading}>
          <Info className="shrink-0 text-accent" strokeWidth={1.8} aria-hidden="true" />
          Kurzfazit
        </h4>
        <p className={styles.insightText}>{insight.summary}</p>

        <div className="mt-5 border-t border-[#ccdceb] pt-5">
          <h4 className={styles.insightHeading}>
            <Lightbulb className="shrink-0 fill-amber-200/70 text-[#906a2a]" strokeWidth={1.7} aria-hidden="true" />
            Empfohlene Maßnahme
          </h4>
          <p className={styles.insightText}>{insight.recommendation}</p>
        </div>

        {simulated && <p className="mt-4 text-[.78rem] leading-snug text-muted">Beispielinterpretation auf Basis simulierter Daten</p>}
      </div>
    </aside>
  );
}

export function ReadinessDetails({ data }: { data: ReadinessResponse }) {
  const simulatedInsight = data.metrics.some((metric) => metric.isSimulated || metric.target?.isSimulated);

  return (
    <div className={data.insight ? styles.readinessColumns : undefined}>
      <div className={styles.readinessColumn}>
        <h3 className="text-[clamp(1.32rem,1.8vw,1.88rem)] leading-[1.15] font-[760] tracking-[-.04em] text-ink">
          Wie gut sind wir auf KI vorbereitet?
        </h3>
        <p className="mt-1 text-[clamp(.9rem,1.15vw,1.17rem)] leading-snug tracking-[-.017em] text-muted">
          Wir prüfen vier zentrale Voraussetzungen, damit KI im Unternehmen erfolgreich eingesetzt werden kann.
        </p>
        <ul className={styles.metrics} role="list" aria-label="Dimensionen der KI-Bereitschaft">
          {data.metrics.map((metric) => <MetricRow key={metric.id} metric={metric} />)}
        </ul>
        {data.overallScore === null && (
          <p className="mt-3 text-sm text-muted" role="status">
            Sobald alle vier Bewertungen vorliegen, erscheinen der Gesamtwert und das Kurzfazit.
          </p>
        )}
        {data.overallScore !== null && (
          <div className="mt-3 flex justify-end">
            <MethodLink icon={Database} label="Wie wird das gemessen?" title="Messgrundlage der KI-Bereitschaft">
              <p>Der Gesamtwert ist der gerundete Mittelwert der vier Dimensionen. Jede Dimension fließt mit demselben Gewicht ein.</p>
              <p className={detailStyles.formula}>
                ({data.metrics.map((metric) => formatNumber.format(metric.value)).join(" + ")}) ÷ {data.metrics.length}
                {` · gerundet ${formatNumber.format(data.overallScore)} Punkte`}
              </p>
              {data.assessedOn && <p>Erhebung vom {formatDate.format(new Date(data.assessedOn))}</p>}
              {simulatedInsight && <p>Die Berechnung enthält simulierte Beispieldaten.</p>}
            </MethodLink>
          </div>
        )}
      </div>

      {data.insight && <ManagementInsight insight={data.insight} simulated={simulatedInsight} />}
    </div>
  );
}
