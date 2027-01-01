import type { NaraPlan } from "@/tycoon/engine/nara";
import { BALANCE } from "@/tycoon/balance";
import type { Client, ContractKind, Game, Job, Tier } from "@/tycoon/model";

const rules = BALANCE.clientBusiness;
export const suiteOnly = (id: string) => id === "petra" || id === "nord";
export const needsTrial = (client: Client) =>
  suiteOnly(client.id) && client.trust < rules.established;
export const compatibleClient = (id: string, tier: Tier) => suiteOnly(id) === (tier === "sterile");
export const trialBlock =
  "Completa un ordine di prova nella Suite sterile e raggiungi " +
  rules.established +
  " di fiducia.";

// Each ID describes an offer as quoted. Never infer signed terms from today's
// trust, equipment, customer profile or most recent delivery.
const deals = {
  flexible: "lumen",
  retry: "lumen",
  recurring: "siena",
  return: "siena",
  learning: "quill",
  nordTrial: "nord",
  petraTrial: "petra",
  shipment: "nord",
  reliable: "petra",
  urgent: "ilex",
  regular: "monte",
  starter: "nara",
  growth: "nara",
} as const;
export type ClientDeal = keyof typeof deals;
export function validDeal(id: string, value: unknown): value is ClientDeal {
  return (
    typeof value === "string" && Object.hasOwn(deals, value) && deals[value as ClientDeal] === id
  );
}
export function trialDeal(deal?: ClientDeal) {
  return deal === "nordTrial" || deal === "petraTrial";
}

export function returnWeek(plan: NaraPlan) {
  return plan.decision + BALANCE.nara.pause;
}
export function naraBlock(g: Game, id: string) {
  const p = g.nara;
  if (id !== "nara" || !p) return;
  if (!p.outcome) return "Nara aspetta una risposta sui fondi fino a S" + p.decision + ".";
  if (p.outcome === "deferred" && g.week < returnWeek(p))
    return "Nara riprende gli ordini a S" + returnWeek(p) + ".";
}

export function customerBusy(g: Game, id: string) {
  return (
    g.jobs.some((j) => !j.ownProductId && j.clientId === id && j.done < j.batches) ||
    g.offers.some((o) => o.expires >= g.week && o.clientId === id)
  );
}

export function selectClient(
  g: Game,
  tier: Tier,
  kind: ContractKind,
  draw: (seed: number) => number,
  urgentLine: () => boolean,
) {
  const free = g.clients.filter(
    (c) => !c.memory?.relationship?.suspended && !naraBlock(g, c.id) && !customerBusy(g, c.id),
  );
  const eligible = free.filter(
    (c) => compatibleClient(c.id, tier) && (c.id !== "ilex" || (kind === "rush" && urgentLine())),
  );
  if (!eligible.length) return;
  // Give both specialists a first contact, including when a generalist has
  // higher trust. Neither a full desk nor low trust can change eligibility.
  const ticket = draw(g.seq * 3 + g.week + free.length);
  if (tier === "sterile") {
    const last = Math.min(...eligible.map((c) => c.last));
    const waiting = eligible.filter((c) => c.last === last);
    return waiting[Math.floor(ticket * waiting.length)];
  }
  let pool = eligible;
  if (tier !== "pilota") {
    const familiar = pool.filter((c) => c.trust >= rules.established);
    if (familiar.length) pool = familiar;
  }
  const fans = pool.filter((c) => c.taste === tier);
  if (fans.length && draw(g.seq + g.week) > 0.35) pool = fans;
  // Preserve the deterministic position of still-eligible regulars when a
  // different company leaves the pool. Reassign only unavailable tickets.
  const slots = pool.every((p) => p.taste === tier) ? free.filter((c) => c.taste === tier) : free;
  const position = slots[Math.floor(draw(g.seq * 3 + g.week + slots.length) * slots.length)];
  return position && pool.includes(position) ? position : pool[Math.floor(ticket * pool.length)];
}

export type ClientChannel =
  "invitation" | "offer" | "renewal" | "return" | "agreement" | "recovery";
export function clientDealFor(
  client: Client,
  kind: ContractKind,
  channel: ClientChannel,
): ClientDeal | undefined {
  const c = client.memory,
    last = c?.history[0];
  if (channel === "agreement" && !["quill", "monte", "nord", "petra"].includes(client.id)) return;
  if (kind !== "routine" && client.id === "lumen") return;
  switch (client.id) {
    case "lumen":
      return channel === "offer" &&
        kind === "routine" &&
        last &&
        (last.scrap > 0 || last.week > last.due)
        ? "retry"
        : "flexible";
    case "siena":
      return channel === "return" ? "return" : "recurring";
    case "quill":
      return "learning";
    case "nord":
      return needsTrial(client) ? "nordTrial" : "shipment";
    case "petra":
      return needsTrial(client) ? "petraTrial" : "reliable";
    case "ilex":
      return kind === "rush" ? "urgent" : undefined;
    case "monte":
      return "regular";
    case "nara":
      return c?.onTime ? "growth" : "starter";
  }
}
export function dealTerms(
  deal: ClientDeal | undefined,
  kind: ContractKind,
  batches: number,
  channel: ClientChannel,
) {
  const trial = trialDeal(deal);
  const ordinary = kind === "routine";
  const repeat = channel === "renewal";
  return {
    batches:
      trial || deal === "retry"
        ? 1
        : ordinary && deal === "starter"
          ? Math.min(2, batches)
          : ordinary && deal === "growth"
            ? Math.max(3, batches)
            : ordinary && deal === "reliable"
              ? 2
              : ordinary && deal === "shipment"
                ? 3
                : ordinary && (deal === "flexible" || deal === "return")
                  ? Math.min(2, batches)
                  : batches,
    multiplier: trial
      ? rules.trialRate
      : deal === "learning"
        ? rules.quillRate
        : deal === "regular"
          ? rules.wardRate
          : 1,
    science: deal === "learning" ? rules.quillScience : 0,
    extraWeeks:
      ordinary && (deal === "flexible" || deal === "retry")
        ? rules.lumenBuffer
        : repeat && deal === "recurring"
          ? 1
          : 0,
  };
}

