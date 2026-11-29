import { getObservations, getValue, share, sumAvailable, type DashboardMetric, type Observation } from "./dashboard";

export type AmountLine = { category: string; value: number | null; seats?: number; unitPrice?: number | null };
export type ChartPoint = Pick<Observation, "category" | "period" | "value" | "precision">;

const sumLines = (lines: readonly AmountLine[]) => sumAvailable(lines.map((line) => line.value));
const currencyValue = (value: number) => Math.round(value * 100) / 100;

export function trendPoints(rows: readonly Observation[], metric: DashboardMetric) {
  return getObservations(rows, metric).filter((row) => row.period !== "").sort((first, second) => first.period.localeCompare(second.period));
}

export function getMarketingInteractions(rows: readonly Observation[], reference: readonly Observation[]) {
  const counts = trendPoints(rows, "content-interactions");
  if (counts.length > 0) return { points: counts, referenceImpressions: null };

  const referenceImpressions = 1_000;
  const points = trendPoints(reference, "engagement-rate").map((point) => ({
    ...point,
    value: Math.round(point.value * referenceImpressions / 100),
  }));
  return { points, referenceImpressions };
}

function aggregateCounts(rows: readonly Observation[], metric: DashboardMetric) {
  const counts = new Map<string, number>();
  for (const row of getObservations(rows, metric)) {
    counts.set(row.category, (counts.get(row.category) ?? 0) + row.value);
  }
  return counts;
}

export function summarizePeople(rows: readonly Observation[], employees: number | null, activeUsers: number | null) {
  const skills = [...aggregateCounts(rows, "skill-count")].map(([category, count]) => ({ category, count }));
  const skillResponses = sumAvailable(skills.map(({ count }) => count));
  const ratings = [...aggregateCounts(rows, "rating-count")];
  const responses = sumAvailable(ratings.map(([, count]) => count));
  const scoreSum = sumAvailable(ratings.map(([level, count]) => /^[1-5]$/.test(level) ? Number(level) * count : null));
  const tools = [...aggregateCounts(rows, "tool-users")].map(([category, count]) => ({
    category,
    rate: employees === null ? null : share(count, employees),
  }));

  return {
    employees,
    activeUsers,
    usage: employees === null || activeUsers === null ? null : share(activeUsers, employees),
    skills: { total: skillResponses, categories: skills.map((skill) => ({ ...skill, percent: share(skill.count, skillResponses ?? 0) })) },
    satisfaction: { value: responses && scoreSum !== null ? scoreSum / responses : null, responses },
    tools,
  };
}

export function summarizeCosts(rows: readonly Observation[]) {
  const licenseItems: AmountLine[] = getObservations(rows, "license-seats").map(({ category, value: seats }) => {
    const unitPrice = getValue(rows, "license-price", category);
    return { category, seats, unitPrice, value: unitPrice === null ? null : currencyValue(seats * unitPrice) };
  });
  const software = [...licenseItems, ...getObservations(rows, "software-amount")];
  const investments = getObservations(rows, "investment-amount");
  const softwareTotal = sumLines(software);
  const investmentTotal = sumLines(investments);
  const firstYear = softwareTotal === null || investmentTotal === null ? null : currencyValue(softwareTotal * 12 + investmentTotal);
  return { software, investments, softwareTotal, investmentTotal, firstYear };
}

export function getLaborValue(rows: readonly Observation[], hours: number | null) {
  const rate = getValue(rows, "hourly-labor-cost");
  return hours === null || rate === null ? null : currencyValue(hours * rate);
}

export function getScenarioPurchase(rows: readonly Observation[]) {
  const amounts = getObservations(rows, "purchase-quantity").map(({ category, value: quantity }) => {
    const withAi = getValue(rows, "purchase-unit-with", category);
    const withoutAi = getValue(rows, "purchase-unit-without", category);
    return {
      category,
      withAi: withAi === null ? null : currencyValue(quantity * withAi),
      withoutAi: withoutAi === null ? null : currencyValue(quantity * withoutAi),
    };
  });
  const withAi = sumAvailable(amounts.map((row) => row.withAi));
  const withoutAi = sumAvailable(amounts.map((row) => row.withoutAi));
  return { amounts, withAi, withoutAi, difference: withAi === null || withoutAi === null ? null : currencyValue(withoutAi - withAi) };
}

