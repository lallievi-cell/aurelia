import { workload, type renewalImpact } from "@/tycoon/engine/clientPortfolio";
import {
  releaseRenewal,
  renewalReleaseCost,
  type Game,
  type Job,
  type Offer,
} from "@/tycoon/model";
import { useCampusConfirm } from "./CampusConfirm";
import { exactPay } from "./StaffDecisions";

function Share({ row }: { row: ReturnType<typeof workload> }) {
  if (!row) return null;
  return (
    <div className="client-share" data-testid="client-share">
      <span>
        <strong>{row.name}</strong> · {row.lots}{" "}
        {row.total === 1 ? "lotto da consegnare" : "su " + row.total + " lotti da consegnare"}
      </span>
      <span aria-hidden="true">
        <i style={{ width: (100 * row.lots) / row.total + "%" }} />
      </span>
    </div>
  );
}
export function ClientLoad({ game, offer }: { game: Game; offer?: Offer }) {
  return <Share row={workload(game, offer)} />;
}
export function Commitment({
  impact,
  agreement,
}: {
  impact: ReturnType<typeof renewalImpact>;
  agreement?: boolean;
}) {
  if (!impact) return null;
  return (
    <div className="client-impact" data-testid={agreement ? "agreement-impact" : "renewal-impact"}>
      <Share row={impact.share} />
      {agreement && (
        <p>
          {impact.line && impact.finish
            ? impact.line +
              " · fine stimata S" +
              impact.finish +
              (impact.finish > impact.due ? " · rischio di ritardo" : "")
            : "Controlla la disponibilità della linea."}{" "}
          La data è vincolante.
        </p>
      )}
      {impact.delays.length > 0 && (
        <p className="client-caution">
          Possibili slittamenti ·{" "}
          {impact.delays
            .map((d) => d.name + " +" + d.weeks + " sett." + (d.late ? " (oltre la data)" : ""))
            .join(", ")}
        </p>
      )}
      {impact.risks.length > 0 && (
        <p className="client-caution">
          Se le metti in fondo alla coda, rischi di consegnare tardi le offerte di{" "}
          {impact.risks.join(", ")}.
        </p>
      )}
    </div>
  );
}
export function ReleaseReservation({
  game,
  job,
  apply,
}: {
  game: Game;
  job: Job;
  apply: (value: Game | string) => void;
}) {
  const request = useCampusConfirm();
  const cost = renewalReleaseCost(job);
  if (!cost) return null;
  return (
    <button
      type="button"
      disabled={game.cash < cost}
      className="journey-action"
      data-testid="release-reservation"
      onClick={() =>
        request({
          title: "Liberare la linea?",
          icon: "finance",
          detail:
            job.client +
            " torna in coda senza precedenza. Devi comunque consegnare entro S" +
            job.due +
            ". Il compenso alla consegna resta invariato.",
          action: "Libera la linea",
          amount: cost,
          purchase: true,
          balance: game.cash - cost,
          commit: () => apply(releaseRenewal(game, job.id)),
        })
      }
    >
      {game.cash < cost ? "Cassa insufficiente" : "Libera la linea"} · {exactPay(cost)}
    </button>
  );
}
