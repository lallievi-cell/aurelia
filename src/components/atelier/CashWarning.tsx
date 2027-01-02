import { weeklyFixedCost, type Game } from "@/tycoon/model";

const euros = (n: number) => n.toLocaleString("it-IT", { useGrouping: true }) + " €";
export function CashWarning({ game, cost }: { game: Game; cost: number }) {
  const left = game.cash - cost;
  const fixed = weeklyFixedCost(game).total;
  if (cost <= 0 || left < 0 || left >= 2 * fixed) return null;
  return (
    <p className="cash-warning" data-testid="cash-cover">
      Dopo l’acquisto ti restano <b>{euros(left)}</b>. Stipendi e spese fisse costano {euros(fixed)}{" "}
      a settimana.
    </p>
  );
}
