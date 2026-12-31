import { useState } from "react";
import { ChevronRight, Check, LockKeyhole } from "lucide-react";
import { advanceProgram, STAGE_LABEL, type Game, type Program } from "@/tycoon/model";
import { researchDossier } from "@/tycoon/engine/researchDossier";
import type { WorkReadiness } from "@/tycoon/engine/researchPath";
import { PIPELINE_GROUPS, type researchOverview } from "@/tycoon/engine/researchOverview";
import { ResearchArtwork } from "./ResearchLabs";
import { soundSuccess } from "@/tycoon/audio";

type Report = ReturnType<typeof researchDossier>;
type Input = { game: Game; program: Program; dossier: Report };
const exact = (n: number) => n.toLocaleString("it-IT") + " €";

export function DecisionQueue({
  rows,
  open,
}: {
  rows: ReturnType<typeof researchOverview>["rows"];
  open: (id: string) => void;
}) {
  if (!rows.length) return null;
  return (
    <section className="rd-orders" aria-label="Vai al programma">
      {rows.map(({ program: p, reason, status }) => {
        const next = p.deferred ? "Rinviato · Riapri la decisione" :
          p.stage === "approved"
            ? "Lancia sul mercato"
            : p.waiting && status !== "blocked"
              ? "Scegli il prossimo passo"
              : reason;
        return (
          <button
            key={p.id}
            data-testid={"rd-jump-" + p.id}
            data-action={status === "decision" || status === "approved"}
            type="button"
            onClick={() => open(p.id)}
          >
            <ResearchArtwork glyph="research" code={p.code} modality={p.modality} />
            <span>
              <strong>
                {p.code} · {STAGE_LABEL[p.stage]}
              </strong>
              <small>{next}</small>
            </span>
            <ChevronRight size={20} />
          </button>
        );
      })}
    </section>
  );
}

export function StudyRoute({ program: p, dossier: d }: Omit<Input, "game">) {
  const at = PIPELINE_GROUPS.findIndex((g) => g.stages.some((s) => s === p.stage));
  const percent = p.waiting ? 100 : Math.min(99, Math.floor((100 * p.progress) / Math.max(1, d.pace.need)));
  return (
    <section className="rd-route" aria-label="Avanzamento del programma">
      <ol aria-label="Fasi di sviluppo">
        {PIPELINE_GROUPS.map((g, i) => (
          <li key={g.id} aria-current={i === at ? "step" : undefined} data-done={i < at}>
            {i < at ? <Check size={14} aria-hidden="true" /> : null}
            {["Ricerca", "Verifica", "Trial", "Esame", "Lancio"][i]}
          </li>
        ))}
      </ol>
      {p.stage === "review" ? (
        <strong>
          {p.authority} · ancora {p.reviewLeft} sett.
        </strong>
      ) : p.stage === "approved" ? (
        <strong>Via libera al lancio{p.authority ? " · " + p.authority : ""}</strong>
      ) : (
        <>
          <div className="rd-bar">
            <strong>{p.deferred ? "Decisione rinviata" : p.waiting ? "Decisione richiesta" : STAGE_LABEL[p.stage]}</strong>
            <progress value={percent} max={100} aria-label="Avanzamento fase" />
            <b>{percent}%</b>
          </div>
          {!p.waiting && <p>{d.pace.text}</p>}
        </>
      )}
    </section>
  );
}

