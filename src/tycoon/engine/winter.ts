import { restorePharmacy, seasonalProduct, type PharmacyBooking } from "@/tycoon/engine/pharmacy";
import { BALANCE } from "@/tycoon/balance";
import { seedFromString } from "@/tycoon/engine/foundation";
import type { Game } from "@/tycoon/model";

const calendar = BALANCE.winter;
export type WinterNotice = { notice: number; level: "mild" | "strong" };
export type WinterEpisode = WinterNotice & {
  pharmacy?: PharmacyBooking;
  prepared?: { week: number; units: number; cost: number };
  units: number;
  extraCost: number;
  productWeeks: number;
  requested: number;
  sold: number;
  delivered: number;
  late: number;
  urgent: number;
  urgentLate: number;
  closingStock?: number;
};

export function winterDates(e: WinterNotice) {
  const prices = e.notice + calendar.prices;
  const peak = e.notice + calendar.peak;
  const retreat = e.notice + calendar.retreat;
  const close = e.notice + calendar.close;
  return { prices, peak, retreat, close, ...calendar[e.level] };
}
export const winterUntil = (e: WinterNotice) => e.notice + calendar.close - 1;
export function winterPhase(e: WinterNotice, week: number) {
  const { prices, peak, retreat, close } = winterDates(e);
  return week < e.notice
    ? "before"
    : week < prices
      ? "notice"
      : week < peak
        ? "rising"
        : week < retreat
          ? "peak"
          : week < close
            ? "easing"
            : "closed";
}
/** The winter notice is a public commitment, not a forecast of a hidden market draw. */
export function winterFloor(e: WinterNotice | undefined, week: number) {
  if (!e) return 0;
  const { prices, peak, retreat, close, lift } = winterDates(e);
  if (week < prices || week >= close) return 0;
  if (week < peak) return Math.round((lift * (1 + week - prices)) / (1 + peak - prices));
  if (week >= retreat) return Math.round((lift * (close - week)) / (1 + close - retreat));
  return lift;
}
export function winterMultiplier(e: WinterNotice | undefined, week: number) {
  if (!e) return 1;
  const { prices, retreat, surcharge } = winterDates(e);
  return week >= prices && week < retreat ? 1 + surcharge / 100 : 1;
}
function scheduled(week: number) {
  return week >= calendar.notice && (week - calendar.notice) % calendar.year === 0;
}
function levelFor(market: number, notice: number) {
  const year = (notice - calendar.notice) / calendar.year;
  return seedFromString("riviera:" + market + ":" + year) % 100 < 50 ? "mild" : "strong";
}
export function announceWinter(g: Game) {
  if (
    g.demandVersion !== 1 ||
    g.marketSeed === undefined ||
    g.stats.batches < 1 ||
    !scheduled(g.week)
  )
    return;
  g.winter = {
    notice: g.week,
    level: levelFor(g.marketSeed, g.week),
    units: 0,
    extraCost: 0,
    productWeeks: 0,
    requested: 0,
    sold: 0,
    delivered: 0,
    late: 0,
    urgent: 0,
    urgentLate: 0,
  };
}
export function restoreWinter(g: Game) {
  const e = g.winter;
  if (!e) {
    delete g.winter;
    return;
  }
  const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
  const p = e.prepared;
  if (
    g.demandVersion !== 1 ||
    g.marketSeed === undefined ||
    !valid(e.notice) ||
    !scheduled(e.notice) ||
    e.notice > g.week ||
    g.week >= e.notice + calendar.year ||
    e.level !== levelFor(g.marketSeed, e.notice) ||
    ![
      e.units,
      e.extraCost,
      e.productWeeks,
      e.requested,
      e.sold,
      e.delivered,
      e.late,
      e.urgent,
      e.urgentLate,
    ].every(valid) ||
    e.sold > e.requested ||
    e.late > e.delivered ||
    e.urgent > e.delivered ||
    e.urgentLate > Math.min(e.late, e.urgent) ||
    (p !== undefined &&
      (!p ||
        !valid(p.week) ||
        p.week > g.week ||
        winterPhase(e, p.week) !== "notice" ||
        !valid(p.units) ||
        p.units < 1 ||
        p.units > calendar.reserve ||
        !valid(p.cost) ||
        p.cost < 1)) ||
    (g.week > winterUntil(e) ? !valid(e.closingStock!) : e.closingStock !== undefined)
  )
    delete g.winter;
  else restorePharmacy(g);
}
/** Only the additional part actually paid, net of simultaneous general price increases. */
export function countPurchase(g: Game, units: number, extra: number) {
  const e = g.winter;
  if (
    !e ||
    g.week <= e.notice ||
    g.week > winterUntil(e) ||
    units <= 0 ||
    extra <= 0 ||
    !Number.isSafeInteger(extra)
  )
    return;
  e.units += units;
  e.extraCost += extra;
}
export function closeWinterWeek(g: Game, previous: Game) {
  const e = g.winter;
  if (!e) return;
  const { prices, close } = winterDates(e);
  if (g.week === close) {
    e.closingStock = previous.api;
    return;
  }
  if (g.week < prices || g.week >= close) return;
  for (const p of g.products) {
    if (!seasonalProduct(p)) continue;
    const sale = p.lastSale;
    if (sale?.week !== g.week) continue;
    e.productWeeks++;
    e.requested += sale.requested;
    e.sold += sale.fromStock + sale.external;
  }
  const report = g.productionReport;
  if (report?.week !== g.week) return;
  for (const d of report.deliveries) {
    if (!d.clientId || d.onTime === undefined) continue;
    e.delivered++;
    if (!d.onTime) e.late++;
    const job = previous.jobs.find((j) => j.id === d.jobId);
    if (job?.contractKind === "rush" || (!job?.contractKind && job?.clauses.rush)) {
      e.urgent++;
      if (!d.onTime) e.urgentLate++;
    }
  }
}
export function winterNews(g: Game) {
  const e = g.winter;
  if (!e) return null;
  const { prices, peak, retreat, close, surcharge } = winterDates(e);
  if (g.week === e.notice)
    return {
      title: "L’inverno della Riviera",
      detail: `Materiali base +${surcharge}% da S${prices}. Preparati in Contratti.`,
    };
  if (g.week === prices)
    return {
      title: "Materiali base più cari",
      detail: `Il rincaro invernale termina a S${retreat - 1}. Controlla gli ordini.`,
    };
  if (g.week === peak)
    return {
      title: "Picco d’inverno",
      detail: `Fino a S${retreat - 1}. Verifica le scadenze prima di firmare.`,
    };
  if (g.week === retreat)
    return {
      title: "Finito il rincaro invernale",
      detail:
        g.mod && g.mod.apiMul > 1
          ? "Resta il rincaro generale dei materiali."
          : "La spinta stagionale si riduce.",
    };
  if (g.week === close)
    return {
      title: "L’inverno in cifre",
      detail: `${e.delivered - e.late} lotti puntuali su ${e.delivered}. Resoconto in Contratti.`,
    };
  return null;
}
