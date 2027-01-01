import { BALANCE } from "@/tycoon/balance";
import {
  contractForecast,
  type Game,
  type Offer,
  type Job,
  productionQueuePlan,
} from "@/tycoon/model";
import { priorityRate, type CampusChoice } from "@/tycoon/engine/campusPriority";

function estimate(g: Game, order: Offer | Job, queue: ReturnType<typeof productionQueuePlan>) {
  if (!("status" in order)) {
    const quote = contractForecast(g, order);
    return { weeks: quote.expectedWeeks, service: quote.serviceRisk?.downtime ?? 0 };
  }
  if (order.status === "queued") return { weeks: queue.finish[order.id] ?? null, service: 0 };
  // Use the same remaining work as the dispatcher. Do not include jobs
  // queued behind this one in the active order's completion time.
  return { weeks: queue.activeFinish[order.id] ?? null, service: 0 };
}

export function priorityImpact(game: Game, kind: CampusChoice) {
  const next: Game = {
    ...game,
    cash: game.cash - (kind === "normal" ? 0 : BALANCE.campusPriority.fee),
    campusPriority: { kind, since: game.week, prep: game.campusPriority?.prep ?? 0 },
  };
  const prevQueue = productionQueuePlan(game);
  const nextQueue = productionQueuePlan(next);
  const orders: (Offer | Job)[] = [
    ...game.jobs,
    ...game.offers.filter((o) => o.expires >= game.week),
  ];
  return orders
    .flatMap((o) => {
      const { weeks: before, service: beforeService } = estimate(game, o, prevQueue);
      const { weeks: after, service: afterService } = estimate(next, o, nextQueue);
      if (before === null || after === null || !Number.isFinite(before + after)) return [];
      const signed = "status" in o;
      if (signed && o.step === "rilascio" && o.done + 1 === o.batches && before === after)
        return [];
      const due = signed ? o.due : game.week + o.dueWeeks;
      const rate = priorityRate(game, o, kind);
      const change = Math.sign(after - before) || Math.sign(priorityRate(game, o) - rate);
      if (!change) return [];
      return [
        {
          client: o.client,
          id: o.id,
          signed,
          beforeService,
          afterService,
          due,
          change,
          before: game.week + before,
          after: game.week + after,
          atRisk: game.week + after > due,
          shifted: before !== after,
          rate,
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(b.atRisk && b.shifted) - Number(a.atRisk && a.shifted) ||
        Number(b.shifted) - Number(a.shifted) ||
        Number(b.signed) - Number(a.signed) ||
        a.due - b.due,
    );
}
