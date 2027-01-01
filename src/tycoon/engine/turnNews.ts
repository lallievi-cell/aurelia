import { changeText } from "@/tycoon/engine/clientRelationship";
import { reactionText } from "@/tycoon/engine/clientOffers";
import {
  campusRoomName,
  difficultyProfile,
  roomOnline,
  SERVICE,
  waitingProgram,
  type Game,
  type LogItem,
} from "@/tycoon/model";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";
import { deliveryKind, deliverySummary, paymentBreakdown } from "@/tycoon/engine/contractJourney";
import { promiseReceipt, trustText } from "@/tycoon/engine/clientPromise";
import { SCENARIOS } from "@/tycoon/engine/scenarios";

const money = (n: number) => n.toLocaleString("it-IT") + " €";

/** Customer releases only. The report can contain an unpaid internal restock too. */
export function customerReceipt(g: Game) {
  if (g.productionReport?.week !== g.week) return;
  const { lots, paid, terms } = deliverySummary(g);
  const clients = lots.filter((l) => deliveryKind(l) !== "stock").map((l) => l.client);
  if (!clients.length) return;
  const names = [...new Set(clients)];
  const who = names.length > 2 ? names.length + " clienti" : names.join(" e ");
  const message =
    (clients.length === 1 ? "Lotto consegnato" : "Consegnati " + clients.length + " lotti") +
    " a " +
    who;
  const { advance, due, unknown } = paymentBreakdown(lots);
  const payments = [
    paid ? "Incassati +" + money(paid) : null,
    advance ? "Già ricevuti " + money(advance) : null,
    due ? "Da incassare " + money(due) : null,
    unknown ? "Valore con pagamento a scadenza " + money(unknown) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const effects = lots.flatMap((lot) => {
    if (deliveryKind(lot) === "stock") return [];
    const result = promiseReceipt(lot.promise);
    if (!result) return [];
    const name = clients.length > 1 ? lot.client + " · " : "";
    const reaction = [
      reactionText(lot.promise?.reaction),
      changeText(lot.promise?.relationshipChange),
    ]
      .filter(Boolean)
      .join(" ");
    return [
      name +
        result.text +
        (result.recovery ? ". " + result.recovery : "") +
        (reaction ? " " + reaction : ""),
    ];
  });
  const detail = [payments, ...effects].filter(Boolean).join("\n");
  // The transient banner shares space with the close button on small screens.
  // Keep the reason and recovery in the ticket and saved journal.
  const only = lots.length === 1 ? lots[0]?.promise : undefined;
  const brief = !effects.length
    ? undefined
    : payments + " · " + (only ? trustText(only.delta) : "Esiti nel Diario");
  return { message, detail, paid, terms, who, brief };
}

/** Give the earliest customer deadline precedence over an idle or stock line. */
export function stoppedLine(g: Game) {
  const faults = g.rooms.filter((room) => !!room.fault);
  if (!faults.length) return;
  const orders = g.jobs
    .filter(
      (j) => !j.ownProductId && j.status === "active" && faults.some((r) => r.id === j.roomId),
    )
    .sort((a, b) => a.due - b.due);
  const order = orders[0];
  const room = faults.find((r) => r.id === order?.roomId) ?? faults[0]!;
  const count = room.fault!;
  const name = campusRoomName(g, room);
  const time = count === 1 ? "1 settimana" : count + " settimane";
  return {
    roomId: room.id,
    name,
    count,
    time,
    cost: money(SERVICE.external),
    due: order?.due,
    client: order?.client,
    deadline: order
      ? order.client +
        (g.week > order.due ? " · in ritardo dalla settimana " : " · entro la settimana ") +
        order.due
      : undefined,
  };
}

/** A decision and the insolvency screen already have their own exclusive dialogue. */
export function urgentAction(g: Game) {
  if (g.pendingDecision || g.distress?.bankrupt) return;
  const project = waitingProgram(g);
  if (project)
    return {
      kind: "research",
      id: project.id,
      title: project.code + " aspetta una scelta",
      body: "Decidi come proseguire o rinvia per far ripartire il tempo.",
      action: "Apri progetto",
    } as const;
  if (g.cash < 0 && difficultyProfile(g).allowBankruptcy)
    return {
      kind: "cash",
      title: "Cassa in rosso",
      body: "Mancano " + money(-g.cash) + " per tornare in pari.",
      action: "Apri bilancio",
    } as const;
  const fault = stoppedLine(g);
  if (fault) {
    const room = g.rooms.find((r) => r.id === fault.roomId)!;
    const wait = "Riparazione gratuita tra " + fault.time + ".";
    const body =
      g.cash < SERVICE.external
        ? wait + " Per riparare subito mancano " + money(SERVICE.external - g.cash) + "."
        : !roomOnline(g, room)
          ? wait + " Ricollega la linea per farla riparare subito."
          : "Ripara subito per " +
            fault.cost +
            " o aspetta " +
            fault.time +
            " per la riparazione gratuita.";
    return {
      kind: "fault",
      id: fault.roomId,
      title: fault.name + " · Guasto per usura",
      body,
      deadline: fault.deadline,
      action: "Apri linea",
    } as const;
  }
  const late = g.jobs.find((j) => !j.ownProductId && j.due < g.week);
  if (late)
    return {
      kind: "late",
      id: late.id,
      title: late.client + " · Ordine in ritardo",
      body: "La consegna era prevista entro la settimana " + late.due + ".",
      action: "Vedi ordine",
    } as const;
}

export type UrgentAction = NonNullable<ReturnType<typeof urgentAction>>;

/** Enrich the existing 40-entry journal once, on a finished turn. Never during render, retry or load. */
export function recordTurn(previous: CampusGame, g: CampusGame): CampusGame {
  if (g.week !== previous.week + 1) return g;
  const run = g.scenario;
  const badges =
    run && run.id !== "sandbox" && previous.scenario?.id === run.id
      ? SCENARIOS[run.id].badges.slice(previous.scenario.stars, run.stars)
      : [];
  const award = badges.length
    ? (badges.length === 1 ? "Stella ottenuta · " : "Stelle ottenute · ") + badges.join(" e ")
    : "";
  const receipt = customerReceipt(g);
  const faults = g.log.filter((e) => e.week === g.week && e.news?.kind === "fault");
  const priority = faults.length > 1 ? stoppedLine(g)?.roomId : undefined;
  const fault = faults.find((e) => e.news?.roomId === priority) ?? faults[0];
  if (!receipt && !award && !fault) return g;
  const detail = [fault?.news?.detail, award, receipt?.message, receipt?.detail].filter(Boolean);
  const message = fault?.text ?? detail.shift()!;
  const entry: LogItem = {
    week: g.week,
    text: message,
    tone: fault ? "bad" : "good",
    news: {
      kind: fault ? "fault" : award ? "star" : "delivery",
      ...(fault ? { roomId: fault.news?.roomId } : {}),
      detail: detail.join("\n"),
    },
  };
  return { ...g, log: [entry, ...g.log.filter((e) => e !== fault)].slice(0, 40) };
}

/** Journal entries may come from older or imported saves. Never infer a live command from prose. */
export function readTurnNote(item: LogItem) {
  const news = item.news;
  if (!news || !["radio", "fault", "star", "delivery"].includes(news.kind)) return;
  return {
    kind: news.kind,
    roomId: typeof news.roomId === "string" ? news.roomId : undefined,
    detail: typeof news.detail === "string" ? news.detail : undefined,
  };
}

type Banner = { week: number; kind: string; tone: string; milestone?: unknown };
const level = (item: Banner) =>
  item.kind === "radio"
    ? 0
    : item.tone === "warning"
      ? 4
      : item.kind === "decision"
        ? 3
        : item.kind === "delivery"
          ? 2
          : 1;
export function shouldReplace(current: Banner | undefined, incoming: Banner) {
  if (!current) return true;
  if (current.week > incoming.week) return false;
  if (current.week < incoming.week) return incoming.kind !== "radio";
  return level(incoming) >= level(current);
}

export function turnCue(
  g: Game,
  options: {
    reward: boolean;
    first: boolean;
    paid: boolean;
    delivered: boolean;
    partnership: boolean;
    research?: "warning" | "success" | "info";
    transfer: boolean;
  },
) {
  if (g.distress?.bankrupt) return "none";
  if (g.pendingDecision) return "decision";
  if (
    waitingProgram(g) ||
    g.log.some((l) => l.week === g.week && l.news?.kind === "fault") ||
    options.research === "warning" ||
    (g.cash < 0 && difficultyProfile(g).allowBankruptcy)
  )
    return "warning";
  if (options.first || options.reward) return "milestone";
  if (options.partnership) return "partnership";
  if (options.delivered) return options.paid ? "cash" : "success";
  if (options.research === "success") return "success";
  return options.transfer ? "transfer" : "tick";
}
