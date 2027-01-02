import { combinedDemandDelta, respiratoryLift } from "@/tycoon/engine/areaDemand";
import { winterFloor, type WinterNotice } from "@/tycoon/engine/winter";
import { BALANCE } from "@/tycoon/balance";
import { pharmacyStatus } from "@/tycoon/engine/pharmacy";
import { quoteVolume } from "@/tycoon/engine/productSupply";
import type { Game, Product } from "@/tycoon/model";

export const FORECAST_WEEKS = 6;

export type MarketStudy = { productId: string; roomId: string; ordered: number };
type Sample = { low: number; expected: number; high: number };
export type Scenario = Sample & { price: number; weeks: Sample[] };
type Observation = {
  week: number;
  price: number;
  requested: number;
  sold: number;
  atPrice: number;
  share: number;
  portfolio: number;
};
export type MarketReport = {
  issued: number;
  from: number;
  until: number;
  price: number;
  share: number;
  portfolio: number;
  shared: boolean;
  local: boolean;
  localDelta?: number;
  rows: Scenario[];
  observations: Observation[];
};

type Signal = { base: number; until: number; delta: number; cause: string; winter?: WinterNotice };
export type ForecastInput = {
  week: number;
  price: number;
  profile: Product["profile"];
  share: number;
  portfolio: number;
  shared: boolean;
  cap: number;
  signal: Signal | null;
  announcedEnd?: number;
  demand: number;
  extra: number;
  expires: number;
  pandemic: boolean;
  // Only public contracts, patent durations and price thresholds at the decision.
  products: { selected: boolean; price: number; limit: number; patent: number }[];
};
const rules = BALANCE.areaDemand;

function prices(price: number) {
  // A formulation can exceed the manual price ceiling. Keep it as the reference only.
  if (price > 160) return [145, 160, price];
  const low = Math.max(70, price - 15),
    high = Math.min(160, price + 15);
  if (price === low) return [price, high, high + 15];
  if (price === high) return [low - 15, low, price];
  return [low, price, high];
}

/** Public observation only. No game, market seed, future readings or random generator.
 * The known signal tapers to zero. A later, unannounced cycle can go either way. */
function envelope(input: ForecastInput, offset: number, detailed: boolean) {
  const signal = input.signal;
  if (!signal) return null;
  // The published headline may be the seasonal cycle OR the emergency.
  // Separate the announced contribution before extrapolating the local trend.
  const todaySurge = respiratoryLift(input.week, input.announcedEnd);
  const todayWinter = winterFloor(signal.winter, input.week);
  const local =
    signal.delta - (signal.delta <= todayWinter ? Math.max(todayWinter, todaySurge) : todaySurge);
  const boost = respiratoryLift(input.week + offset, input.announcedEnd);
  const seasonal = winterFloor(signal.winter, input.week + offset);
  const capped = (value: number) => combinedDemandDelta(value, boost, seasonal);
  const range = (lo: number, expected: number, hi: number) => ({
    low: capped(lo),
    expected: capped(expected),
    high: capped(hi),
  });
  if (!detailed) return range(-rules.maxSwing, local, rules.maxSwing);
  // The respiratory group always opens on S1. Its headline can show the
  // event's end date in place of the underlying calendar cycle's end.
  const left =
    signal.winter || signal.cause === "Emergenza respiratoria"
      ? rules.window - 1 - ((input.week - 1) % rules.window)
      : signal.until - input.week;
  const reach = (age: number) => Math.min(age, rules.window - 1 - age) / ((rules.window - 1) / 2);
  if (offset > left) {
    const swing = Math.round(rules.maxSwing * reach((offset - left - 1) % rules.window));
    return range(-swing, 0, swing);
  }
  const age = rules.window - 1 - left;
  const now = reach(age),
    then = reach(age + offset);
  // At the seasonal floor, different positive local trends produce the
  // same public index. Keep them all possible until the cycle is observed.
  if (now > 0 && todayWinter > todaySurge && signal.delta === todayWinter) {
    const low = Math.round(rules.minSwing * then);
    const high = Math.round(rules.maxSwing * then);
    return range(low, Math.round((low + high) / 2), high);
  }
  // Rounding and overlapping news make the amplitude uncertain even before expiry.
  const magnitude = now > 0 ? Math.abs(local) / now : 0;
  const swing = now > 0 ? Math.max(rules.minSwing, Math.min(rules.maxSwing, magnitude)) : 0;
  const center = now > 0 ? Math.sign(local) * swing : 0;
  const error = now > 0 ? Math.max(3, 0.5 / now) : rules.maxSwing;
  // A saturated index is a lower bound, not an exact measurement.
  const maximum =
    signal.delta === rules.maxRise ? rules.maxSwing : Math.min(rules.maxSwing, center + error);
  return range(
    Math.round(Math.max(-rules.maxSwing, center - error) * then),
    Math.round(center * then),
    Math.round(maximum * then),
  );
}

