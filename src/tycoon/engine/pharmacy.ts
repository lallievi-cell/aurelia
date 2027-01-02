import { BALANCE } from "@/tycoon/balance";
import { seedFromString } from "@/tycoon/engine/foundation";
import { postCash } from "@/tycoon/engine/cash";
import type { Game, Product } from "@/tycoon/model";

export type PharmacyPlan = "departure" | "rounds";
export type PharmacyBooking = {
  version: 1;
  plan: PharmacyPlan;
  productId: string;
  signed: number;
  // Snapshot after regular sales. One per appointment, including failed collections.
  available: number[];
};
const rules = BALANCE.pharmacyV1;
const districts = [
  {
    name: "Farmacie delle Isole",
    single: "Traghetto",
    split: "Due battelli",
    detail: "Le isole aspettano la prima nave. I battelli passano anche dopo.",
  },
  {
    name: "Farmacie di Valchiara",
    single: "Funivia",
    split: "Due navette",
    detail: "In montagna la funivia porta tutto insieme. Le navette tornano al picco.",
  },
  {
    name: "Farmacie della Riviera",
    single: "Treno diretto",
    split: "Due furgoni",
    detail: "Il treno serve la costa in una volta. I furgoni fanno due giri.",
  },
] as const;
export const seasonalProduct = (p: Product) =>
  p.indication === "Respiratorio" || p.indication === "Infezioni";
export function pharmacyWindow(g: Game) {
  const e = g.winter;
  if (
    !e ||
    g.week < e.notice ||
    g.week >= e.notice + BALANCE.winter.prices ||
    e.pharmacy ||
    g.distress?.bankrupt ||
    !g.products.some(seasonalProduct)
  )
    return false;
  return g.demandVersion === 1 && g.marketSeed !== undefined;
}
// Separate deterministic stream. Looking at an offer must never re-roll another event.
// The district rotates. Quantity, lead time and the preferred service vary independently.
export function pharmacyTerms(g: Game, plan: PharmacyPlan) {
  const e = g.winter;
  if (!e || g.marketSeed === undefined || (plan !== "departure" && plan !== "rounds")) return null;
  const year = (e.notice - BALANCE.winter.notice) / BALANCE.winter.year;
  const district = districts[(seedFromString("coast:" + g.marketSeed) + year) % districts.length]!;
  const draw = (key: string) =>
    seedFromString("delivery:1:" + g.marketSeed + ":" + e.notice + ":" + key);
  const preferred = (draw("priority") % 2 === 0) === (plan === "departure");
  const service = rules[plan];
  const index = draw(plan + ":load") % service.units.length;
  const units = service.units[index]!;
  const price = units * (service.unitPrice + (preferred ? rules.preferredUnitBonus : 0));
  const first = e.notice + service.slots[draw(plan + ":date") % service.slots.length]!;
  const dates = plan === "departure" ? [first] : [first, e.notice + rules.rounds.last];
  return {
    plan,
    district,
    title: plan === "departure" ? district.single : district.split,
    units,
    price,
    dates,
    fee: service.fee,
    total: price * dates.length,
  };
}
export function pharmacyStatus(g: Game) {
  const b = g.winter?.pharmacy;
  if (
    !b ||
    !Array.isArray(b.available) ||
    b.available.length > 2 ||
    b.available.some((n) => !Number.isSafeInteger(n) || n < 0 || n > BALANCE.ownProduct.maxStock)
  )
    return null;
  const terms = pharmacyTerms(g, b.plan);
  const product = g.products.find((p) => p.id === b.productId && seasonalProduct(p));
  if (!terms || !product) return null;
  const delivered = b.available.filter((n) => n >= terms.units).length;
  const paid = delivered * terms.price;
  const next = terms.dates[b.available.length];
  return { product, terms, delivered, paid, next, available: b.available };
}
export function restorePharmacy(g: Game) {
  const e = g.winter;
  if (!e || e.pharmacy === undefined) return;
  const b = e.pharmacy;
  const s = pharmacyStatus(g);
  if (
    !b ||
    b.version !== 1 ||
    !s ||
    !Number.isSafeInteger(b.signed) ||
    b.signed < e.notice ||
    b.signed >= e.notice + BALANCE.winter.prices ||
    b.signed > g.week ||
    b.available.length !== s.terms.dates.filter((w) => w <= g.week).length
  )
    delete e.pharmacy;
}
export function pharmacyBlock(g: Game, productId: string, plan: PharmacyPlan) {
  if (!pharmacyWindow(g)) return "Le prenotazioni per questo inverno sono chiuse.";
  const terms = pharmacyTerms(g, plan);
  const p = g.products.find((p) => p.id === productId && seasonalProduct(p));
  if (!terms || !p) return "Scegli un prodotto richiesto dalle farmacie.";
  if (g.playerShare < 0.005) return "Recupera clienti abbassando il prezzo prima di impegnarti.";
  if (p.productionMode === "outsource")
    return "Per aderire, scegli Produci in casa in Bilancio → Mercato.";
  if (g.cash < terms.fee) return "Cassa insufficiente per il trasporto.";
  return null;
}
export function signPharmacy(g: Game, productId: string, plan: PharmacyPlan): Game | string {
  const reason = pharmacyBlock(g, productId, plan);
  if (reason) return reason;
  const terms = pharmacyTerms(g, plan)!;
  const next = structuredClone(g);
  next.winter!.pharmacy = { version: 1, productId, plan, signed: g.week, available: [] };
  postCash(next, "event", -terms.fee);
  return next;
}
// Use the normal line and queue. The player's target is never overwritten.
export function pharmacyTarget(g: Game, p: Product, demand: number) {
  const normal = p.targetStock ?? BALANCE.ownProduct.unitsPerBatch;
  if (g.winter?.pharmacy?.productId !== p.id || p.productionMode === "outsource") return normal;
  const s = pharmacyStatus(g);
  if (!s || !s.next) return normal;
  return Math.max(
    normal,
    Math.min(BALANCE.ownProduct.maxTargetStock, s.terms.units + rules.bufferWeeks * demand),
  );
}
export function collectPharmacy(g: Game) {
  const s = pharmacyStatus(g);
  if (!s || s.next !== g.week) return;
  const amount = s.product.stock ?? 0;
  s.available.push(amount);
  if (amount < s.terms.units) return;
  s.product.stock = amount - s.terms.units;
  g.stats.revenue += s.terms.price;
  postCash(g, "commerce", s.terms.price);
}
export function pharmacyNews(g: Game) {
  const s = pharmacyStatus(g);
  if (!s) return null;
  const n = s.available.length - 1;
  if (s.terms.dates[n] === g.week) {
    const short = s.terms.units - s.available[n]!;
    return short > 0
      ? {
          title: s.terms.title + " · ritiro saltato",
          detail:
            s.product.code +
            (short === 1 ? " · Manca una confezione." : " · Mancano " + short + " confezioni.") +
            " Nessun prelievo.",
          tone: "warning" as const,
        }
      : {
          title: s.terms.title + " · consegna riuscita",
          detail:
            s.product.code +
            " · " +
            s.terms.units +
            " confezioni, +" +
            s.terms.price.toLocaleString("it-IT") +
            " €.",
          tone: "success" as const,
        };
  }
  if (s.next === g.week + 1)
    return {
      title: s.terms.district.name + " · ritiro tra una settimana",
      detail: "Servono " + s.terms.units + " confezioni di " + s.product.code + " dopo le vendite.",
      tone: "info" as const,
    };
  return null;
}
