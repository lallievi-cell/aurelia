import { BALANCE } from "@/tycoon/balance";
import type { Client, Game, Offer } from "@/tycoon/model";
import { seedFromString } from "@/tycoon/engine/foundation";
import { kept } from "@/tycoon/engine/clientRelationship";
import { compatibleClient, customerBusy, returnWeek } from "@/tycoon/engine/clientOffers";

const rules = BALANCE.nara;
export type Invitation = "expansion" | "bridge" | "return";
export type NaraPlan = {
  version: 1;
  start: number;
  decision: number;
  outcome?: "funded" | "deferred";
  bridge?: string;
};

export function newProject(g: Game, client: Client) {
  return client.id === "nara" && g.marketSeed !== undefined && !g.nara;
}

// A single independent market signal. Do not advance the production RNG or
// tie this decision to the order in which the player reads the proposals.
function funding(g: Game) {
  return seedFromString("nara:" + g.marketSeed) % 2 === 0 ? "funded" : "deferred";
}
function canCover(id: string) {
  return id !== "nara" && id !== "ilex" && compatibleClient(id, "pilota");
}
function otherClient(g: Game) {
  return g.clients
    .filter((c) => {
      if (!canCover(c.id) || c.memory?.relationship?.suspended || customerBusy(g, c.id))
        return false;
      const row = c.memory?.history[0];
      return (
        row &&
        row.kind !== "recovery" &&
        kept(row) &&
        row.week <= g.week &&
        g.week - row.week <= rules.recent
      );
    })
    .sort(
      (a, b) =>
        b.memory!.history[0]!.week - a.memory!.history[0]!.week ||
        b.trust - a.trust ||
        a.id.localeCompare(b.id),
    )[0];
}

export function restoreNara(g: Game) {
  const p = g.nara;
  if (
    p &&
    g.marketSeed !== undefined &&
    p.version === 1 &&
    Number.isSafeInteger(p.start) &&
    p.start > 0 &&
    p.start <= g.week &&
    p.decision === p.start + rules.notice &&
    (g.week < p.decision ? p.outcome === undefined : p.outcome === funding(g))
  ) {
    if (
      p.bridge !== undefined &&
      (p.outcome !== "deferred" || !g.clients.some((c) => c.id === p.bridge && canCover(c.id)))
    )
      delete p.bridge;
  } else delete g.nara;
  for (const o of [...g.offers, ...g.jobs]) {
    if (o.story === undefined) continue;
    const s = g.nara;
    const valid =
      s &&
      o.tier === "pilota" &&
      o.contractKind === "routine" &&
      !o.intro &&
      !o.recoveryOrder &&
      (o.story === "expansion"
        ? s.outcome === "funded" && o.batches === rules.volume && o.clientId === "nara"
        : o.story === "return"
          ? s.outcome === "deferred" &&
            g.week >= returnWeek(s) &&
            o.clientId === "nara" &&
            o.batches === 1
          : o.story === "bridge" &&
            s.outcome === "deferred" &&
            o.clientId === s.bridge &&
            o.batches === 2);
    if (!valid) {
      delete o.story;
      continue;
    }
    // Respect signed terms. Open invitations must still belong to the
    // corresponding window, even when an edited backup is imported.
    if ("due" in o) continue;
    const issued = o.expires - rules.signWeeks + 1;
    if (
      !Number.isSafeInteger(issued) ||
      issued > g.week ||
      o.expires < g.week ||
      (o.story === "expansion"
        ? issued !== s.decision
        : o.story === "return"
          ? issued !== returnWeek(s)
          : issued < s.decision || o.expires >= returnWeek(s))
    ) {
      delete o.story;
    } else if (o.story === "expansion") {
      o.dueWeeks = s.decision + rules.duration - g.week;
    }
  }
}

type Publish = (client: Client, kind: Invitation) => Offer | undefined;
type News = (detail: string) => void;

// Run once per settled week, with the client history already updated. The
// commercial desk may be full. A direct invitation never evicts a public bid.
export function advanceNara(g: Game, publish: Publish, news: News) {
  if (g.marketSeed === undefined) return;
  const client = g.clients.find((c) => c.id === "nara");
  if (!client) return;
  const canContact = () => !client.memory?.relationship?.suspended && !customerBusy(g, client.id);
  const p = g.nara;
  if (!p) {
    const row = client.memory?.history[0];
    if (
      !row ||
      row.week !== g.week ||
      row.lots < 2 ||
      (row.kind !== "order" && row.kind !== "renewal") ||
      !kept(row) ||
      !canContact()
    )
      return;
    const decision = g.week + rules.notice;
    g.nara = { version: 1, start: g.week, decision };
    news(
      "Nara aspetta i fondi · risposta a S" +
        decision +
        ". Se arrivano serviranno " +
        rules.volume +
        " lotti entro S" +
        (decision + rules.duration) +
        ".",
    );
    return;
  }
  if (g.week < p.decision) return;
  if (g.week === p.decision && !p.outcome) {
    p.outcome = funding(g);
    if (p.outcome === "funded") {
      if (canContact()) {
        const o = publish(client, "expansion");
        if (!o) return;
        news(
          "Nara ha ottenuto i fondi · " +
            o.batches +
            " lotti entro S" +
            (g.week + o.dueWeeks) +
            ". Firma entro S" +
            o.expires +
            ".",
        );
      }
      return;
    }
    news("Nara rimanda il progetto. Gli ordini riprendono a S" + returnWeek(p) + ".");
  }
  if (p.outcome === "funded") {
    const o = g.offers.find((o) => o.story === "expansion");
    if (o) o.dueWeeks = p.decision + rules.duration - g.week;
  } else if (p.outcome === "deferred") {
    if (g.week === returnWeek(p) && canContact()) {
      const o = publish(client, "return");
      if (!o) return;
      news("Nara è tornata con un lotto. Firma entro S" + o.expires + ".");
    } else if (!p.bridge && g.week < returnWeek(p) - rules.signWeeks + 1) {
      const replacement = otherClient(g);
      if (replacement) {
        const o = publish(replacement, "bridge");
        if (!o) return;
        p.bridge = replacement.id;
        news(
          replacement.name +
            " anticipa due lotti mentre Nara aspetta. Firma entro S" +
            o.expires +
            ".",
        );
      }
    }
  }
}
