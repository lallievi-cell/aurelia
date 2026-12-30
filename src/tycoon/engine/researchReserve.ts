import { researchPath } from "@/tycoon/engine/researchPath";
import { technologyRoute } from "@/tycoon/engine/technologyRoute";
import {
  hasTech,
  knowledgeGap,
  techDef,
  techGate,
  type Game,
  type Program,
  type TechId,
} from "@/tycoon/model";

// Use the dossier's mandatory facility. The next room, licensing and optional
// authority paths are not prerequisites for the current decision.
function requiredRoute(game: Game, program: Program) {
  if (!program.waiting) return null;
  const { facility, preparation } = researchPath(game, program);
  if (preparation || !facility?.tech) return null;
  return technologyRoute(game, facility.tech);
}

const points = (n: number) => n.toLocaleString("it-IT", { maximumFractionDigits: 1 });
function destination(route: ReturnType<typeof technologyRoute>) {
  const { name } = techDef(route.target);
  return route.steps.length > 1 ? `arrivare a ${name}` : name;
}

export function researchRequirement(game: Game, program: Program) {
  const route = requiredRoute(game, program);
  if (!route) return null;
  const { target: id, science, scienceMissing: missing } = route;
  const { name } = techDef(id);
  const gap = knowledgeGap(missing);
  const text =
    `Per ${destination(route)} servono ${science} punti di conoscenza.` +
    (missing ? ` ${gap === "1" ? "Ne manca" : "Ne mancano"} ${gap}.` : "");
  return { id, name, science, missing, text };
}

/** Advisory only. Warn on crossing a funding threshold, never when the
 * player is already short or is buying a step on that same route. */
export function researchSpendWarning(game: Game, purchase: TechId) {
  const cost = techDef(purchase).sci;
  if (!cost || hasTech(game, purchase) || techGate(game, purchase)) return null;
  const after = game.science - cost;
  const crosses = (needed: number) => game.science >= needed && after < needed;
  const targets = new Set<TechId>();
  const steps = new Map<TechId, number>();
  const warning = (id: TechId, subject: string, science: number) => {
    // Rounding up to the exact threshold would contradict the warning.
    const balance = Math.round(after * 10) / 10;
    const left =
      balance >= science
        ? `meno di ${science} punti`
        : balance === 1
          ? "1 punto"
          : `${points(balance)} punti`;
    return {
      id,
      name: techDef(id).name,
      text: `Dopo l’acquisto avrai ${left}. Per ${subject} ne servono ${science}.`,
    };
  };
  for (const program of game.pipeline) {
    const route = requiredRoute(game, program);
    if (!route || route.steps.some((step) => step.id === purchase)) continue;
    const { target, science } = route;
    if (crosses(science))
      return warning(target, `${destination(route)} (${program.code})`, science);
    targets.add(target);
    for (const step of route.steps) steps.set(step.id, step.science);
  }
  // Two different studies can still be funded separately but no longer
  // together. Count shared prerequisite technologies only once.
  const total = [...steps.values()].reduce((sum, science) => sum + science, 0);
  if (targets.size < 2 || !crosses(total)) return null;
  const [first] = targets;
  return warning(first, "tutti i progetti in attesa", total);
}
