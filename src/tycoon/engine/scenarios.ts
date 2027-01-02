import type { Game } from "@/tycoon/model";
import { operationalRevenue } from "@/tycoon/engine/cash";

/** Only campuses with objectives enter the unlock chain. Order is independent of translated names. */
export const CAMPUSES = ["officina", "crescita", "fabbrica"] as const;
export type CampusId = (typeof CAMPUSES)[number];
export type ScenarioId = CampusId | "sandbox";
export type Stars = 0 | 1 | 2 | 3;
export type Career = Partial<Record<CampusId, Stars>>;
export type ScenarioReward = { id: string; badge: string; unlock?: CampusId };

export const SCENARIOS = {
  officina: {
    name: "L’officina",
    focus: "Scegli fra una linea più veloce e controlli più affidabili.",
    firstStar: "Consegna 3 lotti. Installa il Filtro in linea o calibra la Bilancia.",
    badges: ["Primi passi", "Di parola", "Conti in ordine"],
  },
  crescita: {
    name: "Campus in crescita",
    focus: "Dai alla squadra il tempo di riposare e imparare senza rallentare le consegne.",
    firstStar: "Consegna 3 lotti. Una persona deve recuperare energia in un’area di pausa.",
    badges: ["Pausa meritata", "Si torna in aula", "Squadra affiatata"],
  },
  fabbrica: {
    name: "Fabbrica in fermento",
    focus: "Fai lavorare più linee senza intasare il controllo qualità.",
    firstStar:
      "Consegna 4 lotti in tutto. Nelle ultime 4 settimane consegna da almeno 2 linee diverse.",
    badges: ["Doppia linea", "A pieno ritmo", "Niente ingorghi"],
  },
  sandbox: {
    name: "Sandbox",
    focus: "Costruisci liberamente, senza obiettivi di carriera.",
    badges: [],
  },
} as const;

type Week = { net: number; lines: string[]; waiting: number };
export type ScenarioRun = {
  version: 1;
  id: ScenarioId;
  week: number;
  stars: Stars;
  deliveries: number;
  onTime: boolean[];
  upgraded: boolean;
  visits: number;
  courses: number;
  recent: Week[];
  // Introduced with ECO.1c. Missing in campaigns started under the old goals.
  commitments?: { clients: string[]; week: number };
};

const count = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
const stars = (n: unknown): n is Stars => count(n) && n <= 3;
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const isWeek = (value: unknown): value is Week =>
  record(value) &&
  Number.isSafeInteger(value.net) &&
  count(value.waiting) &&
  Array.isArray(value.lines) &&
  value.lines.every((id) => typeof id === "string" && id.length > 0);

export function readCareer(value: unknown): Career {
  const best: Career = {};
  if (record(value))
    for (const id of CAMPUSES) {
      const score = value[id];
      if (stars(score) && score > 0) best[id] = score;
    }
  return best;
}

export function canStartScenario(id: unknown, career: Career): id is ScenarioId {
  if (id === "sandbox") return true;
  const index = CAMPUSES.findIndex((key) => key === id);
  return index >= 0 && CAMPUSES.slice(0, index).every((key) => (career[key] ?? 0) >= 1);
}

/** New slots begin in week 1. Never seed a fresh run from old company totals. */
export function startScenario(id: ScenarioId, career: Career): ScenarioRun | null {
  if (!canStartScenario(id, readCareer(career))) return null;
  return {
    version: 1,
    id,
    week: 1,
    stars: 0,
    deliveries: 0,
    onTime: [],
    upgraded: false,
    visits: 0,
    courses: 0,
    recent: [],
  };
}

