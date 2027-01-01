import type { Game, Program, Rival } from "@/tycoon/model";

type Market = Pick<Game, "rivals">;

// Acquisitions stay in the financial history. Their residual share is not competition.
export function activeRivals(g: Market) {
  return (g.rivals ?? []).filter((r) => !r.acquired);
}

export function activeRival(g: Market, id: string | null) {
  return id ? activeRivals(g).find((r) => r.id === id) : undefined;
}

export function leadingRival(g: Market) {
  return activeRivals(g).reduce<Rival | undefined>(
    (best, r) => (!best || r.share > best.share ? r : best),
    undefined,
  );
}

// A market move can change the ranking later in the same week, even before
// the decision opens. Keep the identity chosen by the story, including in previews.
export function decisionRival(g: Game, id: "poach_attempt" | "rival_counterfeit") {
  const d = g.pendingDecision;
  const key = d?.id === id ? d.target?.key : undefined;
  if (typeof key !== "string" || !key) return leadingRival(g);
  if (id === "rival_counterfeit") return activeRival(g, key);
  // Before WORLD.1a a poaching alert only stored the employee's ID.
  const separator = key.lastIndexOf("/");
  return separator < 0 ? leadingRival(g) : activeRival(g, key.slice(separator + 1));
}

export function competitiveHeat(program: Program, g?: Market) {
  return g && program.rivalId && !activeRival(g, program.rivalId) ? 0 : (program.heat ?? 0);
}

// A contested project becomes uncontested. Never transfer its progress to a new rival.
export function clearRetiredCompetition(g: Game) {
  for (const program of g.pipeline) {
    if (program.rivalId && !activeRival(g, program.rivalId)) {
      program.rivalId = null;
      program.heat = 0;
    }
  }
}