export function StudyDecision({
  game,
  program: p,
  dossier: d,
  apply,
  prepare,
  workReady,
}: { prepare?: string; workReady?: WorkReadiness | null; apply: (g: Game | string) => void } & Input) {
  const [chosen, setChosen] = useState<string>();
  if (!p.waiting || !d.step) return null;
  const authority = d.authorities.find((a) => a.id === chosen && !a.block);
  const submission = p.stage === "dossier";
  const blocked = !!d.gate || (submission && !authority);
  const readinessReasons = workReady && !workReady.ready
    ? [
        workReady.missingRoom ? "stanza da costruire" : workReady.offline ? "stanza scollegata o ferma" : "",
        workReady.missingItems.length ? `attrezzature mancanti: ${workReady.missingItems.join(", ")}` : "",
        workReady.unpoweredItems.length ? `attrezzature spente: ${workReady.unpoweredItems.join(", ")}` : "",
        workReady.missingStaffRole ? `manca personale: ${workReady.missingStaffRole}` : "",
      ].filter(Boolean)
    : [];
  function proceed() {
    if (blocked) return;
    const next = advanceProgram(game, p.id, authority?.id);
    if (typeof next !== "string" && next.pipeline.find((row) => row.id === p.id)?.stage !== "failed") soundSuccess();
    apply(next);
  }
  return (
    <div className="rd-decision" data-testid="rd-decision">
      <div className="rd-next">
        <ResearchArtwork stage={d.step.stage} glyph="research" />
        <div>
          <small>{submission ? "Invio del dossier" : "Prossima fase"}</small>
          <strong>{STAGE_LABEL[d.step.stage]}</strong>
          <b>{d.total ? exact(d.total) : "Nessun costo"}</b>
        </div>
        {d.risk > 0 && (
          <div className="rd-risk">
            <small>Rischio</small>
            <strong>{(100 * d.risk).toLocaleString("it-IT", { maximumFractionDigits: 1 })}%</strong>
          </div>
        )}
      </div>
      {d.requiresVials && (
        <p>
          Flaconi · {game.vials} su 4 richiesti
          {d.vialCost > 0 && " · inclusi " + exact(d.vialCost) + " per " + d.missing + " mancanti"}
        </p>
      )}
      {!d.gate && d.total > 0 && (
        <div className="rd-outlay">
          <span>
            {d.risk ? "Cassa se riesce" : "Cassa residua"}
            <b>{exact(d.cashAfterSuccess)}</b>
          </span>
          {d.cashAfterFailure !== null && (
            <span>
              Cassa se fallisce<b>{exact(d.cashAfterFailure)}</b>
            </span>
          )}
        </div>
      )}
      {!d.gate && d.total > 0 && <small>Saldi prima di eventuali premi.</small>}
      {d.risk > 0 && (
        <p>Se il trial fallisce perdi il programma e paghi il 35% del passaggio{d.vialCost ? " oltre al riordino" : ""}.</p>
      )}
      {submission && (
        <div className="rd-authorities" role="group" aria-label="Scegli l’autorità">
          {d.authorities.map((a) => (
            <button
              type="button"
              key={a.id}
              aria-pressed={authority?.id === a.id}
              data-testid={"rd-agency-" + a.id}
              disabled={!!a.block}
              onClick={() => setChosen(a.id)}
            >
              <span>
                <b>{a.name}</b>
                <small>{a.block && !d.gate ? a.block : a.blurb}</small>
              </span>
              <span>
                {a.block ? <LockKeyhole size={15} /> : authority?.id === a.id ? <Check size={15} /> : null}
                {a.duration} sett.{a.duration < a.weeks && <small>−{a.weeks - a.duration} sett.</small>}
              </span>
            </button>
          ))}
        </div>
      )}
      {!d.gate && workReady ? (
        <p className="rd-prepare" data-testid="rd-readiness" data-work-ready={workReady.ready}>
          {workReady.ready
            ? `Puoi entrare · Puoi lavorare subito (${workReady.roomName} operativo).`
            : `Puoi entrare ora, ma ${workReady.roomName} non potrà ancora lavorare (${readinessReasons.join(" · ")}). Puoi comunque pagare in anticipo.`}
        </p>
      ) : prepare && !d.gate ? (
        <p className="rd-prepare">Per lavorare nella prossima fase servirà il reparto {prepare} attrezzato.</p>
      ) : null}
      {!d.gate && (
        <button type="button" data-testid="rd-advance" className="rd-go" disabled={blocked} onClick={proceed}>
          {submission ? (authority ? "Invia a " + authority.name : "Scegli l’autorità") : d.step.label}
          {!blocked && d.total > 0 ? " · " + exact(d.total) : ""}
        </button>
      )}
    </div>
  );
}
