import {
  campusRoomName,
  contractForecast,
  productionQueuePlan,
  signPartnership,
  signRenewal,
  type Game,
  type Offer,
  type PartnershipClause,
} from "@/tycoon/model";
import { withoutFloating } from "@/tycoon/floating";

// Weigh work still owed, not historic revenue or our own product pipeline.
export function workload(game: Game, extra?: Offer, focus = extra?.clientId) {
  const rows = new Map<string, { name: string; lots: number }>();
  let total = 0;
  function add(o: Offer, lots: number) {
    if (!o.clientId || lots <= 0) return;
    const row = rows.get(o.clientId) ?? { name: o.client, lots: 0 };
    row.lots += lots;
    rows.set(o.clientId, row);
    total += lots;
  }
  for (const job of game.jobs) if (!job.ownProductId) add(job, job.batches - job.done);
  if (extra) add(extra, extra.batches);
  const row = focus ? rows.get(focus) : [...rows.values()].sort((a, b) => b.lots - a.lots)[0];
  return row ? { ...row, total, clients: rows.size } : undefined;
}

function impact(game: Game, signed: Game | string) {
  if (typeof signed === "string") return;
  const job = signed.jobs.at(-1)!;
  const before = productionQueuePlan(game),
    after = productionQueuePlan(signed);
  const delays = game.jobs.flatMap((j) => {
    const end = after.finish[j.id],
      prev = before.finish[j.id];
    if (!prev || !end || prev >= end) return [];
    return [{ name: j.client, weeks: end - prev, late: game.week + end > j.due }];
  });
  // Offers are estimates if placed at the back, never lost on signature.
  const risks = new Set<string>();
  for (const o of game.offers) {
    if (o.intro || o.expires < game.week) continue;
    const old = contractForecast(game, o);
    if (!old.feasible || old.deadlineRisk) continue;
    const next = contractForecast(signed, o);
    if (next.feasible && next.deadlineRisk) risks.add(o.client);
  }
  const line = signed.rooms.find((r) => r.id === after.assignments[job.id]);
  return {
    share: workload(signed, undefined, job.clientId),
    delays,
    risks: [...risks],
    line: line ? campusRoomName(signed, line) : undefined,
    finish: after.finish[job.id] ? game.week + after.finish[job.id] : undefined,
    due: job.due,
  };
}

export function renewalImpact(game: Game, id: string) {
  return impact(
    game,
    withoutFloating(() => signRenewal(game, id)),
  );
}
export function partnershipImpact(
  game: Game,
  roomId: string,
  client: string,
  clauses: readonly PartnershipClause[],
) {
  return impact(
    game,
    withoutFloating(() => signPartnership(game, roomId, client, clauses)),
  );
}
