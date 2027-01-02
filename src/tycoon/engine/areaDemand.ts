import { BALANCE } from "@/tycoon/balance";
import { nextRandom, seedFromString } from "@/tycoon/engine/foundation";
import { winterFloor, winterUntil, type WinterNotice } from "@/tycoon/engine/winter";
import type { Game } from "@/tycoon/model";

const rules = BALANCE.areaDemand;
// The two areas in a pair can share an order cycle. In all other windows
// they have their own market. Stagger starts so the whole market never resets.
const groups = [
  ["Respiratorio", "Infezioni"],
  ["Immunologia", "Malattie rare"],
  ["Metabolico", "Cardiologia"],
  ["Neurologia", "Oncologia"],
] as const;
const drivers = [
  { cause: "Nuovi fondi", sign: 1 },
  { cause: "Più ordini dalle farmacie", sign: 1 },
  { cause: "Un concorrente si ritira", sign: 1 },
  { cause: "Finanziamenti in calo", sign: -1 },
  { cause: "Scade un brevetto rivale", sign: -1 },
  { cause: "Un rivale lancia un prodotto", sign: -1 },
] as const;
type Market = Pick<
  Game,
  "week" | "demandVersion" | "marketSeed" | "market" | "mod" | "respiratoryHistory" | "winter"
>;
function sample(seed: number, key: string) {
  return nextRandom({}, seedFromString("area:1:" + seed + ":" + key));
}

export function respiratoryEvent(g: Market) {
  return g.mod?.label === "Pandemia respiratoria" ? g.mod.until : undefined;
}
// Keep only the end dates needed to reconstruct the trailing eight observations.
// An event is announced AFTER sales, so the first affected turn is until-7.
export function archiveDemandEvent(g: Game) {
  if (g.demandVersion !== 1) return;
  const end = respiratoryEvent(g);
  const recent = (g.respiratoryHistory ?? []).filter((n) => n >= g.week - rules.history);
  if (end === g.week && !recent.includes(end)) recent.push(end);
  if (recent.length) g.respiratoryHistory = recent.slice(-2);
  else delete g.respiratoryHistory;
}

/** The announced event lasts eight turns, including its closing week. */
export function respiratoryLift(week: number, end?: number) {
  if (end === undefined || week > end || week <= end - 8) return 0;
  return Math.min(week - end + 8, end - week + 1) * rules.healthStep;
}

/** A seasonal order can offset a slump. It cannot count the same demand
 * twice when the local cycle, the emergency or both have already raised it. */
export function combinedDemandDelta(local: number, surge: number, seasonal: number) {
  return Math.min(rules.maxRise, Math.max(local + surge, Math.min(0, local) + seasonal));
}

function winterNotice(g: Market, group: number, week: number): WinterNotice | undefined {
  const episode = g.winter;
  if (
    group !== 0 ||
    !episode ||
    g.week < episode.notice ||
    week < episode.notice ||
    week > winterUntil(episode)
  )
    return;
  return { notice: episode.notice, level: episode.level };
}

export function areaReading(g: Market, name: string, pull: number, week: number) {
  if (g.demandVersion !== 1 || g.marketSeed === undefined) return null;
  const group = groups.findIndex((pair) => pair.some((n) => n === name));
  if (group < 0) return null;
  const seed = g.marketSeed;
  const pair = groups[group]!;
  const slot = Math.floor((week - 1 - group * 3) / rules.window);
  const start = 1 + group * 3 + slot * rules.window;
  const age = week - start;
  const winter = group === 0 && slot % 4 === 0;
  const common = winter || sample(seed, "pair:" + group + ":" + slot) < rules.sharedChance;
  const key = (common ? "pair-" + group : name) + ":" + slot;
  const driver = drivers[Math.floor(sample(seed, key) * drivers.length)]!;
  const size =
    rules.minSwing + Math.round(sample(seed, key + ":size") * (rules.maxSwing - rules.minSwing));
  const amplitude = winter ? rules.seasonal : driver.sign * size;
  const reach = Math.min(age, rules.window - 1 - age) / ((rules.window - 1) / 2);
  const local = Math.round(reach * amplitude);
  const current = respiratoryEvent(g);
  const end =
    name === "Respiratorio"
      ? [current, ...(g.respiratoryHistory ?? [])].find(
          (n) => n !== undefined && week <= n && week > n - 8,
        )
      : undefined;
  const surge = respiratoryLift(week, end);
  const notice = winterNotice(g, group, week);
  const delta = combinedDemandDelta(local, surge, winterFloor(notice, week));
  const regional = notice && delta > local + surge;
  const base = g.market.demand * (1 + (pull - rules.pullCenter) * rules.pullWeight);
  const peak = surge > 0 && surge >= Math.abs(local);
  return {
    week,
    base,
    index: 100 + delta,
    delta,
    marketDemand: base * (1 + delta / 100),
    cause: regional
      ? "Inverno in Riviera"
      : peak
        ? "Emergenza respiratoria"
        : winter
          ? "Ordini invernali"
          : driver.cause,
    areas: regional ? [...pair] : peak || !common ? [name] : [...pair],
    until: regional ? winterUntil(notice) : peak ? end! : start + rules.window - 1,
    ...(notice ? { winter: notice } : {}),
  };
}

export function areaHistory(g: Market, name: string, pull: number, week: number) {
  const now = areaReading(g, name, pull, week);
  if (!now) return null;
  const history: number[] = [];
  for (let w = Math.max(1, week - rules.history + 1); w < week; w++)
    history.push(areaReading(g, name, pull, w)!.index);
  const previous = history.at(-1) ?? now.index;
  history.push(now.index);
  const direction: "up" | "down" | "steady" =
    now.index > previous ? "up" : now.index < previous ? "down" : "steady";
  return { ...now, direction, history };
}
