import { StudioMarket } from "./MarketStudyPanel";
import { useMemo, useState } from "react";
import { BALANCE } from "@/tycoon/balance";
import {
  PRODUCT_PROFILE_LABEL,
  STAGE_LABEL,
  applyProductProfile,
  applyPrototypeChoice,
  cancelProductDev,
  devStudioService,
  discardPrototypeStudy,
  euro,
  hasMastery,
  productDevCandidates,
  prototypeCandidates,
  prototypeService,
  startProductDev,
  startPrototypeStudy,
  type Game,
  type Room,
} from "@/tycoon/model";
import { soundPrototype } from "@/tycoon/audio";

const signed = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;
const change = (factor: number) => signed(Math.round((factor - 1) * 100)) + "%";
const proto = BALANCE.prototyping;
const profile = BALANCE.productDev;

export function PrototypeLabPanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
}) {
  const svc = prototypeService(game, room);
  const candidates = useMemo(() => prototypeCandidates(game), [game]);
  const [picked, setPicked] = useState<string>(() => candidates[0]?.id ?? "");

  const selectedId = candidates.some((p) => p.id === picked)
    ? picked
    : candidates[0]?.id ?? "";

  if (room.type !== "proto") return null;

  const study = svc.study;
  const mastery = hasMastery(game, "prototipi");
  const maxCost = study ? Math.max(...study.options.map((o) => o.estPhaseCost), 1) : 1;
  const maxWeeks = study ? Math.max(...study.options.map((o) => o.estWeeks), 1) : 1;

  return (
    <section
      className="grid gap-3 rounded-xl border border-line bg-card/80 p-3 text-sm"
      data-testid="prototype-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-base">Confronta i prototipi</strong>
        <span
          className={
            "rounded-full px-2.5 py-0.5 text-xs font-bold " +
            (study?.done
              ? "bg-[#d8efe5] text-[#145946]"
              : study
                ? "bg-[#e8f0ec] text-[#284f48]"
                : svc.ready
                  ? "bg-[#e8f0ec] text-[#284f48]"
                  : "bg-[#f8e7d3] text-[#8c4b14]")
          }
        >
          {study?.done
            ? "Confronto pronto"
            : study
              ? "In analisi (1 sett.)"
              : svc.ready
                ? "Pronto"
                : "In preparazione"}
        </span>
      </div>

      {svc.hasDrawer && (
        <p
          className="rounded-lg bg-[#f3efe2] px-2.5 py-1.5 text-xs font-semibold text-[#5a4a2d]"
          data-testid="prototype-drawer-note"
        >
          Cassettiera modelli ·{" "}
          {svc.lastStudy
            ? `Ultimo confronto: ${svc.lastStudy.programCode} (${svc.lastStudy.appliedChoice === "rapido" ? "Rapido" : "Economico"})`
            : study
              ? `In corso: ${study.programCode}`
              : "Nessun confronto archiviato"}
        </p>
      )}

      {!svc.ready && (
        <p className="rounded-lg border border-[#e3c79e] bg-[#fbf4e7] px-3 py-2 text-xs text-[#7a4212]">
          {svc.reason}
        </p>
      )}

      {study && (
        <div className="grid gap-2.5 rounded-xl border border-[#7eb9a6] bg-[#eef7f3] p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong>
              {study.programCode} · {study.indication}
            </strong>
            <span className="text-xs font-bold uppercase tracking-wide text-mist">
              {study.done ? "Scegli un prototipo" : "1 settimana di lavoro"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {study.options.map((opt) => {
              const costPct = Math.round((opt.estPhaseCost / maxCost) * 100);
              const weekPct = Math.round((opt.estWeeks / maxWeeks) * 100);
              const isEco = opt.choice === "economico";
              return (
                <article
                  key={opt.choice}
                  className={
                    "grid gap-2 rounded-lg border bg-white p-2.5 text-xs " +
                    (isEco ? "border-[#6eb39f]" : "border-[#d8b45c]")
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm">{opt.label}</strong>
                    <span
                      className={
                        "whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold " +
                        (isEco
                          ? "bg-[#e3f2ec] text-[#145946]"
                          : "bg-[#fbf0d7] text-[#7a4d11]")
                      }
                    >
                      {isEco
                        ? `Costi ${change(opt.costMul)}`
                        : `Velocità ${change(opt.speedMul)}`}
                    </span>
                  </div>
                  <div className="grid gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-mist">Costo stimato</span>
                      <strong className="whitespace-nowrap">{euro(opt.estPhaseCost)}</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#e3ece8]">
                      <div
                        className={"h-full rounded-full " + (isEco ? "bg-[#1f7d65]" : "bg-[#cf922e]")}
                        style={{ width: `${Math.max(12, costPct)}%` }}
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-0.5">
                      <span className="text-mist">Durata stimata</span>
                      <strong className="whitespace-nowrap">{opt.estWeeks} sett.</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#e3ece8]">
                      <div
                        className={"h-full rounded-full " + (isEco ? "bg-[#5f96a8]" : "bg-[#1f7d65]")}
                        style={{ width: `${Math.max(12, weekPct)}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-mist">
                    {isEco ? `Avanzi più lentamente (${change(opt.speedMul)}).` : `Ogni passaggio costa di più (${change(opt.costMul)}).`}
                  </p>
                  <button
                    type="button"
                    data-testid={"apply-prototype-" + opt.choice}
                    disabled={!study.done}
                    onClick={() => {
                      const next = applyPrototypeChoice(game, room.id, opt.choice);
                      apply(next);
                      if (typeof next !== "string") soundPrototype();
                    }}
                    className={
                      "min-h-11 rounded-lg px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-[#a9b9b3] " +
                      (isEco ? "bg-[#1d6f5a]" : "bg-[#b0791c]")
                    }
                  >
                    {study.done ? `Applica ${opt.label}` : "In preparazione"}
                  </button>
                </article>
              );
            })}
          </div>

          <p className="text-xs text-mist">Stime per le fasi rimaste all’inizio del confronto. Il personale e le attese cambiano i tempi.</p>
          <button
            type="button"
            data-testid="discard-prototype-study"
            onClick={() => apply(discardPrototypeStudy(game, room.id))}
            className="min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink"
          >
            Scarta confronto (senza rimborso)
          </button>
        </div>
      )}

      {!study && (
        <div className="grid gap-2.5">
          {candidates.length > 0 ? (
            <>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Progetto di ricerca</span>
                <select
                  className="min-h-11 rounded-lg border border-line bg-white px-2.5 text-sm font-normal"
                  data-testid="prototype-program-select"
                  value={selectedId}
                  onChange={(e) => setPicked(e.target.value)}
                >
                  {candidates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.indication} ({STAGE_LABEL[p.stage]})
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-mist">
                In una settimana confronti due prototipi. <strong>Economico</strong> riduce i costi delle fasi
                ({change(mastery ? proto.economicoMasteryCostMul : proto.economicoCostMul)}) ma rallenta il lavoro
                ({change(proto.economicoSpeedMul)}). <strong>Rapido</strong> accelera il lavoro
                ({change(mastery ? proto.rapidoMasterySpeedMul : proto.rapidoSpeedMul)}) ma costa di più
                ({change(proto.rapidoCostMul)}). Puoi anche continuare senza prototipo.
              </p>
              <button
                type="button"
                data-testid="start-prototype-study"
                disabled={!svc.ready || game.cash < BALANCE.prototyping.studyCost}
                onClick={() => apply(startPrototypeStudy(game, room.id, selectedId))}
                className="min-h-11 rounded-lg bg-[#1d6f5a] px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#a9b9b3]"
              >
                {game.cash < proto.studyCost
                  ? `Mancano ${euro(proto.studyCost - game.cash)}`
                  : `Avvia confronto · ${euro(proto.studyCost)}`}
              </button>
            </>
          ) : (
            <p className="text-xs text-mist">
              Serve un progetto nelle prime tre fasi, fino alla preclinica, ancora senza prototipo.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function ProductDevStudioPanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
}) {
  const svc = devStudioService(game, room);
  const candidates = useMemo(() => productDevCandidates(game), [game]);
  const [picked, setPicked] = useState<string>(() => candidates[0]?.id ?? "");

  const selectedId = candidates.some((p) => p.id === picked)
    ? picked
    : candidates[0]?.id ?? "";

  if (room.type !== "devstudio") return null;

  const study = svc.study;
  const mastery = hasMastery(game, "sviluppo-prodotto");
  const broadRevenue = change(mastery ? profile.broadMasteryRevenueMul : profile.broadRevenueMul);
  const nicheRisk = mastery ? profile.nicheMasteryRiskDelta : profile.nicheRiskDelta;
  const program = game.pipeline.find((p) => p.id === (study?.programId ?? selectedId));
  const clinicalAhead = !!program && !["dossier", "review", "approved"].includes(program.stage);
  const beforeApproval = !!program && program.stage !== "approved";

  return (
    <section
      className="grid gap-3 rounded-xl border border-line bg-card/80 p-3 text-sm"
      data-testid="devstudio-panel"
    >
      <StudioMarket game={game} apply={apply} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-base">A chi vendere il farmaco</strong>
        <span
          className={
            "rounded-full px-2.5 py-0.5 text-xs font-bold " +
            (study?.done
              ? "bg-[#d8efe5] text-[#145946]"
              : study
                ? "bg-[#e8f0ec] text-[#284f48]"
                : svc.ready
                  ? "bg-[#e8f0ec] text-[#284f48]"
                  : "bg-[#f8e7d3] text-[#8c4b14]")
          }
        >
          {study?.done
            ? "Profilo pronto"
            : game.marketStudy ? "Studio occupato" : study
              ? "Valutazione (1 sett.)"
              : svc.ready
                ? "Pronto"
                : "In preparazione"}
        </span>
      </div>

      {svc.hasProfileBoard && (
        <p
          className="rounded-lg bg-[#f3efe2] px-2.5 py-1.5 text-xs font-semibold text-[#5a4a2d]"
          data-testid="devstudio-profile-board"
        >
          Pannello profili ·{" "}
          {svc.lastProfile
            ? `Ultimo profilo: ${svc.lastProfile.programCode} → ${PRODUCT_PROFILE_LABEL[svc.lastProfile.profile]}`
            : study
              ? `In valutazione: ${study.programCode}`
              : "Nessun profilo attivo"}
        </p>
      )}

      {!svc.ready && (
        <p className="rounded-lg border border-[#e3c79e] bg-[#fbf4e7] px-3 py-2 text-xs text-[#7a4212]">
          {svc.reason}
        </p>
      )}

      {study && (
        <div className="grid gap-2.5 rounded-xl border border-[#7fa8c4] bg-[#eef5fa] p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong>
              {study.programCode} · {study.indication}
            </strong>
            <span className="text-xs font-bold uppercase tracking-wide text-mist">
              {study.done ? "Scegli il mercato" : "1 settimana di analisi"}
            </span>
          </div>

          <p className="text-xs text-mist">Variazioni rispetto allo stesso farmaco senza profilo. I ricavi indicati presuppongono che tu copra tutta la domanda.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <article className="grid gap-1.5 rounded-lg border border-[#6eb39f] bg-white p-2.5 text-xs">
              <strong className="text-sm">Mercato ampio</strong>
              <ul className="grid gap-0.5 text-mist">
                {clinicalAhead && <li>• Rischio di fallimento negli studi <strong>fino a {Math.abs(Math.round(profile.broadRiskDelta * 100))} punti in meno</strong></li>}
                <li>• Quota di mercato al lancio <strong>fino a {signed(profile.broadShareBonus)} punti</strong></li>
                <li>• Ricavi dalle vendite <strong>{broadRevenue}</strong></li>
                <li>• Il mercato accetta un prezzo <strong>più basso di {Math.abs(profile.broadPriceToleranceDelta)} €</strong></li>
                {beforeApproval && <li>• Se cedi la licenza, incassi <strong>{change(profile.broadLicenseMul)}</strong></li>}
              </ul>
              <button
                type="button"
                data-testid="apply-profile-broad"
                disabled={!study.done}
                onClick={() => {
                  const next = applyProductProfile(game, room.id, "broad");
                  apply(next);
                  if (typeof next !== "string") soundPrototype();
                }}
                className="mt-1 min-h-11 rounded-lg bg-[#1d6f5a] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-[#a9b9b3]"
              >
                {study.done ? "Scegli Mercato ampio" : "In analisi"}
              </button>
            </article>

            <article className="grid gap-1.5 rounded-lg border border-[#d8b45c] bg-white p-2.5 text-xs">
              <strong className="text-sm">Nicchia specialistica</strong>
              <ul className="grid gap-0.5 text-mist">
                {clinicalAhead && <li>• Rischio di fallimento negli studi <strong>fino a {Math.round(nicheRisk * 100)} punti in più</strong></li>}
                <li>• Ricavi dalle vendite <strong>{change(profile.nicheRevenueMul)}</strong></li>
                <li>• Il mercato accetta un prezzo <strong>più alto di {profile.nichePriceToleranceDelta} €</strong></li>
                {beforeApproval && <li>• Se cedi la licenza, incassi <strong>{change(profile.nicheLicenseMul)}</strong></li>}
              </ul>
              <button
                type="button"
                data-testid="apply-profile-niche"
                disabled={!study.done}
                onClick={() => {
                  const next = applyProductProfile(game, room.id, "niche");
                  apply(next);
                  if (typeof next !== "string") soundPrototype();
                }}
                className="mt-1 min-h-11 rounded-lg bg-[#b0791c] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-[#a9b9b3]"
              >
                {study.done ? "Scegli Nicchia" : "In analisi"}
              </button>
            </article>
          </div>

          <button
            type="button"
            data-testid="cancel-product-dev"
            onClick={() => apply(cancelProductDev(game, room.id))}
            className="min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink"
          >
            Annulla analisi (senza rimborso)
          </button>
        </div>
      )}

      {!study && (
        <div className="grid gap-2.5">
          {candidates.length > 0 ? (
            <>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Progetto da valutare</span>
                <select
                  className="min-h-11 rounded-lg border border-line bg-white px-2.5 text-sm font-normal"
                  data-testid="devstudio-program-select"
                  value={selectedId}
                  onChange={(e) => setPicked(e.target.value)}
                >
                  {candidates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.indication} ({STAGE_LABEL[p.stage]})
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-mist">
                In una settimana confronti due mercati. <strong>Mercato ampio</strong> aumenta la domanda e la quota al lancio,
                con ricavi più bassi ({broadRevenue}). <strong>Nicchia specialistica</strong> riduce la domanda,
                con ricavi più alti ({change(profile.nicheRevenueMul)}).
                {clinicalAhead && " La nicchia aumenta anche il rischio di fallimento negli studi."}
              </p>
              <button
                type="button"
                data-testid="start-product-dev"
                disabled={!!game.marketStudy || !svc.ready || game.cash < BALANCE.productDev.studyCost}
                onClick={() => apply(startProductDev(game, room.id, selectedId))}
                className="min-h-11 rounded-lg bg-[#24597c] px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-[#a9b9b3]"
              >
                {game.cash < profile.studyCost
                  ? `Mancano ${euro(profile.studyCost - game.cash)}`
                  : `Avvia analisi · ${euro(profile.studyCost)}`}
              </button>
            </>
          ) : (
            <p className="text-xs text-mist">
              Serve un progetto senza profilo, dalla preclinica fino al lancio. Se è in revisione, aspetta il verdetto.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
