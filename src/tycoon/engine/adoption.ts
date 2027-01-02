import { BALANCE } from "@/tycoon/balance";
import type { Game, TechId } from "@/tycoon/model";

export type Project = { id: TechId; remaining: number };
export type Adoption = { version: 1; queue: Project[]; quick?: TechId[] };
const rules = BALANCE.adoption;

// Explicit opt-in list. Never delay the tools required to resolve a paused
// program, the guided foundation, or an unrelated future technology.
const projects = new Map<TechId, number>([
  ["affidabilita", rules.major],
  ["specializzazione", rules.major],
  ["rete-campus", rules.major],
  ["specialistiche", rules.major],
  ["automazione", rules.major],
  ["flessibili", rules.major],
  ["interventi-coordinati", rules.major],
  ["scenari-mercato", rules.major],
  ["sviluppo-prodotto", rules.major],
  ["asettico", rules.major],
  ["stabilita", rules.major],
  ["lancio", rules.platform],
  ["continuo", rules.platform],
  ["piattaforma", rules.platform],
]);

// Two ordinary installations fit into the team's normal week. Additional
// installations can be booked like a project. A paid booking keeps its place
// and total work even once the next week's instant capacity becomes available.
const intermediate = new Set<TechId>([
  "benessere",
  "tutoraggio",
  "didattica",
  "rinnovi",
  "partnership",
  "campioni",
  "rapida",
  "ricevimento",
  "selezione",
  "pause",
  "recupero",
  "socialita",
  "turni",
  "modulare",
  "classeC",
  "analitica",
  "scaleup",
  "freddo",
  "packaging",
  "monitoraggio",
  "riserva",
  "manutenzione",
  "ideazione",
  "prototipi",
  "memoria",
  "acque",
]);

export function quickSlots(g: Game, id: TechId) {
  if (!g.adoption || g.difficulty === "sandbox" || !intermediate.has(id)) return null;
  return Math.max(0, rules.quick - (g.adoption.quick?.length ?? 0));
}

export function projectWork(g: Game, id: TechId) {
  if (!g.adoption || g.difficulty === "sandbox") return 0;
  if (intermediate.has(id)) {
    return quickSlots(g, id) === 0 || g.adoption.queue.some((p) => p.id === id)
      ? rules.intermediate
      : 0;
  }
  return projects.get(id) ?? 0;
}

export function restoreAdoption(g: Game, prerequisites: (id: TechId) => readonly TechId[]) {
  const state = g.adoption;
  if (
    !state ||
    state.version !== 1 ||
    !Array.isArray(state.queue) ||
    g.difficulty === "sandbox" ||
    g.marketSeed === undefined ||
    g.layoutVersion !== 2
  ) {
    delete g.adoption;
    return;
  }
  const queue: Project[] = [];
  for (const p of state.queue) {
    if (queue.length >= rules.slots) break;
    const total = intermediate.has(p?.id) ? rules.intermediate : projects.get(p?.id);
    if (
      !total ||
      !Number.isInteger(p.remaining) ||
      p.remaining <= 0 ||
      p.remaining > total ||
      g.tech.includes(p.id) ||
      queue.some((row) => row.id === p.id) ||
      !prerequisites(p.id).every((id) => g.tech.includes(id))
    )
      continue;
    queue.push({ id: p.id, remaining: p.remaining });
  }
  const quick = Array.isArray(state.quick)
    ? [...new Set(state.quick.filter((id) => intermediate.has(id) && g.tech.includes(id)))].slice(
        0,
        rules.quick,
      )
    : [];
  g.adoption = { version: 1, queue, ...(quick.length ? { quick } : {}) };
}

export function projectBlock(g: Game, id: TechId) {
  if (!projectWork(g, id)) return;
  const q = g.adoption!.queue;
  if (q.some((p) => p.id === id)) return "Progetto già finanziato.";
  if (q.length >= rules.slots && intermediate.has(id))
    return "Squadra al completo. Puoi installare subito altre due migliorie la prossima settimana.";
  if (q.length >= rules.slots) return "Squadra al completo. Attendi la fine del primo progetto.";
}

// No work carries over to the next project mid-week. Moving a job to
// the front must use the same rounding as an uninterrupted schedule.
export function forecastProjects(g: Game, activeLab: boolean, first?: TechId, add?: TechId) {
  const q = [...(g.adoption?.queue ?? [])];
  if (add && projectWork(g, add) && !g.tech.includes(add) && !projectBlock(g, add))
    q.push({ id: add, remaining: projectWork(g, add) });
  const i = q.findIndex((p) => p.id === first);
  if (i > 0) q.unshift(q.splice(i, 1)[0]);
  let due = g.week;
  return q.map((p) => {
    due += Math.ceil(p.remaining / (activeLab ? rules.withLab : 1));
    return { ...p, due };
  });
}

export function workOnProject(g: Game, activeLab: boolean) {
  const q = g.adoption?.queue;
  if (!q?.length) return;
  const p = q[0];
  p.remaining -= activeLab ? rules.withLab : 1;
  if (p.remaining > 0) return;
  q.shift();
  return p.id;
}
