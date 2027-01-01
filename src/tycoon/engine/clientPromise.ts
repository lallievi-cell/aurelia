import type { ClientReaction } from "@/tycoon/engine/clientOffers";
import { BALANCE } from "@/tycoon/balance";
import type { Job, Offer, ProductionReport } from "@/tycoon/model";

export type ClientPromise = "date-v1" | "quality-v1" | "service-v1";
export type PromiseResult = {
  relationshipChange?: import("@/tycoon/engine/clientRelationship").RelationshipChange;
  contactChange?: "paused" | "open" | "retry";
  clauseMissed?: boolean;
  reaction?: ClientReaction;
  priority: ClientPromise;
  weeksLate: number;
  repeated: boolean;
  delta: number;
  agreementId?: string;
  agreementDelta?: number;
};

const trust = BALANCE.clientTrust;

export function promiseFor(offer: Pick<Offer, "clientId" | "intro">): ClientPromise | undefined {
  if (offer.intro) return;
  if (offer.clientId === "oster") return "date-v1";
  if (offer.clientId === "marrow") return "quality-v1";
  return "service-v1";
}

export function promiseTerms(priority: ClientPromise, agreement = false) {
  if (agreement)
    return (
      "In ritardo perdi fino a " +
      BALANCE.partnership.trustLoss +
      " punti di fiducia una sola volta." +
      (priority === "quality-v1" ? " Gli scarti pesano anche se rifai il lotto." : "")
    );
  if (priority === "date-v1") return "Un ritardo costa " + trust.dateLoss + " punti di fiducia.";
  if (priority === "quality-v1")
    return "Dopo uno scarto, rifare il lotto non basta a recuperare la fiducia.";
  return "In ritardo non guadagni la fiducia del cliente.";
}

// Only the final accepted lot can settle an order. Failed attempts have already
// been charged. A missed partnership has a separate, once-only settlement.
export function closingTrust(job: Job, week: number, staffBonus: boolean) {
  if (job.promise && week > job.due) {
    return job.promise === "date-v1" && !job.partnershipId ? -trust.dateLoss : 0;
  }
  const ordinary =
    job.scrap === 0 ? trust.clean : job.promise === "quality-v1" ? 0 : trust.recovered;
  return ordinary + (staffBonus ? trust.staff : 0);
}

export function attachAgreement(report: ProductionReport | undefined, id: string, delta: number) {
  const result = report?.deliveries.find((row) => row.promise?.agreementId === id)?.promise;
  if (result) {
    result.agreementDelta = delta;
    result.delta += delta;
  }
}

export function trustText(delta: number) {
  if (!delta) return "Fiducia invariata";
  return "Fiducia " + (delta > 0 ? "+" : "−") + Math.abs(delta).toLocaleString("it-IT");
}

export function promiseReceipt(result?: PromiseResult) {
  if (
    !result ||
    !Number.isInteger(result.weeksLate) ||
    result.weeksLate < 0 ||
    !Number.isFinite(result.delta) ||
    Math.abs(result.delta) > 100
  )
    return;
  const late = result.weeksLate;
  const quality = result.priority === "quality-v1";
  const reason = late
    ? late === 1
      ? "Una settimana di ritardo"
      : late + " settimane di ritardo"
    : result.repeated
      ? "In tempo dopo uno scarto"
      : quality
        ? "In tempo, senza scarti"
        : "In tempo";
  const agreement =
    result.agreementDelta !== undefined
      ? late
        ? " · Accordo scaduto"
        : result.clauseMissed
          ? " · Premio ridotto per lo scarto"
          : " · Accordo rispettato"
      : result.agreementId && late
        ? " · Accordo già chiuso"
        : "";
  const recovery =
    result.contactChange === "paused"
      ? "Nuovi ordini sospesi. Apri la scheda del cliente per proporre una prova."
      : result.contactChange === "retry"
        ? "Il cliente aspetta un’altra prova. Riprova dalla sua scheda."
        : result.contactChange === "open"
          ? "Il cliente è pronto a ordinare di nuovo."
          : late && quality
            ? "Consegna il prossimo ordine in tempo e senza scarti."
            : late
              ? result.delta < 0
                ? "Consegna il prossimo ordine in tempo per recuperare."
                : "Rispetta la data del prossimo ordine."
              : result.clauseMissed || (quality && result.repeated)
                ? "Per il prossimo ordine punta a una consegna senza scarti."
                : "";
  return { text: reason + agreement + " · " + trustText(result.delta), recovery };
}
