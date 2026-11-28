import type { ReadinessDimensionId, ReadinessInsight, ReadinessMetric } from "@/lib/readiness";

const recommendations: Record<ReadinessDimensionId, string> = {
  "business-value": "Mit den Fachbereichen konkrete KI-Anwendungsfälle sammeln und ihren erwarteten Nutzen bewerten.",
  "data-availability": "Für einen konkreten KI-Anwendungsfall prüfen, welche Daten verfügbar sind und ob ihre Qualität ausreicht.",
  "technology-readiness": "An einem konkreten KI-Anwendungsfall prüfen, ob die vorhandenen Systeme und Werkzeuge geeignet sind.",
  "people-skills": "KI-Schulungen und praktische Anwendungsmöglichkeiten gezielt prüfen, um Mitarbeitende besser auf den Einsatz von KI vorzubereiten.",
};

const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function getReadinessInsight(metrics: readonly ReadinessMetric[]): ReadinessInsight | null {
  const [first, ...rest] = metrics;
  if (!first) return null;

  const lowest = rest.reduce((selected, metric) => metric.value < selected.value ? metric : selected, first);
  let summary = `Am niedrigsten bewertet ist „${lowest.name}“ mit ${numberFormat.format(lowest.value)} von 100 Punkten.`;

  if (lowest.target) {
    const gap = lowest.target.value - lowest.value;
    summary += gap > 0
      ? ` Zum Ziel ${gap === 1 ? "fehlt" : "fehlen"} ${numberFormat.format(gap)} ${gap === 1 ? "Punkt" : "Punkte"}.`
      : " Der hinterlegte Zielwert ist erreicht.";
  }

  return { dimensionId: lowest.id, summary, recommendation: recommendations[lowest.id] };
}
