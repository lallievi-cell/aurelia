import { hireCost, seatsFor, type Game, type Room } from "@/tycoon/model";
import { starterStaff } from "@/tycoon/engine/roomHire";
import { PersonnelPortrait } from "./PersonnelPortrait";
import { exactPay, useHireOffer } from "./StaffDecisions";
import "./roomStarterHire.css";

export function RoomStarterHire({
  game,
  room,
  apply,
  onCompare,
  onPlaced,
}: {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
  onCompare: () => void;
  onPlaced?: () => void;
}) {
  const offer = useHireOffer(game, apply);
  if (room.type !== "pilot" && room.type !== "qc") return null;
  const role = room.type === "pilot" ? "operator" : "qa";
  const { free, candidate, reason } = starterStaff(game, role);
  const blocked =
    reason ??
    (candidate && !seatsFor(game, candidate).some((s) => s.id === room.id && s.open)
      ? "Posto già occupato o prenotato."
      : null);
  const others = game.candidates.some(
    (s) => s.role === role && s.id !== candidate?.id && !(s.leave > 0 && s.leave < game.week),
  );
  return (
    <div className="room-starter-hire">
      {candidate && !blocked ? (
        <button
          type="button"
          className="aurelia-room-primary"
          data-testid="room-hire-offer"
          onClick={() => offer(candidate, onPlaced, room)}
        >
          <PersonnelPortrait game={game} member={candidate} />
          <span className="room-hire-terms">
            <strong>Assumi {candidate.name}</strong>
            <small>
              <span>{exactPay(hireCost(candidate.skill))}</span>{" "}
              <span>{exactPay(candidate.salary)}/sett.</span>
            </small>
          </span>
        </button>
      ) : (
        <span role="status">{free ? free.name + " è disponibile." : blocked}</span>
      )}
      <button type="button" data-testid="room-hire-compare" onClick={onCompare}>
        {others && !blocked ? "Confronta" : "Apri Staff"}
      </button>
    </div>
  );
}
