import { nextRandom, seedFromString, roll } from "@/tycoon/engine/foundation";
import type { Game, Role } from "@/tycoon/model";

// Only spontaneous arrivals enter this history. Hiring, events and a paid
// shortlist must never move the next arrival or draw from the market RNG.
export type CandidateRotation = { version: 1; recent: Role[] };
const historySize = 6;
const firstWindow = 50;

export function restoreCandidateRotation(g: Game, labels: Readonly<Record<Role, string>>) {
  const state = g.candidateRotation;
  if (
    g.layoutVersion !== 2 ||
    g.marketSeed === undefined ||
    g.difficulty === "sandbox" ||
    !state ||
    state.version !== 1 ||
    !Array.isArray(state.recent) ||
    state.recent.length > historySize ||
    !state.recent.every((role) => typeof role === "string" && Object.hasOwn(labels, role))
  ) {
    delete g.candidateRotation;
    return;
  }
  g.candidateRotation = { version: 1, recent: [...state.recent] };
}

function draw(
  week: number,
  pool: readonly Role[],
  seed: number | undefined,
  recent?: Role[],
): Role {
  let role: Role;
  if (!recent || seed === undefined || week < firstWindow) {
    role = pool[Math.floor(roll(week * 11) * pool.length)]!;
  } else {
    // The two least recent roles can trade places. After missing a complete
    // round the oldest role has priority. Missing roles tie on a new unlock.
    const ages = pool
      .map((role) => {
        const last = recent.lastIndexOf(role);
        return { role, age: last < 0 ? historySize : recent.length - 1 - last };
      })
      .sort((a, b) => b.age - a.age);
    const oldest = ages[0]!.age;
    const options =
      oldest >= pool.length ? ages.filter((item) => item.age === oldest) : ages.slice(0, 2);
    const pick = nextRandom({}, seedFromString("applicants:" + seed + ":" + week));
    role = options[Math.floor(pick * options.length)]!.role;
  }
  if (recent) {
    recent.push(role);
    if (recent.length > historySize) recent.shift();
  }
  return role;
}

// Called once per five-week window, on the tick's private working copy.
export function spontaneousRole(g: Game, pool: readonly Role[]): Role {
  return draw(g.week, pool, g.marketSeed, g.candidateRotation?.recent);
}

// Conditional on the currently unlocked roles. Previewing must not consume a
// window, reserve a person or touch the player's random state.
export function nextCandidateWeek(g: Game, pool: readonly Role[], role: Role): number | null {
  if (!pool.includes(role)) return null;
  const recent = g.candidateRotation?.recent.slice();
  const start = g.week - (g.week % 5);
  for (let shift = 5; shift <= 260; shift += 5) {
    const week = start + shift;
    if (draw(week, pool, g.marketSeed, recent) === role) return week;
  }
  return null;
}
