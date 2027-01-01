import { BALANCE } from "@/tycoon/balance";
import type { Client, Offer } from "@/tycoon/model";
import type { ClientClosure } from "./clientMemory";

const rules = BALANCE.relationship;
export const rankLabels = {
  first: "Primo contatto",
  occasional: "Occasionale",
  regular: "Abituale",
  partner: "Partner",
  strategic: "Partner strategico",
} as const;
export type Rank = keyof typeof rankLabels;
export type Relationship = {
  level: Rank;
  review: boolean;
  suspended?: true;
  agreements: number;
  lastAgreement: number;
  through: number;
};
export type RelationshipChange =
  Rank | "review" | "recovered" | "lost-occasional" | "lost-regular" | "lost-partner";

export function changeText(value?: RelationshipChange) {
  if (value === "lost-occasional") return "Il cliente torna occasionale.";
  if (value === "lost-regular") return "Il partner torna cliente abituale.";
  if (value === "lost-partner") return "Il partner perde la qualifica strategica.";
  if (value === "review") return "Rapporto a rischio. Mantieni la prossima promessa.";
  if (value === "recovered") return "Rapporto recuperato.";
  if (typeof value === "string" && Object.hasOwn(rankLabels, value))
    return "Nuovo livello · " + rankLabels[value];
}

export function kept(row: ClientClosure) {
  return (
    !!row.promise &&
    row.kind !== "guided" &&
    row.week <= row.due &&
    !(row.promise.priority === "quality-v1" && row.scrap > 0) &&
    !row.promise.clauseMissed
  );
}
function agreementWon(row: ClientClosure) {
  return (
    row.kind === "agreement" &&
    kept(row) &&
    !!row.promise?.agreementId &&
    row.promise.agreementDelta !== undefined &&
    row.promise.agreementDelta >= 0
  );
}
function proof(c: Client) {
  const rows = (c.memory?.history ?? []).filter((row) => row.kind !== "recovery" && kept(row));
  const weeks = new Set(rows.map((row) => row.week)).size;
  const lots = rows.reduce((sum, row) => sum + row.lots, 0);
  const volume = rows.some((row) => row.lots >= 2);
  return { weeks, lots, volume, ready: weeks >= rules.orders && lots >= rules.lots && volume };
}
function promote(c: Client, s: Relationship): Rank {
  const evidence = proof(c);
  if (!evidence.ready || c.trust < rules.enter) return s.level;
  if (s.agreements >= 2 && c.trust >= rules.strategic && evidence.weeks >= rules.strategicOrders)
    return "strategic";
  if (s.level === "strategic") return s.level;
  if (s.agreements && c.trust >= rules.partner) return "partner";
  return s.level === "partner" ? s.level : "regular";
}

// For a pre-WORLD.2a export use only saved, itemised promises. A note, a high
// starting score or a partially invoiced delivery is not a successful order.
function fromHistory(c: Client): Relationship {
  const m = c.memory;
  const rows = m?.history ?? [];
  const agreements = rows.filter(agreementWon);
  const s: Relationship = {
    level: m?.closed ? "occasional" : "first",
    review: false,
    agreements: Math.min(2, new Set(agreements.map((r) => r.week)).size),
    lastAgreement: agreements[0]?.week ?? 0,
    through: m?.closed ?? 0,
  };
  if (rows[0] && kept(rows[0])) s.level = promote(c, s);
  return s;
}
export function standing(c: Client): Relationship {
  return c.memory?.relationship ?? fromHistory(c);
}
export function restoreRelationship(c: Client, week: number) {
  const m = c.memory;
  const s = m?.relationship;
  if (!m) return;
  if (s === undefined) {
    // Freeze legacy evidence before unrelated changes in trust can alter it.
    if (m.closed) m.relationship = fromHistory(c);
    return;
  }
  if (
    !s ||
    typeof s.level !== "string" ||
    !Object.hasOwn(rankLabels, s.level) ||
    typeof s.review !== "boolean" ||
    (s.suspended !== undefined &&
      (s.suspended !== true || s.review || !m.closed || s.level === "first")) ||
    !Number.isSafeInteger(s.agreements) ||
    s.agreements < 0 ||
    s.agreements > Math.min(m.closed, 2) ||
    !Number.isSafeInteger(s.lastAgreement) ||
    s.lastAgreement < 0 ||
    s.lastAgreement > week ||
    (s.agreements === 0) !== (s.lastAgreement === 0) ||
    s.through !== m.closed ||
    (s.level === "first") !== (m.closed === 0) ||
    (s.review && !hasTerms(s.level)) ||
    (hasTerms(s.level) && (m.onTime < rules.orders || m.lots < rules.lots)) ||
    (s.level === "partner" && !s.agreements) ||
    (s.level === "strategic" && (s.agreements < 2 || m.onTime < rules.strategicOrders))
  ) {
    if (m.closed) m.relationship = fromHistory(c);
    else delete m.relationship;
  }
}
export function hasTerms(rank: Rank) {
  return rank === "regular" || rank === "partner" || rank === "strategic";
}
const lower: Record<Rank, Rank> = {
  first: "first",
  occasional: "occasional",
  regular: "occasional",
  partner: "regular",
  strategic: "partner",
};