/** Unknown versions and legacy slots remain playable outside the campaign. */
export function readScenario(value: unknown, career: Career): ScenarioRun | null {
  if (!record(value) || value.version !== 1 || !canStartScenario(value.id, readCareer(career)))
    return null;
  const { id, week, stars: score, deliveries, onTime, upgraded, visits, courses, recent } = value;
  if (
    !count(week) ||
    week < 1 ||
    !stars(score) ||
    !count(deliveries) ||
    !count(visits) ||
    !count(courses) ||
    typeof upgraded !== "boolean" ||
    !Array.isArray(onTime) ||
    onTime.length !== Math.min(deliveries, 10) ||
    !onTime.every((v) => typeof v === "boolean") ||
    !Array.isArray(recent) ||
    recent.length !== Math.min(week - 1, 4) ||
    !recent.every(isWeek) ||
    (id === "sandbox" &&
      (week !== 1 || score !== 0 || deliveries || visits || courses || upgraded)) ||
    (id !== "sandbox" && score > (career[id] ?? 0))
  )
    return null;
  const proof = value.commitments;
  let commitments: ScenarioRun["commitments"];
  if (proof !== undefined) {
    if (
      id !== "crescita" || !record(proof) || !count(proof.week) || proof.week > week ||
      !Array.isArray(proof.clients) || proof.clients.length > Math.min(3, deliveries) ||
      !proof.clients.every((client) => typeof client === "string" && client.length > 0) ||
      (proof.clients.length === 3 && proof.clients[0] !== proof.clients[1]) ||
      (proof.clients.length === 0 ? proof.week !== 0 : score < 2 || proof.week < 2) ||
      (score === 3 && !servedClients(proof.clients))
    ) return null;
    commitments = { clients: [...proof.clients], week: proof.week };
  }
  return {
    version: 1,
    id,
    ...(commitments ? { commitments } : {}),
    week,
    stars: score,
    deliveries,
    onTime: [...onTime],
    upgraded,
    visits,
    courses,
    recent: recent.map(({ net, lines, waiting }) => ({ net, lines: [...lines], waiting })),
  };
}

function servedClients(clients: string[]) {
  return new Set(clients).size >= 2 || clients.length >= 3;
}

export function growthCommitments(run: ScenarioRun, game: Game) {
  if (run.id !== "crescita" || !run.commitments) return null;
  const { clients, week } = run.commitments;
  const first = game.clients.find(c => c.id === clients[0])?.name;
  const enough = servedClients(clients);
  const met = enough && (week === run.week || run.stars === 3);
  const detail = !first
    ? "Dopo la seconda stella servi due clienti diversi o chiudi tre ordini per lo stesso cliente."
    : enough
      ? (met ? "Ultimo lotto consegnato entro la scadenza." : "Clienti serviti! Per la stella chiudi un ordine in tempo con gli altri obiettivi raggiunti.")
      : clients.length === 1
        ? "Ordine completato per " + first + ". Ora scegli un altro cliente o completa altri due ordini per lo stesso cliente."
        : "Due ordini per " + first + ". Ora va bene qualsiasi cliente.";
  return { clients, first, enough, met, detail };
}

export type Objective = {
  id: string;
  label: string;
  current: number;
  target: number;
  met: boolean;
  detail?: string;
  periods?: { start: number; end: number; net: number | null }[];
  lotsByLine?: ReadonlyMap<string,number>;
};

/** The two periods shown in the panel are the same ones used for the award. */
function surplusGoal(run: ScenarioRun): Objective {
  const pairs = [run.recent.slice(-4, -2), run.recent.slice(-2)];
  const results = pairs.map((pair) => (pair.length === 2 ? pair[0].net + pair[1].net : null));
  const current = results.filter((net) => net !== null && net > 0).length;
  const detail = results
    .flatMap((net, i) => {
      if (net === null) return [];
      const end = run.week - (i === 0 ? 2 : 0);
      const outcome = net > 0 ? "in utile" : net < 0 ? "in perdita" : "in pareggio";
      return [`Settimane ${end - 1}–${end} ${outcome}.`];
    })
    .join(" ");
  return {
    id: "officina.surplus",
    label: "Coppie di settimane in utile sulle ultime 4",
    current,
    target: 2,
    met: current === 2,
    detail,
    periods: results.map((net, i) => {
      const end = run.week - (i === 0 ? 2 : 0);
      return { start: end-1, end, net };
    }),
  };
}