export function dealText(deal?: ClientDeal): string | undefined {
  switch (deal) {
    case "retry":
      return "Segui un solo lotto per ripartire con calma.";
    case "flexible":
      return "Lumen concede due settimane in più sugli ordini ordinari.";
    case "recurring":
      return "In tempo e senza scarti, Siena può tornare subito.";
    case "return":
      return "Siena torna dopo la consegna puntuale. Premio del 5% incluso.";
    case "learning":
      return "Compenso ridotto del 2%. A fine ordine ottieni anche 0,3 punti di conoscenza.";
    case "nordTrial":
      return "Un lotto di prova nella Suite sterile. A 32 di fiducia puoi trattare un accordo.";
    case "petraTrial":
      return "Prova nella Suite sterile. L’isolatore riduce gli scarti. Accordi da 32 di fiducia.";
    case "shipment":
      return "Nordlicht riserva le sue forniture alla Suite sterile.";
    case "reliable":
      return "Solo Suite sterile. L’isolatore riduce il rischio di scarti.";
    case "urgent":
      return "Ilex paga la rapidità. Se sfori, scatta la penale.";
    case "regular":
      return "Compenso ridotto del 3%. Consegna in tempo per guadagnare 1 punto di reputazione.";
    case "starter":
      return "Una consegna puntuale apre la strada a ordini più grandi.";
    case "growth":
      return "Dopo la prima consegna puntuale, Nara può affidarti tre lotti.";
  }
}

export function clientPolicy(c: Client) {
  if (c.id === "oster") return "Un ritardo su un ordine ordinario costa 3 punti di fiducia.";
  if (c.id === "marrow") return "Rifare un lotto scartato non cancella la perdita di fiducia.";
  if (c.id === "ilex") return "Cerca linee capaci di gestire le sue urgenze.";
  return dealText(clientDealFor(c, "routine", "offer"));
}

export type ClientReaction =
  | "again"
  | "learned"
  | "trialPassed"
  | "trialAgain"
  | "larger"
  | "regular"
  | "capped"
  | "noBonus"
  | "retry"
  | "urgent"
  | "sterile"
  | "date"
  | "clean"
  | "repeat";
const reactions: Record<ClientReaction, string> = {
  again: "Siena ha lasciato una nuova offerta.",
  learned: "Quill ti lascia anche 0,3 punti di conoscenza.",
  trialPassed: "Prova riuscita. Hai la fiducia per un accordo.",
  trialAgain: "Fiducia sotto 32. Potrai riprovare con un lotto.",
  larger: "Nara è pronta a ordinare tre lotti.",
  regular: "Monteluce · Reputazione +1.",
  capped: "Monteluce · Reputazione al massimo.",
  noBonus: "Monteluce · Il ritardo costa il premio di reputazione.",
  retry: "Con Lumen puoi ripartire da un lotto ordinario.",
  urgent: "Ilex · Premio urgenza mantenuto.",
  sterile: "Fornitura della Suite sterile completata.",
  date: "«La data era importante. Grazie.»",
  clean: "«Nemmeno uno scarto. È quello che volevamo.»",
  repeat: "Siena · Per tornare subito servono puntualità e zero scarti.",
};
export function reactionText(code?: ClientReaction) {
  if (code && Object.hasOwn(reactions, code)) return reactions[code];
}
export function closingReaction(
  job: Job,
  client: Client,
  onTime: boolean,
  followed: boolean,
  standing: number,
): ClientReaction | undefined {
  if (job.intro || job.recoveryOrder || !job.promise) return;
  const deal = job.clientDeal;
  if (trialDeal(deal)) return needsTrial(client) ? "trialAgain" : "trialPassed";
  if (deal === "learning" && job.science === rules.quillScience) return "learned";
  if (deal === "regular") return !onTime ? "noBonus" : standing >= 1 ? "regular" : "capped";
  if (deal === "starter" && onTime && !client.memory?.onTime) return "larger";
  if (deal === "urgent" && onTime) return "urgent";
  if ((deal === "recurring" || deal === "return") && followed) return "again";
  if (deal === "recurring" && (!onTime || job.scrap)) return "repeat";
  if ((deal === "retry" || deal === "flexible") && (!onTime || job.scrap)) return "retry";
  if ((deal === "shipment" || deal === "reliable") && onTime) return "sterile";
  if (job.promise === "date-v1" && onTime) return "date";
  if (job.promise === "quality-v1" && onTime && !job.scrap) return "clean";
}

export function partnerText(c: Client) {
  if (suiteOnly(c.id))
    return c.id === "petra"
      ? "Solo Suite sterile. L’isolatore riduce gli scarti."
      : "Nordlicht richiede una Suite sterile operativa.";
  if (c.id === "siena") return "Con l’Agenda puoi riservare la linea per il prossimo ordine.";
  if (c.id === "lumen") return "Lumen concede due settimane in più per completare l’accordo.";
  if (c.id === "ilex")
    return "Ilex offre 2 punti percentuali di premio in più per la consegna accelerata.";
  if (c.id === "nara") return "Nara amplia il volume dopo una prima consegna puntuale.";
  return clientPolicy(c);
}
