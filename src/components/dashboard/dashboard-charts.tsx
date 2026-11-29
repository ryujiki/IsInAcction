import { useId } from "react";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import type { ChartPoint } from "@/lib/dashboard-scenario";
import { Card } from "./dashboard-cards";
import styles from "./dashboard.module.css";

type AxisRange = readonly [minimum: number, maximum: number, step: number];
type Format = (value: number) => string;
const monthNumber = (period: string) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5));

function chartAxis(values: readonly number[], [min, max, step]: AxisRange) {
  const floor = Math.min(min, Math.floor(Math.min(...values) / step) * step);
  const ceiling = Math.max(max, Math.ceil(Math.max(...values) / step) * step);
  const intervals = Math.min(Math.ceil((ceiling - floor) / step), 10);
  return {
    ticks: Array.from({ length: intervals + 1 }, (_, index) => ceiling - (ceiling - floor) * index / intervals),
    y: (value: number) => (ceiling - value) / (ceiling - floor) * 100,
  };
}

function Axis({ ticks, format }: { ticks: readonly number[]; format: Format }) {
  return (
    <div className={styles.chartAxis} aria-hidden="true">
      {ticks.map((value, index) => (
        <span key={value} style={{ top: index / (ticks.length - 1) * 100 + "%" }}>{format(value)}</span>
      ))}
    </div>
  );
}

function GridLines({ ticks }: { ticks: readonly number[] }) {
  return (
    <g className={styles.gridLines}>
      {ticks.map((value, index) => {
        const y = index / (ticks.length - 1) * 100;
        return <line key={value} x1="0" x2="100" y1={y} y2={y} vectorEffect="non-scaling-stroke" />;
      })}
    </g>
  );
}

export function TrendCard({
  copy, points, title, description, help, emptyMessage = "No trend reported.", range, format, axisFormat = format, area = false,
  latestBadge, change, changeInHeader = false, shareOfCompany, wideAxis = false,
}: {
  copy: DashboardCopy;
  points: readonly ChartPoint[];
  title: string;
  description?: string;
  help?: string;
  emptyMessage?: string;
  range: AxisRange;
  format: Format;
  axisFormat?: Format;
  area?: boolean;
  latestBadge?: "blue" | "green";
  change?: "points" | "percent" | "comparison";
  changeInHeader?: boolean;
  shareOfCompany?: number | null;
  wideAxis?: boolean;
}) {
  const fillId = useId();
  const entries = [...points].sort((first, second) => first.period.localeCompare(second.period));
  const categories = [...new Set(entries.map((row) => row.category))];
  const periods = [...new Set(entries.map((row) => row.period))];
  const labels = periods.length > 5 ? [periods[0], periods[Math.floor((periods.length - 1) / 2)], periods.at(-1)!] : periods;
  const firstMonth = monthNumber(periods[0] ?? "");
  const monthSpan = monthNumber(periods.at(-1) ?? "") - firstMonth;
  const x = (period: string) => monthSpan > 0 ? 6 + (monthNumber(period) - firstMonth) / monthSpan * 88 : 50;
  const axis = chartAxis(entries.map((row) => row.value), range);
  const series = categories.map((name) => ({
    name,
    points: entries.filter((row) => row.category === name).map((row) => ({
      ...row,
      x: x(row.period),
      y: axis.y(row.value),
      label: copy.month(row.period) + " · " + (row.precision === "chart_estimate" ? "≈" : "") + format(row.value),
    })),
  }));
  const first = series[0]?.points[0];
  const latest = series[0]?.points.at(-1);
  const comparison = change === "comparison" && latest
    ? series[1]?.points.find(({ period }) => period === latest.period)
    : undefined;
  const baseline = change === "comparison" ? comparison : first;
  const delta = baseline && latest && change && (change !== "percent" || baseline.value !== 0)
    ? change === "percent" ? (latest.value - baseline.value) / baseline.value * 100 : latest.value - baseline.value
    : null;
  const formatChange = change === "points" ? (value: number) => copy.t("{change} pp", { change: copy.number(value) })
    : change === "comparison" ? format : copy.percent;
  const signedChange = delta === null ? null : (delta >= 0 ? "+" : "−") + formatChange(Math.abs(delta));
  const changeBadge = baseline && delta !== null && signedChange !== null ? (
    <p className={styles.changeBadge} data-favorable={change === "points" ? delta <= 0 : delta >= 0}>
      {comparison
        ? copy.t("{change} vs. {category}", { change: signedChange, category: copy.t(comparison.category) })
        : copy.t("{change} since {month}", { change: signedChange, month: copy.month(baseline.period) })}
    </p>
  ) : null;
  const summarizeInHeader = changeInHeader && !!latestBadge && !!latest && !!changeBadge;
  const className = summarizeInHeader ? styles.chartCard + " " + styles.summaryTrend : styles.chartCard;
  const summary = series.map(({ name, points }) => (name ? copy.t(name) + " · " : "") + points.map((point) => point.label).join(", ")).join(". ");
  const legend = categories.length > 1 ? (
    <div className={styles.trendLegend}>
      {categories.map((label, index) => <span key={label} data-comparison={index > 0 || undefined}>{copy.t(label)}</span>)}
    </div>
  ) : undefined;

  return (
    <Card
      className={className}
      title={title}
      description={description}
      help={help}
      copy={copy}
      headerAside={latestBadge && latest ? (
        <div className={styles.chartBadges}>
          {legend}
          {shareOfCompany != null && <small>{copy.t("{share} of company total", { share: copy.percent(shareOfCompany) })}</small>}
          <span className={styles.latestBadge} data-color={latestBadge} aria-label={copy.t("Latest value") + " · " + latest.label}>
            {(summarizeInHeader ? axisFormat : format)(latest.value)}
          </span>
          {summarizeInHeader && changeBadge}
        </div>
      ) : legend}
    >
      {!summarizeInHeader && changeBadge}
      {entries.length === 0 ? <p className={styles.emptyCard}>{copy.t(emptyMessage)}</p> : (
        <figure className={styles.cartesian} data-wide-axis={wideAxis || undefined} role="img" aria-label={summary}>
          <Axis ticks={axis.ticks} format={axisFormat} />
          <div className={styles.plot} aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              <GridLines ticks={axis.ticks} />
              {area && (
                <defs>
                  <linearGradient id={fillId} x2="0" y2="100%">
                    <stop stopColor="#86baf6" stopOpacity=".53" />
                    <stop offset="1" stopColor="#dceafb" stopOpacity=".45" />
                  </linearGradient>
                </defs>
              )}
              {series.map(({ name, points }, index) => {
                const line = points.map((point) => point.x + "," + point.y).join(" ");
                return (
                  <g key={name} className={styles.trendLine} data-comparison={index > 0 || undefined}>
                    {area && index === 0 && <polygon points={points[0].x + ",100 " + line + " " + points.at(-1)?.x + ",100"} fill={"url(#" + fillId + ")"} />}
                    <polyline points={line} vectorEffect="non-scaling-stroke" />
                  </g>
                );
              })}
            </svg>
            {series.map(({ name, points }, index) => points.map((point) => (
              <span
                key={name + point.period} className={styles.chartMarker} data-comparison={index > 0 || undefined}
                style={{ left: point.x + "%", top: point.y + "%" }} title={point.label}
              />
            )))}
          </div>
          <div className={styles.chartLabels} aria-hidden="true">
            {labels.map((period) => (
              <time key={period} dateTime={period} style={{ left: x(period) + "%" }}>
                <span>{copy.month(period)}</span>
                <span className={styles.shortChartMonth}>{copy.shortMonth(period)}</span>
              </time>
            ))}
          </div>
        </figure>
      )}
    </Card>
  );
}

