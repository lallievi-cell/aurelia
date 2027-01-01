import type { Client, Game } from "@/tycoon/model";
import type { PromiseResult } from "@/tycoon/engine/clientPromise";

import {
  changeText,
  quoteFlex,
  restoreRelationship,
  settleRelationship,
  standing,
  type Relationship,
} from "@/tycoon/engine/clientRelationship";

export const CLIENT_HISTORY_LIMIT = 5;

export type ClientClosure = {
  jobId: string;
  week: number;
  due: number;
  lots: number;
  scrap: number;
  delta: number;
  kind: "guided" | "order" | "renewal" | "agreement" | "recovery";
  promise?: PromiseResult;
};

export type ClientMemory = {
  version: 1;
  owner: string;
  since: number;
  partial: boolean;
  lots: number;
  closed: number;
  onTime: number;
  earned: number;
  collected: number;
  appliedAdvance: number;
  history: ClientClosure[];
  relationship?: Relationship;
};

export function newClientMemory(owner: string, since: number, partial = false): ClientMemory {
  return {
    version: 1,
    owner,
    since,
    partial,
    lots: 0,
    closed: 0,
    onTime: 0,
    earned: 0,
    collected: 0,
    appliedAdvance: 0,
    history: [],
  };
}

const count = (value: number) => Number.isSafeInteger(value) && value >= 0;
const change = (value: number) => Number.isFinite(value) && Math.abs(value) <= 100;

function validClosure(h: ClientClosure, since: number, week: number) {
  if (
    !h ||
    typeof h.jobId !== "string" ||
    !h.jobId ||
    h.jobId.length > 128 ||
    !count(h.week) ||
    h.week < since ||
    h.week > week ||
    !count(h.due) ||
    !count(h.lots) ||
    !h.lots ||
    !count(h.scrap) ||
    !change(h.delta) ||
    !["guided", "order", "renewal", "agreement", "recovery"].includes(h.kind)
  )
    return false;
  const p = h.promise;
  return (
    p === undefined ||
    (!!p &&
      ["date-v1", "quality-v1", "service-v1"].includes(p.priority) &&
      p.delta === h.delta &&
      p.weeksLate === Math.max(0, h.week - h.due) &&
      p.repeated === h.scrap > 0 &&
      (p.agreementId === undefined || typeof p.agreementId === "string") &&
      (p.agreementDelta === undefined || change(p.agreementDelta)))
  );
}

// A save can have a real last-contact date but no itemised history. Neither
// trust nor prose in the journal can reconstruct those past deliveries.
export function restoreClientMemory(client: Client, { week, receivables }: Game) {
  const m = client.memory;
  if (
    !m ||
    m.version !== 1 ||
    m.owner !== client.id ||
    typeof m.partial !== "boolean" ||
    !count(m.since) ||
    !m.since ||
    m.since > week ||
    ![m.lots, m.closed, m.onTime, m.earned, m.collected, m.appliedAdvance].every(count) ||
    m.closed > m.lots ||
    m.onTime > m.closed ||
    m.collected > m.earned ||
    m.appliedAdvance > m.collected ||
    !Array.isArray(m.history) ||
    m.history.length !== Math.min(CLIENT_HISTORY_LIMIT, m.closed) ||
    !m.history.every(
      (row, i) =>
        validClosure(row, m.since, week) && (i === 0 || row.week <= m.history[i - 1]!.week),
    ) ||
    new Set(m.history.map((r) => r.jobId)).size !== m.history.length
  ) {
    client.memory = newClientMemory(client.id, week, true);
    // A discarded history must not credit an old balance to a future order.
    for (const invoice of receivables ?? []) {
      if (invoice.memoryClientId === client.id) delete invoice.memoryClientId;
    }
  }
  restoreRelationship(client, week);
}