function nextShare(input: ForecastInput, share: number, price: number, offset: number) {
  const { discountGain, markupLoss } = BALANCE.ownProduct;
  let loss = 0,
    change = 0;
  for (const p of input.products) {
    if (p.patent === offset) loss += 3;
    const list = p.selected ? price : p.price;
    if (list > p.limit) change -= markupLoss;
    else if (list < 90) change += discountGain;
  }
  const total = Math.max(0, share - loss) + change / (input.shared ? input.portfolio : 1);
  return Math.max(0, Math.min(input.cap, Math.round(total * 100) / 100));
}

/** Assume full availability. No sales or stock reservation are simulated here. */
export function forecast(input: ForecastInput, detailed = true): MarketReport {
  const rows = prices(input.price).map((price) => {
    const weeks: Sample[] = [];
    // The week spent in the Studio still trades at the existing price.
    let share = nextShare(input, input.share, input.price, 1);
    for (let offset = 2; offset <= FORECAST_WEEKS + 1; offset++) {
      const band = envelope(input, offset, detailed);
      const event = input.expires >= input.week + offset;
      const market = input.demand + (event ? input.extra : 0);
      const volume = (delta?: number, scale = 1) =>
        quoteVolume({
          price,
          profile: input.profile,
          playerShare: share,
          products: input.shared ? input.portfolio : 1,
          marketDemand:
            input.signal && delta !== undefined
              ? input.signal.base * (1 + delta / 100)
              : market * scale,
          areaDelta: delta,
          pandemicBoost: event && input.pandemic,
        }).weeklyDemand;
      const expected = volume(band?.expected);
      const uncertainty = detailed ? 0.15 : 0.3;
      const low = Math.min(expected, volume(band?.low, 1 - uncertainty));
      const high = Math.max(expected, volume(band?.high, 1 + uncertainty));
      weeks.push({ low, expected, high });
      share = nextShare(input, share, price, offset);
    }
    const sum = (key: keyof Sample) => weeks.reduce((n, w) => n + w[key], 0);
    return { price, weeks, low: sum("low"), expected: sum("expected"), high: sum("high") };
  });
  return {
    issued: input.week + 1,
    from: input.week + 2,
    until: input.week + FORECAST_WEEKS + 1,
    price: input.price,
    share: input.share,
    portfolio: input.portfolio,
    shared: input.shared,
    local: !!input.signal,
    ...(input.signal ? { localDelta: input.signal.delta } : {}),
    rows,
    observations: [],
  };
}

export function recordMarketWeek(report: MarketReport, point: Observation) {
  if (point.week === report.from + report.observations.length && point.week <= report.until)
    report.observations.push(point);
}

/** Only compare a different offer if it was used for every observed week.
 * For mixed lists the original offer is the only saved like-for-like series. */
// A pickup needs physical stock but is never a retail observation or a forecast input.
// The two scheduled rounds are at least six weeks apart, so only one fits this report.
export function marketCoverage(g: Game, p: Product, report: MarketReport, row: Scenario) {
  const remaining = row.weeks.slice(report.observations.length);
  const low = remaining.reduce((s, w) => s + w.low, 0);
  const high = remaining.reduce((s, w) => s + w.high, 0);
  const booking = pharmacyStatus(g);
  const pickup =
    booking?.product.id === p.id &&
    booking.next !== undefined &&
    booking.next > g.week &&
    booking.next >= report.from &&
    booking.next <= report.until
      ? { week: booking.next, units: booking.terms.units }
      : null;
  const stock = p.stock ?? 0;
  const needed = pickup?.units ?? 0;
  const short = (requested: number) => Math.max(0, requested + needed - stock);
  const gap = p.productionMode === "outsource" ? null : { low: short(low), high: short(high) };
  return { stock, low, high, pickup, gap };
}

