/** Deterministic simulation primitives. No UI, wall clock or browser dependencies. */
export type RandomState = { rngState?: number };

export function seedFromString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function nextRandom(state: RandomState, fallbackSeed: number): number {
  const x = ((state.rngState ?? fallbackSeed) + 0x6d2b79f5) >>> 0;
  state.rngState = x;
  let t = Math.imul(x ^ (x >>> 15), x | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function validMoney(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0;
}

/** Progress is normalized work (0..1), budget is in simulation weeks. */
export function spendPhaseTime(progress: number, rate: number, budget: number) {
  const start = Math.max(0, Math.min(1, progress));
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(budget) || budget <= 0)
    return { progress: start, remaining: 0, completed: false };
  const time = Math.min(budget, (1 - start) / rate);
  const end = Math.min(1, start + time * rate);
  const completed = end >= 1 - 1e-9;
  return { progress: completed ? 1 : end, remaining: Math.max(0, budget - time), completed };
}

export function roll(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
