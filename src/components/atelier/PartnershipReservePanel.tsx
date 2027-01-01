import { Commitment } from "./Portfolio";
import { partnershipImpact } from "@/tycoon/engine/clientPortfolio";
import { partnerText } from "@/tycoon/engine/clientOffers";
import { promiseFor, promiseTerms } from "@/tycoon/engine/clientPromise";
import {ServiceTitle} from "./ServiceTitle";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  PARTNERSHIP_CLAUSE_LABEL,
  TIER_LABEL,
  dismissPartnershipSummary,
  euro,
  gearDef,
  meetingService,
  partnershipProposals,
  powerReport,
  quotePartnership,
  reserveStatus,
  campusRoomName,
  setReserveTarget,
  toggleNetwork,
  signPartnership,
  type Game,
  type PartnershipClause,
  type Room,
} from "@/tycoon/model";
import { soundPartnership } from "@/tycoon/audio";

const CLAUSE_KEYS: readonly PartnershipClause[] = ["zeroScrap", "fastTrack", "volume"];
const CLAUSE_DESC: Record<PartnershipClause, string> = {
  zeroScrap: "Se consegni almeno 1 scarto, il premio obiettivi scende al 60%.",
  fastTrack: "Scadenza anticipata di 3 settimane e penale ritardo maggiorata.",
  volume: "Richiede 1 lotto in più sullo stesso accordo.",
};

