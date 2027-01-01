import { useMemo, type ReactNode } from "react";
import { firstRoomQuote } from "@/tycoon/engine/firstRoomQuote";
import type { Game, RoomBuildQuote } from "@/tycoon/model";
import "./firstRoomQuote.css";

const euros = (value: number) => value.toLocaleString("it-IT") + " €";

type Props = {
  game: Game;
  quote: RoomBuildQuote;
  furnished: boolean;
  onBuild?: (equipped: boolean) => void;
  children: ReactNode;
};

export function FirstRoomQuote({
  game,
  quote,
  furnished,
  onBuild,
  children,
}: Props) {
  const { type, c, r, w, h, block } = quote;
  const offerEquipment = !!onBuild;
  const plan = useMemo(
    () => firstRoomQuote(game, { type, c, r, w, h, block }, offerEquipment),
    [game, type, c, r, w, h, block, offerEquipment],
  );
  if (!plan || (type !== "pilot" && type !== "qc")) return children;
  const { balance, reward, gear, free, hire, officeFull, remaining } = plan;
  const role = type === "pilot" ? "Operatore" : "Analista";
  if (onBuild && plan.kit) {
    const kit = plan.kit;
    const readyName = type === "pilot" ? "Con reattore" : "Con bilancia";
    const staff = free
      ? role + " già in squadra"
      : officeFull
        ? "Direzione piena · Assunzioni bloccate"
        : hire
          ? role +
            " a parte · " +
            euros(hire.cost) +
            " + " +
            euros(hire.salary) +
            "/sett."
          : role + " da cercare · Costo da definire";
    return (
      <div
        className="first-kit"
        data-testid="first-room-quote"
        data-balance={balance}
        data-reward={reward}
        data-remaining={remaining}
      >
        <div className="first-kit-info">
          <span>
            {gear.name} · {euros(gear.cost)}
          </span>
          <span>
            Posto {kit.index + 1}
            {gear.kw ? " · " + gear.kw + " kW" : ""}
          </span>
        </div>
        <div className="first-kit-options">
          {[false, true].map((withGear) => {
            const price = quote.cost + (withGear ? gear.cost : 0);
            const bonus = reward + (withGear ? kit.reward : 0);
            const left = withGear ? kit.balance : balance;
            const upkeep = quote.upkeep + (withGear ? gear.upkeep : 0);
            return (
              <div key={String(withGear)}>
                <button
                  type="button"
                  onClick={() => onBuild(withGear)}
                  data-testid={
                    withGear ? "confirm-equipped-room" : "confirm-room-build"
                  }
                  data-balance={left}
                  data-reward={bonus}
                  data-price={price}
                  aria-describedby={"first-terms-" + Number(withGear)}
                >
                  {withGear ? readyName : "Stanza vuota"}
                  <b>{euros(price)}</b>
                </button>
                <div id={"first-terms-" + Number(withGear)}>
                  <span>{euros(upkeep)}/sett.</span>
                  <span>
                    {bonus ? "Premio +" + euros(bonus) : "Nessun premio"}
                  </span>
                  <strong>Restano {euros(left)}</strong>
                </div>
              </div>
            );
          })}
        </div>
        <p>{staff}</p>
      </div>
    );
  }
  return (
    <>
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
      {children}
    </>
  );
}
