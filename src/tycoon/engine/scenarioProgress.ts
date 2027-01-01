import { recordTurn } from "@/tycoon/engine/turnNews";
import { gameDifficulty, tick, type Game } from "@/tycoon/model";
import {
  advanceScenario, CAMPUSES, readCareer, readScenario, startScenario,
  type Career, type ScenarioId, type ScenarioRun,
} from "@/tycoon/engine/scenarios";

// Old saves have no run. A new playthrough always starts from its own counters.
export type CampusGame = Game & { scenario?: ScenarioRun };

export function startCampus(game: Game, id: ScenarioId, career: Career): CampusGame | null {
  if (game.week !== 1 || game.stats.batches !== 0 || "scenario" in game ||
      (id === "sandbox") !== (gameDifficulty(game) === "sandbox")) return null;
  const scenario = startScenario(id, career);
  if (scenario?.id === "crescita" && game.layoutVersion === 2 && game.marketSeed !== undefined)
    scenario.commitments = { clients: [], week: 0 };
  return scenario ? { ...game, scenario } : null;
}

/** Maxima across profiles, never an accumulation of stars from different runs. */
export function mergeCareer(a: Career, b: Career): Career {
  const best: Career = {};
  for (const id of CAMPUSES) {
    const left = a[id] ?? 0;
    const right = b[id] ?? 0;
    const score = left > right ? left : right;
    if (!score) break;
    best[id] = score;
  }
  return best;
}

export function careerFrom(value: unknown): Career {
  return mergeCareer({}, readCareer(value));
}

/** Read against persisted records. Only a live, unsaved turn may exceed them. */
export function readCampus(game: CampusGame, career: Career, pending = false): ScenarioRun | null {
  const raw = game.scenario;
  if (!raw) return null;
  const allowed = pending && raw.id !== "sandbox"
    ? mergeCareer(career, readCareer({ [raw.id]: raw.stars }))
    : career;
  const run = readScenario(raw, allowed);
  if (!run || (run.id === "sandbox") !== (gameDifficulty(game) === "sandbox")) return null;
  if (run.id === "sandbox") return run; // no campaign clock or rewards
  if (run.week !== game.week && !(game.distress?.bankrupt && run.week + 1 === game.week)) return null;
  if (run.commitments?.clients.some((id) => !game.clients.some(c => c.id === id))) return null;
  if (run.deliveries > game.stats.batches ||
      run.recent.reduce((n, w) => n + w.lines.length, 0) > run.deliveries) return null;
  return run;
}

/** The timer and manual button can share this step. No storage or UI side effects here. */
export function stepCampus(game: CampusGame, career: Career): CampusGame {
  const next = tick(game);
  if (next === game) return next;
  if (!game.scenario || game.scenario.id === "sandbox") return recordTurn(game,next);
  const result = advanceScenario(game.scenario, career, game, next);
  return recordTurn(game,{ ...next, scenario: result.run });
}