export function getProcessTimes(rows: readonly Observation[], unit: "hours" | "days") {
  return getObservations(rows, `process-before-${unit}`).map(({ category, value: before }) => ({
    category, before, withAi: getValue(rows, `process-with-${unit}`, category),
  }));
}

function rateForPeriod(rows: readonly Observation[], numerator: DashboardMetric, denominator: DashboardMetric, period: string) {
  const count = getValue(rows, numerator, "", period);
  const total = getValue(rows, denominator, "", period);
  return count === null || total === null ? null : share(count, total);
}

export function rateTrend(rows: readonly Observation[], numerator: DashboardMetric, denominator: DashboardMetric): ChartPoint[] {
  return trendPoints(rows, numerator).flatMap((row) => {
    const total = getValue(rows, denominator, row.category, row.period);
    const rate = total === null ? null : share(row.value, total);
    return rate === null ? [] : [{ ...row, value: rate }];
  });
}

export function getDefectSavings(rows: readonly Observation[], period: string) {
  const units = getValue(rows, "units-produced", "", period);
  const faulty = getValue(rows, "faulty-units", "", period);
  const unitCost = getValue(rows, "unit-defect-cost");
  const baselineRate = rateTrend(rows, "faulty-units", "units-produced")[0]?.value ?? null;
  return units === null || faulty === null || unitCost === null || baselineRate === null
    ? null
    : currencyValue((Math.round(units * baselineRate / 100) - faulty) * unitCost);
}

export function getTransportCosts(rows: readonly Observation[], period: string) {
  const miles = getValue(rows, "transport-miles", "", period);
  const rate = getValue(rows, "transport-mile-price");
  const extras = getObservations(rows, "transport-amount").filter((row) => row.period === period);
  const freight = miles === null || rate === null ? null : currencyValue(miles * rate);
  const lines = [{ category: "Freight and carrier fees", value: freight }, ...extras];
  return { lines, total: extras.length > 0 ? sumLines(lines) : null };
}

export function getTransportSavings(rows: readonly Observation[], period: string) {
  const miles = getValue(rows, "transport-miles", "", period);
  const unchangedRoutes = getValue(rows, "unoptimized-miles", "", period);
  const rate = getValue(rows, "transport-mile-price");
  return miles === null || unchangedRoutes === null || rate === null ? null : currencyValue((unchangedRoutes - miles) * rate);
}

export function getLogisticsComparisons(rows: readonly Observation[], period: string) {
  const miles = trendPoints(rows, "transport-miles");
  const baseline = miles[0]?.period ?? "";
  const factor = getValue(rows, "linehaul-emission-factor");
  const emissions = (distance: number | null) => factor === null || distance === null ? null : distance * factor / 1000;
  const deliveryRate = (month: string) => rateForPeriod(rows, "on-time-deliveries", "deliveries", month);
  const inventoryAccuracy = (month: string) => {
    const deviation = rateForPeriod(rows, "inventory-absolute-error", "inventory-actual", month);
    return deviation === null ? null : Math.max(0, 100 - deviation);
  };
  return {
    emissions: [
      emissions(miles[0]?.value ?? null),
      emissions(getValue(rows, "transport-miles", "", period)),
      emissions(getValue(rows, "transport-mile-target")),
    ],
    delivery: [deliveryRate(baseline), deliveryRate(period), getValue(rows, "operating-target-rate", "On-Time Delivery")],
    inventory: [inventoryAccuracy(baseline), inventoryAccuracy(period), getValue(rows, "operating-target-rate", "Inventory Forecast Accuracy")],
  };
}