export function PartnershipPanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
}) {
  const svc = meetingService(game, room);
  const proposals = useMemo(() => partnershipProposals(game, room.id), [game, room.id]);
  const [clientId, setClientId] = useState<string>(() => proposals[0]?.client.id ?? "");
  const [clauses, setClauses] = useState<PartnershipClause[]>([]);

  const selectedClientId = proposals.some((p) => p.client.id === clientId)
    ? clientId
    : proposals[0]?.client.id ?? "";

  const quote = useMemo(
    () =>
      selectedClientId && !svc.active
        ? quotePartnership(game, room.id, selectedClientId, clauses)
        : null,
    [game, room.id, selectedClientId, clauses, svc.active],
  );
  const impact = useMemo(() => quote && typeof quote !== "string" && !quote.block
    ? partnershipImpact(game, room.id, selectedClientId, clauses) : undefined,
    [game, room.id, selectedClientId, clauses, quote]);

  const toggleClause = (c: PartnershipClause) =>
    setClauses((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const agreement = svc.active ?? svc.last;
  const signedHere = useRef<string | undefined>(undefined);
  const agreementCard = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!agreement?.id || agreement.id !== signedHere.current) return;
    signedHere.current = undefined;
    // The form below disappears on signature. Keep the receipt in view
    // without moving the panel again on a weekly update or a saved game.
    agreementCard.current?.focus({ preventScroll: true });
    agreementCard.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [agreement?.id]);

  if (room.type !== "meeting") return null;

  return (
    <section
      className="grid gap-3 rounded-xl border border-line bg-card/80 p-3 text-sm"
      data-testid="partnership-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-base">Accordi a obiettivi</strong>
        <span
          className={
            "rounded-full px-2.5 py-0.5 text-xs font-bold " +
            (svc.active
              ? "bg-[#d8efe5] text-[#145946]"
              : svc.ready
                ? "bg-[#e8f0ec] text-[#284f48]"
                : "bg-[#f8e7d3] text-[#8c4b14]")
          }
        >
          {svc.active ? "Accordo attivo" : svc.ready ? "Pronta" : "In preparazione"}
        </span>
      </div>

      {svc.hasDossierRack && (
        <p className="rounded-lg bg-[#f3efe2] px-2.5 py-1.5 text-xs font-semibold text-[#5a4a2d]" data-testid="partnership-dossier-rack">
          Portafascicoli clienti ·{" "}
          {svc.active
            ? `${svc.active.clientName}: ${svc.active.delivered}/${svc.active.targetBatches} lotti entro sett. ${svc.active.dueWeek}`
            : "Nessun fascicolo aperto"}
        </p>
      )}

      {!svc.ready && (
        <p className="rounded-lg border border-[#e3c79e] bg-[#fbf4e7] px-3 py-2 text-xs text-[#7a4212]">
          {svc.reason}
        </p>
      )}

      {agreement && (agreement.status === "active" || agreement.status === "completed" || agreement.status === "failed") && (
        <article
          className={
            "grid gap-2 rounded-xl border p-3 " +
            (agreement.status === "active"
              ? "border-[#7eb9a6] bg-[#eef7f3]"
              : agreement.status === "completed"
                ? "border-[#d8b45c] bg-[#fbf6e7]"
                : "border-[#dfaba4] bg-[#fbefed]")
          }
          data-testid="partnership-agreement-card"
          ref={agreementCard}
          tabIndex={-1}
          aria-label={"Accordo con " + agreement.clientName}
          data-status={agreement.status}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong>{agreement.clientName}</strong>
            <span className="text-xs font-bold uppercase tracking-wide text-mist">
              {agreement.status === "active"
                ? `Entro sett. ${agreement.dueWeek}`
                : agreement.status === "completed"
                  ? "Obiettivo centrato"
                  : "Scaduto"}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[#dce7e2]">
            <div
              className={
                "h-full rounded-full transition-all " +
                (agreement.status === "failed" ? "bg-[#c8564a]" : "bg-[#1f7d65]")
              }
              style={{
                width: `${Math.min(100, Math.round((agreement.delivered / Math.max(1, agreement.targetBatches)) * 100))}%`,
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="block text-mist">Progresso</span>
              <strong>
                {agreement.delivered}/{agreement.targetBatches} lotti ({TIER_LABEL[agreement.tier]})
              </strong>
            </div>
            <div>
              <span className="block text-mist">Premio obiettivi</span>
              <strong>+{euro(agreement.milestoneBonus)}</strong>
            </div>
            <div>
              <span className="block text-mist">Scarti registrati</span>
              <strong>{agreement.scrapped}</strong>
            </div>
            <div>
              <span className="block text-mist">Penale ritardo</span>
              <strong>{euro(agreement.latePenalty)}</strong>
            </div>
          </div>
          {agreement.clauses.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {agreement.clauses.map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#234d46]"
                >
                  {c==="fastTrack"&&agreement.clientId==="ilex"?"Consegna accelerata":PARTNERSHIP_CLAUSE_LABEL[c]}
                </span>
              ))}
            </div>
          )}
          {agreement.status !== "active" && (
            <button
              type="button"
              className="min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold"
              data-testid="dismiss-partnership"
              onClick={() => apply(dismissPartnershipSummary(game))}
            >
              Chiudi riepilogo e negozia nuovo accordo
            </button>
          )}
        </article>
      )}

      {!svc.active && !proposals.some(p=>p.tier==="sterile") && (
        <p className="text-xs">Per incontrare Nordlicht e Petra Bio serve la Suite sterile con un bioreattore.</p>
      )}
      {!svc.active && proposals.length > 0 && (
        <div className="grid gap-2.5">
          <label className="grid gap-1 text-xs font-semibold">
            <span>Cliente partner</span>
            <select
              className="min-h-11 rounded-lg border border-line bg-white px-2.5 text-sm font-normal"
              data-testid="partnership-client-select"
              value={selectedClientId}
              onChange={(e) => setClientId(e.target.value)}
            >
              {proposals.map((p) => (
                <option key={p.client.id} value={p.client.id}>
                  {p.client.name} · fiducia {Math.round(p.client.trust)} · fascia {TIER_LABEL[p.tier]}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-1.5" role="group" aria-label="Clausole negoziabili">
            <span className="text-xs font-semibold">Clausole opzionali</span>
            {CLAUSE_KEYS.map((key) => {
              const active = clauses.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  data-testid={"partnership-clause-" + key}
                  onClick={() => toggleClause(key)}
                  className={
                    "min-h-11 rounded-lg border px-3 py-2 text-left text-xs transition " +
                    (active
                      ? "border-[#1f7d65] bg-[#e5f4ee] text-[#114a3b]"
                      : "border-line bg-white text-ink")
                  }
                >
                  <strong className="block">{key==="fastTrack"&&selectedClientId==="ilex"?"Consegna accelerata (−3 sett., +12%)":PARTNERSHIP_CLAUSE_LABEL[key]}</strong>
                  <span className="font-normal text-mist">{CLAUSE_DESC[key]}</span>
                </button>
              );
            })}
          </div>

          {quote && typeof quote !== "string" && (
            <div className="grid gap-2 rounded-xl border border-[#c7d6ce] bg-[#f5faf7] p-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-mist">Obiettivo</span>
                  <strong>
                    {quote.targetBatches} lotti · sett. {quote.dueWeek}
                  </strong>
                </div>
                <div>
                  <span className="block text-mist">Premio (+{quote.bonusPct}%)</span>
                  <strong>{euro(quote.milestoneBonus)}</strong>
                </div>
                <div>
                  <span className="block text-mist">Compenso lotti</span>
                  <strong>{euro(quote.baseOrderPay)}</strong>
                </div>
                <div>
                  <span className="block text-mist">Penale ritardo</span>
                  <strong>{euro(quote.latePenalty)}</strong>
                </div>
              </div>
              {quote.relationshipWeeks>0&&<p data-testid="agreement-loyalty">
                La scadenza include {quote.relationshipWeeks===1?"una settimana":"due settimane"} in più per gli accordi rispettati.
              </p>}
              <Commitment impact={impact} agreement/>
              <p data-testid="partner-policy">{partnerText(quote.client)}</p>
              <p>{promiseTerms(promiseFor({clientId:selectedClientId})!, true)}</p>
              <button
                type="button"
                data-testid="sign-partnership"
                disabled={!!quote.block}
                onClick={() => {
                  const next = signPartnership(game, room.id, selectedClientId, clauses);
                  if (typeof next !== "string") signedHere.current = next.partnership?.id;
                  apply(next);
                  if (typeof next !== "string") soundPartnership();
                }}
                className="min-h-11 rounded-lg bg-[#1d6f5a] px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#dce7e2] disabled:text-[#15384b]"
              >
                {quote.block ? quote.block : `Firma accordo · ${euro(quote.meetingCost)}`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function PowerReservePanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
}) {
  const status = reserveStatus(game);
  if (room.type !== "power" || !room.slots.some((s) => s.item?.defId === "accumulatore")) return null;

  const poweredRooms = game.rooms.filter(
    (r) => r.id !== room.id && r.slots.some((s) => s.item && gearDef(s.item.defId).kw > 0),
  );
  const litCells = Math.max(0, Math.min(6, Math.round(status.levelRatio * 6)));
  const power = powerReport(game);
  // A local target is a fallback. Preview what it would receive with sharing suspended.
  const center = power.sharing && game.rooms.find(r => r.type === "energycenter");
  const local = center ? toggleNetwork(game, center.id) : game;
  const stateLabel = !status.active
    ? "Inattivo"
    : status.coveringKw > 0
      ? power.sharing
        ? `Condivisa · ${status.coveringKw} kW`
        : `In supporto su ${status.targetName ?? "reparto"} (−${status.coveringKw} kW)`
      : status.surplusKw > 0 && status.charge < status.maxCharge
        ? `In carica (+${Math.min(status.chargeRate, status.surplusKw, status.maxCharge - status.charge)} kW/sett.)`
        : status.charge >= status.maxCharge
          ? "Carico"
          : status.charge <= 0
            ? "Scarico"
            : "Pronto";

  return (
    <section
      className="campus-course ops-module"
      data-testid="power-reserve-panel"
    >
      <ServiceTitle symbol="reserve" title="Accumulatore" status={stateLabel}/>
      <div className="grid grid-cols-6 gap-1" aria-label={`Carica ${status.charge} su ${status.maxCharge} kW·settimana`}>
        {Array.from({ length: 6 }, (_, i) => {
          const filled = i < litCells;
          const color = !filled
            ? "bg-[#dbe4e0]"
            : litCells <= 1
              ? "bg-[#c95347]"
              : litCells <= 2
                ? "bg-[#d99d3b]"
                : "bg-[#229678]";
          return <span key={i} className={"h-3 rounded-sm " + color} />;
        })}
      </div>

      <div className="ops-values reserve-values">
        <span>Carica<b>{status.charge}/{status.maxCharge}</b>kW·sett.</span>
        <span>Ricarica max<b>+{status.chargeRate}</b>kW / sett.</span>
        <span>Potenza max<b>{status.drawCap}</b>kW</span>
      </div>
      {!power.sharing&&status.active&&status.targetId&&status.targetDeficitKw>0&&<div className="reserve-alert" data-testid="reserve-short">
        <strong>{status.coveringKw?"Copertura parziale":"Potenza insufficiente"} · {status.targetName}</strong>
        <span>Restano senza corrente {status.targetDeficitKw} kW. Ogni strumento richiede la sua potenza completa.</span>
      </div>}
      {status.weeksAutonomy !== null && (
        <p className="text-xs text-mist">
          Autonomia stimata al picco attuale · <strong>{status.weeksAutonomy} sett.</strong>
        </p>
      )}
      {status.hasIndicator && (
        <p className="rounded-lg bg-[#f3efe2] px-2.5 py-1.5 text-xs font-semibold text-[#5a4a2d]" data-testid="reserve-indicator-note">
          Indicatore di riserva · Rete {power.demand}/{power.supply} kW ·{" "}
          {status.coveringKw > 0 ? `coperti ${status.coveringKw} kW` : `${Math.round(status.levelRatio * 100)}% carica`}
        </p>
      )}

      <div className="grid gap-1.5">
        <span className="text-xs font-semibold">{power.sharing ? "Protezione locale di emergenza" : "Reparto protetto durante i picchi"}</span>
        {power.sharing && <small data-testid="reserve-fallback">La carica è condivisa. La scelta qui sotto vale solo quando la rete si ferma o disattivi la condivisione.</small>}
        {!status.active && <small className="course-warning">Ricollega o riattiva la Centralina per scegliere il reparto.</small>}
        <button
          type="button"
          disabled={!status.active}
          data-testid="reserve-target-none"
          aria-pressed={!status.targetId}
          onClick={() => apply(setReserveTarget(game, null))}
          className={
            "min-h-11 rounded-lg border px-3 py-2 text-left text-xs font-semibold " +
            (!status.targetId
              ? "border-[#1f7d65] bg-[#e5f4ee] text-[#114a3b]"
              : "border-line bg-white text-ink")
          }
        >
          Nessun reparto selezionato
        </button>
        {poweredRooms.map((target) => {
          const selected = status.targetId === target.id;
          const plan=selected||typeof local==="string"?local:setReserveTarget(local,target.id);
          const outcome=typeof plan==="string"?null:powerReport(plan);
          const used=outcome?.reserveUsed??0;
          const off=outcome?.off.filter(hit=>hit.roomId===target.id).length??0;
          return (
            <button
              key={target.id}
              type="button"
              disabled={!status.active}
              data-testid={"reserve-target-" + target.id}
              aria-pressed={selected}
              onClick={() => apply(setReserveTarget(game, target.id))}
              className="reserve-option"
            >
              <span>{campusRoomName(game,target)}
                <small>{!outcome?"Inattivo":off===1?"1 utenza resta spenta":off?off+" utenze restano spente":used?"Copertura completa":"Nessun intervento"}</small>
              </span><b>{used} kW</b>
            </button>
          );
        })}
      </div>
    </section>
  );
}