/** Shared by the HUD and the award check. Each level keeps its own stable objective IDs. */
export function scenarioObjectives(run: ScenarioRun, game: Game): Objective[][] {
  const { id, recent, deliveries, onTime } = run;
  if (id === "sandbox") return [];
  const goal = (key: string, label: string, current: number, target: number): Objective => ({
    id: id + "." + key,
    label,
    current,
    target,
    met: current >= target,
  });
  const lots = (n: number) => goal("deliveries-" + n, "Lotti consegnati ai clienti", deliveries, n);
  const punctual = (n: number) =>
    goal(
      "punctual-" + n,
      "Lotti puntuali tra gli ultimi " + n + " consegnati",
      onTime.slice(-n).filter(Boolean).length,
      n === 5 ? 4 : 8,
    );
  const morale = game.staff.length
    ? Math.floor(game.staff.reduce((sum, s) => sum + (s.morale ?? 75), 0) / game.staff.length)
    : 0;
  const team = (target: number) =>
    goal("morale-" + target, "Morale medio di tutta la squadra", morale, target);
  if (id === "officina") {
    return [
      [
        lots(3),
        goal(
          "upgrade",
          "Installa il Filtro in linea o calibra la Bilancia",
          Number(run.upgraded),
          1,
        ),
      ],
      [
        lots(10),
        goal("cash", "Chiudi la settimana con la cassa sopra zero", game.cash, 1),
        punctual(5),
      ],
      [lots(20), punctual(10), team(70), surplusGoal(run)],
    ];
  }
  if (id === "crescita") {
    const breaks = (n: number) =>
      goal("rest-" + n, "Pause in cui qualcuno recupera energia", run.visits, n);
    const training = (key: string, n: number) => ({
      ...goal(key, "Corsi completati in Aula", run.courses, n),
      detail: "Due allievi insieme valgono due corsi. Chi fa da tutor è escluso.",
    });
    const proof = growthCommitments(run, game);
    const third = [lots(15), breaks(3), training("training-2", 2), team(75), punctual(10)];
    if (proof) {
      const distinct = new Set(proof.clients).size;
      const repeat = distinct === 1 && proof.clients.length >= 2;
      third.unshift({
        ...goal("commitments", "Ordini completati in tempo", repeat ? proof.clients.length : distinct, repeat ? 3 : 2),
        detail: proof.detail,
        met: proof.met,
      });
    }
    return [
      [lots(3), breaks(1)],
      [lots(8), breaks(2), training("training", 1), team(70)],
      third,
    ];
  }
  const lines = recent.flatMap((week) => week.lines);
  const perLine = new Map<string, number>();
  for (const line of lines) perLine.set(line, (perLine.get(line) ?? 0) + 1);
  const flow = (level: number) =>
    ({...goal("lines-" + level, "Linee che hanno consegnato nelle ultime 4 settimane", perLine.size, 2),lotsByLine:perLine});
  const regular = [...perLine.values()].filter((count) => count >= 2).length;
  return [
    [lots(4), flow(1)],
    [
      lots(15),
      {...goal("lines-2", "Linee con almeno 2 lotti consegnati nelle ultime 4 settimane", regular, 2),lotsByLine:perLine},
      punctual(5),
    ],
    [
      lots(20),
      flow(3),
      goal("pace-5", "Lotti consegnati nelle ultime 4 settimane", lines.length, 5),
      punctual(10),
      goal(
        "queue",
        "Settimane di fila con al massimo un lotto in attesa di controllo",
        recent.reduce((n, w) => (w.waiting > 1 ? 0 : n + 1), 0),
        4,
      ),
    ],
  ];
}

export function observedUpgrade(g: Game) {
  // A delayed purchase may leave the old firstImprovement flag set to "legacy".
  return (
    g.firstImprovement === "speed" ||
    g.firstImprovement === "quality" ||
    g.rooms.some((r) =>
      r.slots.some(
        ({ item }) =>
          (r.type === "pilot" && item?.defId === "filtro-pilota") ||
          (r.type === "qc" && item?.defId === "bilancia" && item.level >= 2),
      ),
    )
  );
}

