import { BALANCE } from "@/tycoon/balance";
import type { Game, Job, Offer } from "@/tycoon/model";
import type { CampusGame } from "./scenarioProgress";

export const campusChoices = ["normal", "regular", "rush", "product"] as const;
export type CampusChoice = (typeof campusChoices)[number];
export type CampusPriority = { kind: CampusChoice; since: number; prep: number };
export const priorityNames = {
  normal: "Equilibrio",
  regular: "Ordini regolari",
  rush: "Urgenze",
  product: "Prodotto proprio",
};
const rules = BALANCE.campusPriority;

export function canPlanCampus(g: CampusGame) {
  const run = g.scenario;
  return (
    g.layoutVersion === 2 &&
    g.difficulty !== "sandbox" &&
    !!run &&
    (run.id === "crescita" || run.id === "fabbrica") &&
    run.stars >= 1 &&
    run.stars <= 3
  );
}

export function restoreCampusPriority(g: Game) {
  const p = g.campusPriority;
  if (
    !p ||
    !canPlanCampus(g) ||
    !campusChoices.includes(p.kind) ||
    !Number.isSafeInteger(p.since) ||
    p.since < 1 ||
    p.since > g.week ||
    !Number.isSafeInteger(p.prep) ||
    p.prep < 0 ||
    p.prep > rules.maxPrep
  ) {
    delete g.campusPriority;
    return;
  }
  g.campusPriority = { kind: p.kind, since: p.since, prep: p.prep };
}

export function priorityUnlock(g: Game) {
  const p = g.campusPriority;
  return p && p.kind !== "normal" ? p.since + rules.weeks : 0;
}

export function priorityGate(g: Game, kind: CampusChoice) {
  if (!canPlanCampus(g) || !campusChoices.includes(kind))
    return "Priorità del campus non disponibile.";
  if (g.distress?.bankrupt || g.pendingDecision) return "Risolvi prima la situazione del campus.";
  if (kind === (g.campusPriority?.kind ?? "normal")) return "Questa priorità è già attiva.";
  if (priorityUnlock(g) > g.week) return "Puoi cambiare dalla settimana " + priorityUnlock(g) + ".";
  if (kind !== "normal" && g.cash < rules.fee)
    return "Cassa insufficiente per riorganizzare la squadra.";
  return null;
}

export function priorityRate(
  g: Game,
  o: Offer,
  kind: CampusChoice = g.campusPriority?.kind ?? "normal",
) {
  if (kind === "normal" || o.intro || !canPlanCampus(g)) return 1;
  if ((o as Job).ownProductId) return kind === "product" ? rules.own : 1;
  const urgent = o.contractKind ? o.contractKind === "rush" : o.clauses.rush;
  if (kind === "product") return rules.client;
  if (kind === "rush") return urgent ? rules.rush : rules.others;
  if (urgent) return rules.displaced;
  const level = g.clients.find((c) => c.id === o.clientId)?.memory?.relationship?.level;
  const growing = (g as CampusGame).scenario?.id === "crescita";
  return level === "regular" || level === "partner" || level === "strategic"
    ? growing
      ? rules.growthRecurring
      : rules.recurring
    : growing
      ? rules.growthRegular
      : rules.regular;
}

// Do not let temporary allocation inflate the deadlines a client is willing to offer.
export function neutralCalendar(g: Game): Game {
  return g.campusPriority ? { ...g, campusPriority: undefined } : g;
}

export function preparesProduct(g: Game) {
  return !g.pipeline.some((p) => p.stage === "discovery" || p.stage === "lead");
}

export function prepareFromDelivery(g: Game, job: Job) {
  const p = g.campusPriority;
  if (
    !p ||
    p.kind !== "product" ||
    p.prep >= rules.maxPrep ||
    job.intro ||
    job.ownProductId ||
    !canPlanCampus(g) ||
    !preparesProduct(g)
  )
    return false;
  p.prep++;
  return p.prep === rules.maxPrep;
}

export function preparedPercent(g: Game) {
  return canPlanCampus(g) ? (g.campusPriority?.prep ?? 0) * rules.prepPercent : 0;
}
