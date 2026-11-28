import type { MetricTone } from "./dashboard";
import { adoptionKpi, getDepartmentStatus, type DepartmentStatus } from "./department-comparison";

type HeatmapCell = { value: number | null; tone?: MetricTone; label?: string };

const usageBands: Record<DepartmentStatus, { tone: MetricTone; label: string }> = {
  "on-target": { tone: "good", label: "At or above target" },
  watch: { tone: "medium", label: "Below target" },
  "action-needed": { tone: "attention", label: "Needs attention" },
};

const shareLabels = { lower: "Smaller share", middle: "Middle range", higher: "Larger share" } as const;

export function getUsageHeatmapCell(usage: number | null): HeatmapCell {
  if (usage === null) return { value: null };

  const value = Math.round(usage);
  return { value, ...usageBands[getDepartmentStatus(value, adoptionKpi)] };
}

export function getShareHeatmapCells(shares: readonly (number | null)[], greenBand: "lower" | "higher"): HeatmapCell[] {
  const values = shares.map((share) => share === null ? null : Math.round(share));
  const available = values.filter((value) => value !== null);
  const minimum = Math.min(...available);
  const range = Math.max(...available) - minimum;

  return values.map((value) => {
    if (value === null) return { value };

    const position = range === 0 ? 0.5 : (value - minimum) / range;
    const band = position < 1 / 3 ? "lower" : position < 2 / 3 ? "middle" : "higher";
    const tone = band === "middle" ? "medium" : band === greenBand ? "good" : "attention";
    return { value, tone, label: shareLabels[band] };
  });
}
