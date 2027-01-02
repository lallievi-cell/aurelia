import { useLayoutEffect, useRef } from "react";
import { ArrowUp, CalendarDays, ChevronRight, Clock3, Users, X } from "lucide-react";
import {
  adoptionPlan,
  prioritizeTech,
  researchPlan,
  techDef,
  type Game,
  type TechId,
} from "@/tycoon/model";
import { projectWork, quickSlots } from "@/tycoon/engine/adoption";
import { technologyThumbnail } from "./technologyThumbs";
import "./technologyProjects.css";

type PlanProps = {
  game: Game;
  open: () => void;
};

export function ProjectLink({ game, open }: PlanProps) {
  const plan = adoptionPlan(game);
  if (!plan.length) return null;
  return (
    <button
      data-testid="projects-open"
      type="button"
      className="project-link"
      aria-haspopup="dialog"
      onClick={open}
    >
      <span>
        <small>Progetti · {plan.length}</small>
        <strong>Fine S{plan[0].due}</strong>
      </span>
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  );
}

export function ProjectQuote({ game, id, open }: PlanProps & { id: TechId }) {
  const free = quickSlots(game, id);
  const row = adoptionPlan(game, undefined, id).find((p) => p.id === id);
  if (!row)
    return free ? (
      <p className="quick-install" data-testid={"quick-install-" + id}>
        <Clock3 size={18} aria-hidden="true" />
        {free === 1
          ? "Ultima miglioria immediata della settimana"
          : free + " migliorie immediate questa settimana"}
      </p>
    ) : null;
  const index = game.adoption?.queue.findIndex((p) => p.id === id) ?? -1;
  const scheduled = index >= 0;
  const waiting = scheduled ? index > 0 : !!game.adoption?.queue.length;
  const active = researchPlan(game).labs.length > 0;
  return (
    <div className="project-quote" data-testid={"project-quote-" + id}>
      <CalendarDays size={22} aria-hidden="true" />
      <div>
        <strong>
          {scheduled
            ? waiting
              ? "In coda"
              : "In corso"
            : waiting
              ? "Se lo aggiungi"
              : "Se inizi ora"}{" "}
          · fine prevista a S{row.due}
        </strong>
        <p>
          {scheduled
            ? "Hai già pagato."
            : free === 0
              ? "Puoi anche aspettare la prossima settimana e sbloccarla subito."
              : active
                ? "Il laboratorio dimezza i tempi."
                : "Un laboratorio attivo dimezza i tempi."}{" "}
          {waiting ? "La squadra parte appena libera." : ""}
        </p>
      </div>
      {scheduled && (
        <button type="button" onClick={open}>
          Gestisci priorità <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ProjectAgenda({
  game,
  apply,
  close,
}: {
  game: Game;
  apply: (next: Game | string) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    title.current?.focus({ preventScroll: true });
    return () => d.close();
  }, []);
  const plan = adoptionPlan(game);
  const active = researchPlan(game).labs.length > 0;
  function promote(id: TechId) {
    apply(prioritizeTech(game, id));
    title.current?.focus({ preventScroll: true });
  }
  return (
    <dialog
      ref={ref}
      data-testid="projects-agenda"
      className="project-agenda"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-labelledby="project-title"
    >
      <header>
        <span>
          <small>TECNOLOGIE · SETTIMANA {game.week}</small>
          <h2 tabIndex={-1} id="project-title" ref={title}>
            Priorità della squadra
          </h2>
        </span>
        <button type="button" onClick={close} aria-label="Chiudi progetti">
          <X size={23} />
        </button>
      </header>
      <p className="project-lab">
        <Users size={20} aria-hidden="true" />
        {active
          ? "Laboratorio attivo · tempi dimezzati"
          : "Attiva il laboratorio per dimezzare i tempi."}
      </p>
      <ol aria-live="polite">
        {plan.map(({ id, remaining, due }, index) => {
          const tech = techDef(id);
          const total = projectWork(game, id);
          const alternative = index ? adoptionPlan(game, id) : null;
          const progress = Math.round((1 - remaining / total) * 100);
          return (
            <li key={id} data-testid={"project-row-" + id} data-active={!index}>
              <div className="project-intro">
                <span
                  className="project-thumb"
                  style={technologyThumbnail(id)}
                  aria-hidden="true"
                />
                <span>
                  <small>{index ? "IN CODA · " + (index + 1) : "IN CORSO"}</small>
                  <strong>{tech.name}</strong>
                </span>
                <b>
                  <Clock3 size={15} aria-hidden="true" />S{due}
                </b>
              </div>
              {(!index || progress > 0) && (
                <div className="project-progress">
                  <progress value={progress} max="100" aria-label={"Avanzamento " + tech.name} />
                  <span>{progress}%</span>
                </div>
              )}
              {alternative && (
                <div className="project-swap">
                  <p>
                    {techDef(plan[0].id).name} slitta a <strong>S{alternative[1].due}</strong>.
                  </p>
                  <button
                    data-testid={"prioritize-" + id}
                    type="button"
                    aria-label={"Anticipa " + tech.name + " a S" + alternative[0].due}
                    onClick={() => promote(id)}
                  >
                    <ArrowUp size={17} aria-hidden="true" />
                    Prima · S{alternative[0].due}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <footer>
        I progetti partono in ordine. Puoi cambiare priorità senza perdere il lavoro fatto.
      </footer>
    </dialog>
  );
}