// Run once per closed order, or at an unfulfilled agreement's deadline.
// The eventual late delivery of an expired agreement cannot cost another level.
export function settleRelationship(
  c: Client,
  before: Relationship,
  row?: ClientClosure,
  alreadyFailed = false,
) {
  const m = c.memory!;
  const state: Relationship = { ...before, through: m.closed };
  const old = state.level;
  if (m.closed && old === "first") state.level = "occasional";
  const scored = !alreadyFailed && (!row || (row.kind !== "guided" && !!row.promise));
  if (scored && before.suspended && row?.kind === "recovery") {
    // The one-lot return reopens contact without granting a promotion or
    // repeatedly demoting an already suspended customer.
    if (kept(row)) delete state.suspended;
  } else if (scored && row && kept(row)) {
    delete state.suspended;
    if (agreementWon(row) && row.week > state.lastAgreement) {
      state.agreements = Math.min(2, state.agreements + 1);
      state.lastAgreement = row.week;
    }
    state.review = false;
    state.level = promote(c, state);
  } else if (scored && !before.suspended && hasTerms(state.level)) {
    if (state.review || c.trust < rules.exit) {
      if (state.review) state.suspended = true;
      state.level = lower[state.level];
      state.review = false;
      state.agreements = state.level === "partner" ? 1 : 0;
      if (!state.agreements) state.lastAgreement = 0;
    } else state.review = true;
  }
  m.relationship = state;
  if (!scored) return;
  let change: RelationshipChange | undefined;
  if (old !== state.level && old !== "first") {
    if (
      state.level === lower[old] &&
      (state.level === "occasional" || state.level === "regular" || state.level === "partner")
    )
      change = `lost-${state.level}`;
    else change = state.level;
  } else if (before.review !== state.review) change = state.review ? "review" : "recovered";
  if (row?.promise) {
    if (change) row.promise.relationshipChange = change;
    if (before.suspended !== state.suspended)
      row.promise.contactChange = state.suspended ? "paused" : "open";
    else if (state.suspended && row.kind === "recovery") row.promise.contactChange = "retry";
  }
  return change;
}

export function relationshipSummary(c: Client) {
  const s = standing(c),
    rank = s.level;
  const target = c.id === "marrow" ? "in tempo e senza scarti" : "in tempo";
  const evidence = proof(c);
  const next = () => {
    if (s.suspended)
      return "Consegna " + target + " per riaprire il rapporto.";
    if (s.review) return "Consegna " + target + " o il cliente sospenderà le nuove richieste.";
    if (rank === "first")
      return c.memory?.partial
        ? "Storico incompleto. Concludi un ordine per ricominciare da qui."
        : "La prima consegna completa avvia il rapporto.";
    if (rank === "occasional") {
      if (!evidence.weeks)
        return "Per il livello Abituale chiudi due ordini " + target + ", in settimane diverse.";
      if (evidence.weeks < rules.orders) {
        const lots = Math.max(1, rules.lots - evidence.lots);
        return (
          "Per il livello Abituale consegna " +
          (lots === 1 ? "un altro lotto" : "altri " + lots + " lotti") +
          " " +
          target +
          " in una nuova settimana. Fiducia richiesta " +
          rules.enter +
          "."
        );
      }
      if (!evidence.volume)
        return "Per il livello Abituale completa un ordine da più lotti " + target + ".";
      if (evidence.lots < rules.lots)
        return "Per il livello Abituale serve un altro lotto consegnato come promesso.";
      if (c.trust < rules.enter)
        return (
          "Per il livello Abituale arriva a " +
          rules.enter +
          " di fiducia con consegne " +
          target +
          "."
        );
      return "Rispetta la prossima promessa per recuperare il livello Abituale.";
    }
    if (rank === "regular")
      return s.agreements
        ? "Per diventare partner arriva a " + rules.partner + " di fiducia e mantieni le promesse."
        : "Per diventare partner rispetta un accordo e raggiungi " + rules.partner + " di fiducia.";
    if (rank === "partner") {
      if (s.agreements < 2)
        return "Per il livello strategico rispetta un secondo accordo in un’altra settimana.";
      if (evidence.weeks < rules.strategicOrders)
        return "Per il livello strategico mantieni quattro promesse recenti in settimane diverse.";
      return (
        "Per il livello strategico raggiungi " +
        rules.strategic +
        " di fiducia e mantieni le promesse."
      );
    }
    return "Rapporto consolidato. I nuovi accordi ti lasciano due settimane in più.";
  };
  return {
    rank,
    label: rankLabels[rank],
    review: s.review,
    suspended: !!s.suspended,
    next: next(),
    ...evidence,
  };
}

export function renewalWeeks(c: Client) {
  return hasTerms(standing(c).level) ? 1 : 0;
}
export function agreementWeeks(c: Client) {
  const rank = standing(c).level;
  return rank === "strategic" ? 2 : rank === "partner" ? 1 : 0;
}
function flexible(o: Offer) {
  return (
    o.contractKind === "routine" &&
    !o.intro &&
    !o.story &&
    !o.extraWeek &&
    !o.clauses.penalty &&
    !o.clauses.rush &&
    o.batches >= 2 &&
    o.pay > 0
  );
}
export function quoteFlex(o: Offer, c: Client) {
  // Follow-ons may have been quoted just before a drop in standing.
  delete o.flexPay;
  if (!flexible(o) || o.clientId !== c.id || standing(c).suspended) return;
  const level = standing(c).level;
  if (hasTerms(level))
    o.flexPay = Math.round(o.pay * (level === "regular" ? rules.regularRate : rules.partnerRate));
}
export function flexTerms(o: Offer) {
  if (
    !flexible(o) ||
    !Number.isSafeInteger(o.flexPay) ||
    !o.flexPay ||
    o.flexPay >= o.pay ||
    ![rules.regularRate, rules.partnerRate].some((r) => Math.round(o.pay * r) === o.flexPay)
  )
    return;
  const quoted = {
    ...o,
    basePay: o.flexPay,
    pay: o.flexPay,
    dueWeeks: o.dueWeeks + 1,
    extraWeek: true,
  };
  delete quoted.flexPay;
  return quoted;
}