export function reportResult(report: MarketReport, price = report.price) {
  const points = report.observations;
  const selected =
    points.length && points.every((v) => v.price === price)
      ? report.rows.find((r) => r.price === price)
      : undefined;
  const row = selected ?? report.rows.find((r) => r.price === report.price)!;
  const series = points.map((v) => (row.price === report.price ? v.atPrice : v.requested));
  const samples = row.weeks.slice(0, points.length);
  const low = samples.reduce((s, v) => s + v.low, 0),
    high = samples.reduce((s, v) => s + v.high, 0);
  const expected = samples.reduce((s, v) => s + v.expected, 0);
  const observed = series.reduce((s, n) => s + n, 0);
  const reconstructed = row.price === report.price && points.some((v) => v.price !== report.price);
  return {
    row,
    series,
    reconstructed,
    low,
    high,
    expected,
    observed,
    error: observed - expected,
    requested: points.reduce((s, v) => s + v.requested, 0),
    sold: points.reduce((s, v) => s + v.sold, 0),
    changedPrice: points.some((v) => v.price !== report.price),
    changedPortfolio: points.some((v) => v.portfolio !== report.portfolio),
    changedShare: points.some((v) => v.share !== report.share),
    complete: points.length === FORECAST_WEEKS,
  };
}

const whole = (n: number, min = 0, max = 1e6) => Number.isSafeInteger(n) && n >= min && n <= max;
const validShare = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;
function validReport(r: MarketReport, week: number) {
  if (
    !r ||
    !whole(r.issued, 1, week) ||
    r.from !== r.issued + 1 ||
    r.until !== r.issued + FORECAST_WEEKS ||
    !whole(r.price, 70, BALANCE.ownProduct.formulationMaxPrice) ||
    !validShare(r.share) ||
    !whole(r.portfolio, 1) ||
    typeof r.shared !== "boolean" ||
    typeof r.local !== "boolean" ||
    (r.localDelta !== undefined && !whole(r.localDelta, -rules.maxSwing, rules.maxRise)) ||
    !Array.isArray(r.rows) ||
    r.rows.length !== 3 ||
    !Array.isArray(r.observations) ||
    r.observations.length !== Math.min(FORECAST_WEEKS, week - r.issued)
  )
    return false;
  const options = prices(r.price);
  return (
    r.rows.every(
      (row, i) =>
        row &&
        row.price === options[i] &&
        Array.isArray(row.weeks) &&
        row.weeks.length === FORECAST_WEEKS &&
        row.weeks.every(
          (w) => w && whole(w.low) && whole(w.expected, w.low) && whole(w.high, w.expected),
        ) &&
        (["low", "expected", "high"] as const).every(
          (key) => row[key] === row.weeks.reduce((n, w) => n + w[key], 0),
        ),
    ) &&
    r.observations.every(
      (v, i) =>
        v &&
        v.week === r.from + i &&
        whole(v.price, 70, BALANCE.ownProduct.formulationMaxPrice) &&
        validShare(v.share) &&
        whole(v.portfolio, 1) &&
        whole(v.requested) &&
        whole(v.atPrice) &&
        whole(v.sold, 0, v.requested) &&
        (v.price !== r.price || v.requested === v.atPrice),
    )
  );
}

export function restoreStudies(g: Game) {
  const enabled = g.layoutVersion === 2 && g.tech.includes("scenari-mercato");
  for (const p of g.products)
    if (!enabled || !p.marketReport || !validReport(p.marketReport, g.week)) delete p.marketReport;
  const task = g.marketStudy;
  const product = task && g.products.find((p) => p.id === task.productId);
  if (
    !enabled ||
    !task ||
    !whole(task.ordered, 1, g.week) ||
    !product ||
    (product.marketReport && !reportResult(product.marketReport).complete) ||
    !g.rooms.some((r) => r.id === task.roomId && r.type === "devstudio" && !r.devStudy)
  )
    delete g.marketStudy;
}
