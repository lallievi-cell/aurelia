import { TECH, hasTech, hasMastery, techGate, techOpens, type Game, type TechId } from "@/tycoon/model";

export type TechnologyCelebration = {
  key: string;
  id: TechId;
  kind: "unlock" | "mastery";
  name: string;
  benefit: string;
  opens: string[];
  newReady: TechId[];
  revealedEdges: { from: TechId; to: TechId }[];
};

export function technologyCelebration(before: Game, after: Game | string, id: TechId): TechnologyCelebration | null {
  if (typeof after === "string") return null;
  const tech = TECH.find((t) => t.id === id);
  if (!tech) return null;
  const unlocked = !hasTech(before, id) && hasTech(after, id);
  const mastered = !hasMastery(before, id) && hasMastery(after, id);
  if (!unlocked && !mastered) return null;
  const kind = unlocked ? "unlock" : "mastery";
  const newReady = unlocked
    ? TECH.filter((t) => !hasTech(after, t.id) && !!techGate(before, t.id) && !techGate(after, t.id)).map((t) => t.id)
    : [];
  const revealedEdges = unlocked
    ? newReady
        .filter((to) => TECH.find((t) => t.id === to)?.need.includes(id))
        .map((to) => ({ from: id, to }))
    : [];
  return {
    key: `${kind}:${id}`,
    id,
    kind,
    name: tech.name,
    benefit: unlocked ? tech.blurb : tech.deep,
    opens: unlocked ? techOpens(id) : [],
    newReady,
    revealedEdges,
  };
}

/** Emit a celebration strictly once per key until the underlying save no longer holds that tech/mastery. */
export function commitCelebrationOnce(
  seen: ReadonlySet<string>,
  event: TechnologyCelebration | null,
): { nextSeen: Set<string>; emit: TechnologyCelebration | null } {
  const nextSeen = new Set(seen);
  if (!event || nextSeen.has(event.key)) return { nextSeen, emit: null };
  nextSeen.add(event.key);
  return { nextSeen, emit: event };
}

/** Drop seen keys when a different/older save slot or a new game is loaded without those unlocks. */
export function reconcileCelebrationSeen(seen: ReadonlySet<string>, game: Game): Set<string> {
  const next = new Set<string>();
  for (const key of seen) {
    const sep = key.indexOf(":");
    if (sep <= 0) continue;
    const kind = key.slice(0, sep);
    const id = key.slice(sep + 1) as TechId;
    if (kind === "unlock" && hasTech(game, id)) next.add(key);
    else if (kind === "mastery" && hasMastery(game, id)) next.add(key);
  }
  return next;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