export function advanceScenario(run: ScenarioRun, career: Career, previous: Game, next: Game) {
  const rewards: ScenarioReward[] = [];
  const unchanged = { run, career, rewards };
  const { id } = run;
  const report = next.productionReport,
    ledger = next.lastWeekSummary;
  if (
    id === "sandbox" ||
    !canStartScenario(id, career) ||
    previous.distress?.bankrupt ||
    next.distress?.bankrupt ||
    run.week !== previous.week ||
    next.week !== previous.week + 1 ||
    report?.week !== next.week ||
    ledger?.week !== next.week ||
    !count(report.waitingQC) ||
    !Number.isSafeInteger(next.cash) ||
    !count(previous.stats.batches) ||
    run.deliveries > previous.stats.batches ||
    !count(next.stats.batches) ||
    ledger.cashFlow?.reconciliation !== 0
  )
    return unchanged;

  const net = operationalRevenue(ledger) - ledger.expenses.total;
  if (!Number.isSafeInteger(net)) return unchanged;
  const jobs = new Map(previous.jobs.map((j) => [j.id, j]));
  const seen = new Set<string>();
  const completed = new Set<string>();
  const proof = run.commitments && run.id === "crescita" && run.stars === 2
    ? { clients: [...run.commitments.clients], week: run.commitments.week } : null;
  const onTime = [...run.onTime];
  const lines: string[] = [];
  for (const delivery of report.deliveries) {
    const job = jobs.get(delivery.jobId);
    if (!job || job.ownProductId || seen.has(delivery.lotId)) continue;
    if (!count(job.due) || !delivery.lotId || !delivery.roomId) return unchanged;
    seen.add(delivery.lotId);
    onTime.push(next.week <= job.due);
    lines.push(delivery.roomId);
    if (proof && !job.intro && next.week <= job.due && delivery.lotNumber === job.batches &&
        job.batches > 0 && job.done < job.batches && !completed.has(job.id) &&
        delivery.clientId === job.clientId && previous.clients.some(c => c.id === job.clientId)) {
      completed.add(job.id);
      if (!servedClients(proof.clients)) proof.clients.push(job.clientId);
      proof.week = next.week;
    }
  }
  // Events can add an off-calendar lot between ticks, so compare only the weekly delta.
  // Internal stock replenishment also appears in deliveries, but never in stats.batches.
  if (previous.stats.batches + lines.length !== next.stats.batches) return unchanged;

  const visits = Object.values(report.staffLoungeVisits ?? {}).filter((v) => v.rest > 0).length;
  // Each student who completes a course counts once. Two students can finish
  // together, and the same person can complete another course in a later week.
  const courses = next.staff.filter((s) => {
    if (s.course?.modules !== 2 || (s.course.mode === "tutor" && s.course.second)) return false;
    const before = previous.staff.find((p) => p.id === s.id)?.course;
    return before && before.modules < 2;
  }).length;
  const updated: ScenarioRun = {
    ...run,
    ...(proof ? { commitments: proof } : {}),
    week: next.week,
    deliveries: run.deliveries + lines.length,
    onTime: onTime.slice(-10),
    upgraded: run.upgraded || observedUpgrade(next),
    visits: run.visits + visits,
    courses: run.courses + courses,
    recent: [...run.recent, { net, lines, waiting: report.waitingQC }].slice(-4),
  };
  const goals = scenarioObjectives(updated, next);
  const best = career[id] ?? 0;
  while (updated.stars < 3 && goals[updated.stars].every((g) => g.met)) {
    updated.stars = (updated.stars + 1) as Stars;
  }
  return {
    run: updated,
    career: updated.stars > best ? { ...career, [id]: updated.stars } : career,
    rewards: newRewards(updated, career),
  };
}

/** A save retry must consult the best score written by any slot in the meantime. */
export function newRewards(run: ScenarioRun, career: Career): ScenarioReward[] {
  const { id } = run;
  if (id === "sandbox") return [];
  const rewards: ScenarioReward[] = [];
  for (const level of [0, 1, 2] as const) {
    if (level < (career[id] ?? 0) || level >= run.stars) continue;
    const unlock = level === 0 ? CAMPUSES[CAMPUSES.indexOf(id) + 1] : undefined;
    rewards.push({
      id: id + ".star-" + (level + 1),
      badge: SCENARIOS[id].badges[level],
      ...(unlock ? { unlock } : {}),
    });
  }
  return rewards;
}
