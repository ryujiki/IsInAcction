import { useId } from "react";
import styles from "./kpi-detail.module.css";

const ticks = [100, 80, 60, 40, 20, 0];
const number = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function KpiTrendChart({ caption, series, unit = "%", compact = false }: {
  caption: string;
  series: readonly { month: string; rate: number }[];
  unit?: "%" | "Pkt.";
  compact?: boolean;
}) {
  const fillId = useId();
  if (series.length < 2) return null;

  const points = series.map(({ month, rate }, index) => ({
    month,
    rate,
    x: (index + .5) / series.length * 100,
    y: 100 - rate,
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const area = `${points[0].x},100 ${line} ${points[points.length - 1].x},100`;
  const spokenUnit = unit === "%" ? "Prozent" : "Punkte";
  const description = points.map(({ month, rate }) => `${month} ${number.format(rate)} ${spokenUnit}`).join(", ");
  const pointUnit = compact && unit === "Pkt." ? "" : ` ${unit}`;

  return (
    <figure className={styles.chart} data-compact={compact || undefined}>
      <figcaption>{caption}</figcaption>
      <div className={styles.chartGrid} role="img" aria-label={description}>
        <div className={styles.axis} aria-hidden="true">
          {ticks.map((tick) => <span key={tick} style={{ top: `${100 - tick}%` }}>{tick} {unit}</span>)}
        </div>
        <div className={styles.plot} aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
                <stop stopColor="var(--trend-fill, #4f99d3)" stopOpacity=".42" />
                <stop offset="1" stopColor="var(--trend-fade, #dceefa)" stopOpacity=".5" />
              </linearGradient>
            </defs>
            {ticks.map((tick) => (
              <line key={tick} x1="0" x2="100" y1={100 - tick} y2={100 - tick} vectorEffect="non-scaling-stroke" />
            ))}
            <polygon points={area} fill={`url(#${fillId})`} />
            <polyline points={line} fill="none" stroke="var(--trend-line, #276ba6)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map(({ month, rate, x, y }) => (
            <span key={month} className={styles.plotPoint} style={{ left: `${x}%`, top: `${y}%` }}>
              <span>{number.format(rate)}{pointUnit}</span>
            </span>
          ))}
        </div>
        <div className={styles.months} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
          {points.map(({ month }) => (
            <span key={month}>
              <span className={styles.longMonth}>{month}</span>
              <span className={styles.shortMonth}>{month.length > 3 ? `${month.slice(0, 3)}.` : month}</span>
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