export function BarComparisonCard({ copy, title, description, help, rows, range, format, milestones = false, wideAxis = false }: {
  copy: DashboardCopy;
  title: string;
  description?: string;
  help?: string;
  rows: readonly { category: string; value: number | null }[];
  range: AxisRange;
  format: Format;
  milestones?: boolean;
  wideAxis?: boolean;
}) {
  const values = rows.flatMap(({ value }) => value === null ? [] : [value]);
  const axis = chartAxis(values, range);
  const colors = milestones ? ["muted", "blue", "green"] : ["blue", "muted"];

  return (
    <Card className={styles.chartCard} title={title} description={description} help={help} copy={copy}>
      {values.length === 0 ? <p className={styles.emptyCard}>{copy.t("No comparison reported.")}</p> : (
        <figure className={styles.cartesian} data-wide-axis={wideAxis || undefined} role="img"
          aria-label={rows.map((row) => copy.t(row.category) + " " + (row.value === null ? "—" : format(row.value))).join(", ")}>
          <Axis ticks={axis.ticks} format={format} />
          <div className={styles.plot} aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><GridLines ticks={axis.ticks} /></svg>
            <div className={styles.revenueBars}>
              {rows.map(({ category, value }, index) => {
                const y = axis.y(value ?? 0);
                const zero = axis.y(0);
                return (
                  <div key={category}>
                    <div className={styles.revenueBar} data-color={colors[index]} style={{ top: Math.min(y, zero) + "%", height: Math.abs(zero - y) + "%" }}>
                      <strong>{value === null ? "—" : format(value)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className={styles.revenueLabels} aria-hidden="true">
            {rows.map(({ category }) => <span key={category}>{copy.t(category)}</span>)}
          </div>
        </figure>
      )}
    </Card>
  );
}
