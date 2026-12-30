import { useRef } from "react";
import { Check, ChevronRight, Flag, Infinity as Sandbox, LockKeyhole, Map, Star, X } from "lucide-react";
import { CAMPUSES, SCENARIOS, canStartScenario, type CampusId, type Career, type ScenarioId } from "@/tycoon/engine/scenarios";
import "./scenarioPicker.css";

const firstStar: Record<CampusId, string> = {
  officina: "Fai 3 consegne e installa il filtro pilota o calibra la bilancia.",
  crescita: "Fai 3 consegne e concedi una pausa in uno spazio di ristoro.",
  fabbrica: "Fai 4 consegne totali. Usa 2 linee nelle ultime 4 settimane.",
};

type Props = {
  career: Career;
  selected?: ScenarioId;
  onChoose: (id?: ScenarioId) => void;
};

function RecordStars({ count }: { count: number }) {
  return (
    <span className="scenario-stars" role="img" aria-label={"Record di carriera, " + count + " su 3 stelle"}>
      {[1, 2, 3].map(n => <Star key={n} aria-hidden="true" data-earned={n <= count} />)}
    </span>
  );
}

export function ScenarioPicker({ career, selected, onChoose }: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const campus = selected === "sandbox" ? undefined : selected;
  const total = CAMPUSES.reduce((sum, id) => sum + (career[id] ?? 0), 0);

  function choose(id?: ScenarioId) {
    onChoose(id);
    panel.current?.close();
  }

  return (
    <>
      <button type="button" className="scenario-chooser" aria-haspopup="dialog"
        data-testid="foundation-scenario-picker" onClick={() => panel.current?.showModal()}>
        <Map aria-hidden="true" />
        <span>
          <small>{campus ? "Campagna" : "Modalità"}</small>
          <strong>{selected ? SCENARIOS[selected].name : "Partita classica"}</strong>
        </span>
        {campus ? <RecordStars count={career[campus] ?? 0} /> : <b><Star aria-hidden="true" /> Campagna</b>}
        <ChevronRight aria-hidden="true" />
      </button>

      <dialog ref={panel} className="scenario-picker" aria-labelledby="scenario-heading"
        data-testid="foundation-scenario-dialog">
        <header>
          <h2 id="scenario-heading">Campagna</h2>
          <span aria-label={total + " stelle su 9"}><Star aria-hidden="true" />{total} / 9</span>
          <button type="button" aria-label="Chiudi campagna" onClick={() => panel.current?.close()}><X /></button>
        </header>
        <p>La prima stella apre il campus successivo.</p>
        <div className="scenario-path">
          {CAMPUSES.map((id, i) => {
            const available = canStartScenario(id, career);
            const current = selected === id;
            return (
              <button key={id} type="button" className="scenario-card" data-campus={id}
                data-testid={"foundation-scenario-" + id} disabled={!available}
                aria-pressed={current} onClick={() => choose(id)}>
                <span className="scenario-scene" aria-hidden="true">
                  <span className="scenario-room" />
                  <b>{current ? <Check /> : i + 1}</b>
                </span>
                <span className="scenario-copy">
                  <strong>{SCENARIOS[id].name}</strong>
                  {available
                    ? <RecordStars count={career[id] ?? 0} />
                    : <span className="scenario-lock"><LockKeyhole aria-hidden="true" />{SCENARIOS[CAMPUSES[i - 1]].name} · 1 stella</span>}
                  <span>{firstStar[id]}</span>
                </span>
                {available && <ChevronRight className="scenario-next" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div className="scenario-extras" role="group" aria-label="Altre modalità senza stelle">
          <button type="button" aria-pressed={!selected} data-testid="foundation-scenario-free" onClick={() => choose()}>
            <Flag aria-hidden="true" /><span>Partita classica<small>Senza stelle</small></span>
          </button>
          <button type="button" aria-pressed={selected === "sandbox"} data-testid="foundation-scenario-sandbox" onClick={() => choose("sandbox")}>
            <Sandbox aria-hidden="true" /><span>Sandbox<small>Senza insolvenza</small></span>
          </button>
        </div>
      </dialog>
    </>
  );
}
