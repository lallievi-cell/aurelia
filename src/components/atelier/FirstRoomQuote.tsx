import { useMemo } from "react";
import { firstRoomQuote } from "@/tycoon/engine/firstRoomQuote";
import type { Game, RoomBuildQuote } from "@/tycoon/model";
import "./firstRoomQuote.css";

const euros = (value: number) => value.toLocaleString("it-IT") + " €";

type Props = { game: Game; quote: RoomBuildQuote; furnished: boolean };

export function FirstRoomQuote({ game, quote, furnished }: Props) {
  const { type, c, r, w, h, block } = quote;
  const plan = useMemo(
    () => firstRoomQuote(game, { type, c, r, w, h, block }),
    [game, type, c, r, w, h, block],
  );
  if (!plan || (type !== "pilot" && type !== "qc")) return null;
  const { balance, reward, gear, free, hire, officeFull, remaining } = plan;
  const role = type === "pilot" ? "Operatore" : "Analista";
  return (
    <div
      className="first-room-quote"
      data-testid="first-room-quote"
      data-balance={balance}
      data-reward={reward}
      data-remaining={remaining}
    >
      <div>
        <strong>Restano {euros(balance)}</strong>
        {reward > 0 && <span>Con premio di {euros(reward)}</span>}
      </div>
      <div>
        <span>
          {!hire && !furnished && "Poi · "}
          {gear.name} {euros(gear.cost)}
        </span>
        {hire ? (
          <span>Assunzione {euros(hire.cost)}</span>
        ) : (
          gear.upkeep > 0 && <span>{euros(gear.upkeep)}/sett.</span>
        )}
      </div>
      <div>
        {hire && remaining !== null ? (
          <>
            <strong>Totale a parte {euros(remaining)}</strong>
            <span>Paga {euros(hire.salary)}/sett.</span>
          </>
        ) : (
          <span>
            {free
              ? role + " già in squadra"
              : officeFull
                ? "Direzione piena · Assunzioni bloccate"
                : role + " da cercare · Costo da definire"}
          </span>
        )}
      </div>
    </div>
  );
}
