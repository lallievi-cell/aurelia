import { ArrowRight, ArrowRightLeft, Check, Clock3, TriangleAlert, Undo2 } from "lucide-react";
import { BALANCE } from "@/tycoon/balance";
import { clientIdentity } from "@/tycoon/engine/clientDirectory";
import {
  lineSwitchSource,
  planLineSwitch,
  productionQueuePlan,
  switchReadiness,
  switchShare,
  setLinePolicy,
  selectorStatus,
  type Game,
  type Job,
} from "@/tycoon/model";
import "./lineChanges.css";

type Line = { id: string; name: string; running?: Job; tiers: string[] };
type Props = {
  game: Game;
  chosen: Job | null;
  lines: Line[];
  apply: (next: Game | string) => void;
};
const cost = Math.round(100 * BALANCE.production.manualSwitchShare);

function Estimate({ job, from, to }: { job: Job; from?: number; to?: number }) {
  const client = clientIdentity(job.clientId);
  const risk = to !== undefined && to > job.due;
  return (
    <div className="change-estimate" data-risk={risk}>
      <i style={{ backgroundColor: client.color }} aria-hidden>
        {client.initials}
      </i>
      <span>
        <strong>{job.client}</strong>
        <small>Entro S{job.due}</small>
      </span>
      {from !== undefined && to !== undefined ? (
        <b>
          <s>{"S" + from}</s>
          <ArrowRight aria-label="diventa" size={17} />
          {risk ? (
            <TriangleAlert size={15} aria-label="In ritardo" />
          ) : (
            <Check size={16} aria-label="In tempo" />
          )}
          S{to}
        </b>
      ) : (
        <b>Da stimare</b>
      )}
    </div>
  );
}

/** Keep the choice beside its consequences. A booking stays cancellable even
 * when a line loses power or a different ticket is selected in the desk. */
export function LineChanges({ game, chosen, lines, apply }: Props) {
  if (game.layoutVersion !== 2) return null;
  const locked = chosen && lineSwitchSource(game, chosen.id);
  return (
    <>
      {lines.map((line) => {
        const current = line.running;
        if (!current || current.intro || current.ownProductId) return null;
        const scheduled = !!current.handoff;
        const target = scheduled ? game.jobs.find((j) => j.id === current.handoff!.jobId) : chosen;
        if (
          !target ||
          target.intro ||
          target.ownProductId ||
          current.batches - current.done < 2 ||
          (!scheduled &&
            (locked ||
              !line.tiers.includes(target.tier) ||
              (target.prefer && target.prefer !== line.id)))
        ) {
          if (!current.switchSetup) return null;
          return (
            <div className="change-started" data-testid="change-started" key={line.id}>
              <Clock3 size={20} aria-hidden />
              <span>
                <strong>
                  {line.name} · Ora tocca a {current.client}
                </strong>
                Il cambio userà il {(switchShare(game, current) * 100).toLocaleString("it-IT")}% del
                primo turno di lavoro.
              </span>
            </div>
          );
        }
        const action = planLineSwitch(game, current.id, scheduled ? null : target.id);
        if (typeof action === "string")
          return (
            <p key={line.id} className="dispatch-preview">
              {line.name} · {action}
            </p>
          );
        const issue = scheduled && switchReadiness(game, current, target);
        const withoutBooking = scheduled ? action : game;
        const rule = game.rooms.find((r) => r.id === line.id)?.linePolicy;
        const delegated = rule && selectorStatus(game, line.id)?.choice?.target.id === target.id;
        const off = rule ? setLinePolicy(withoutBooking, line.id, null) : withoutBooking;
        const normal = productionQueuePlan(typeof off === "string" ? withoutBooking : off);
        const changed = productionQueuePlan(scheduled ? game : action);
        const date = (weeks?: number) =>
          weeks !== undefined && Number.isFinite(weeks) ? game.week + weeks : undefined;
        return (
          <section
            className="line-change"
            key={line.id}
            data-testid="line-change"
            data-planned={scheduled}
            data-room-id={line.id}
          >
            <div className="change-heading">
              <ArrowRightLeft size={24} aria-hidden />
              <span>
                <small>
                  {line.name} · {current.client} · Lotto {current.done + 1} di {current.batches}
                </small>
                <strong>
                  {scheduled
                    ? "Poi tocca a " + target.client
                    : delegated
                      ? "Il Selettore anticipa " + target.client
                      : "Chi passa dopo questo lotto?"}
                </strong>
              </span>
            </div>
            {issue ? (
              <div className="change-projection" role="status">
                <strong>Cambio a rischio</strong>
                <small>{issue} Se il problema resta alla consegna, il cambio salta.</small>
              </div>
            ) : (
              <div className="change-projection" aria-live="polite">
                <small>
                  {scheduled
                    ? "Consegne stimate con il cambio"
                    : "Se anticipi " + target.client + " · Consegne stimate"}
                </small>
                <Estimate
                  job={target}
                  from={date(normal.finish[target.id])}
                  to={date(changed.finish[target.id])}
                />
                <Estimate
                  job={current}
                  from={date(normal.activeFinish[current.id])}
                  to={date(changed.activeFinish[current.id])}
                />
              </div>
            )}
            <p>
              <Clock3 size={17} aria-hidden />
              {delegated
                ? "Puoi confermare la precedenza anche se le stime cambiano. Il cambio manuale usa il " +
                  cost +
                  "% del turno."
                : "Il cambio usa il " + cost + "% del primo turno di " + target.client + "."}
            </p>
            <button
              type="button"
              data-testid={scheduled ? "undo-line-change" : "plan-line-change"}
              onClick={() => apply(action)}
            >
              {scheduled ? (
                <Undo2 size={19} aria-hidden />
              ) : (
                <ArrowRightLeft size={19} aria-hidden />
              )}
              {scheduled ? "Annulla il cambio" : "Fai passare " + target.client}
            </button>
          </section>
        );
      })}
    </>
  );
}