// Only called on a committed simulation week, after the agreement has settled.
// An invoice is tagged on delivery. A pre-migration invoice still enters cash,
// but can never be confused with a collection against the new totals.
export function recordClientWeek(previous: Game, next: Game) {
  for (const invoice of previous.receivables ?? []) {
    if (!invoice.memoryClientId || invoice.dueWeek > next.week || !count(invoice.amount)) continue;
    const m = next.clients.find((c) => c.id === invoice.memoryClientId)?.memory;
    if (m && invoice.amount <= m.earned - m.collected) m.collected += invoice.amount;
  }
  for (const lot of next.productionReport?.deliveries ?? []) {
    if (!lot.clientId) continue;
    const client = next.clients.find((c) => c.id === lot.clientId);
    const job = previous.jobs.find((j) => j.id === lot.jobId && j.clientId === lot.clientId);
    if (!client || !job || job.ownProductId) continue;
    const m = (client.memory ??= newClientMemory(client.id, previous.week, true));
    m.lots++;
    m.earned += lot.amount;
    if (lot.paidNow) {
      m.collected += lot.amount;
    } else if (lot.amountDue !== undefined) {
      const advance = lot.amount - lot.amountDue;
      m.appliedAdvance += advance;
      m.collected += advance;
      const invoice = next.receivables?.find((i) => i.id === job.id + ":" + lot.lotNumber);
      if (invoice) invoice.memoryClientId = client.id;
    }

    if (lot.lotNumber !== job.batches) continue;
    const before =
      m.relationship ?? standing(previous.clients.find((c) => c.id === client.id) ?? client);
    m.closed++;
    if (lot.onTime) m.onTime++;
    m.history.unshift({
      jobId: job.id,
      week: next.week,
      due: job.due,
      lots: job.batches,
      scrap: job.scrap,
      kind: job.recoveryOrder
        ? "recovery"
        : job.intro
          ? "guided"
          : job.partnershipId
            ? "agreement"
            : job.renewalOf
              ? "renewal"
              : "order",
      delta: lot.promise?.delta ?? lot.legacyTrustDelta ?? 0,
      ...(lot.promise ? { promise: { ...lot.promise } } : {}),
    });
    if (m.history.length > CLIENT_HISTORY_LIMIT) m.history.length = CLIENT_HISTORY_LIMIT;
    const row = m.history[0]!;
    const previousLoss = !!job.partnershipId && job.due + 1 < next.week;
    settleRelationship(client, before, row, previousLoss);
    if (lot.promise && row.promise?.contactChange) {
      lot.promise.contactChange = row.promise.contactChange;
      if (row.promise.contactChange === "paused") {
        delete row.promise.reaction;
        delete lot.promise.reaction;
      }
    }
    if (lot.promise && row.promise?.relationshipChange)
      lot.promise.relationshipChange = row.promise.relationshipChange;
  }
  let alert: string | undefined;
  const p = next.partnership;
  // If the deadline passes with work still outstanding, record the missed
  // promise now. A final delivery on this same turn was already handled above.
  if (
    p?.status === "failed" &&
    p.completedWeek === next.week &&
    previous.partnership?.status === "active" &&
    !next.productionReport?.deliveries.some((d) => d.promise?.agreementId === p.id)
  ) {
    const c = next.clients.find((client) => client.id === p.clientId);
    if (c?.memory) {
      const change = changeText(settleRelationship(c, standing(c)));
      if (change)
        alert =
          p.clientName +
          " · " +
          change +
          (standing(c).suspended
            ? " Nuovi ordini sospesi. Completa l’accordo scaduto, poi riapri la scheda cliente."
            : "");
    }
  }
  // Immediate follow-ons are generated before all deliveries have settled.
  // Only new quotes may include a benefit earned this week.
  for (const offer of next.offers) {
    if (previous.offers.some((o) => o.id === offer.id)) continue;
    const client = next.clients.find((c) => c.id === offer.clientId);
    if (client) quoteFlex(offer, client);
  }
  return alert;
}

// IDs are authoritative. Old invoices used only a name and belong outside the
// observed turnover. Show them separately only when the name is unambiguous.
export function earlierDebt(game: Game, client: Client) {
  if (game.clients.filter((c) => c.name === client.name).length !== 1) return 0;
  return (game.receivables ?? []).reduce(
    (sum, i) =>
      !i.memoryClientId && i.client === client.name && count(i.amount) ? sum + i.amount : sum,
    0,
  );
}
