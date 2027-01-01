import { headroom, type Game } from "@/tycoon/model";

export function OfficeLimit({ game, open }: { game: Game; open: (id: string) => void }) {
  const office = game.rooms.find((r) => r.type === "hq");
  if (!office || game.staff.length < headroom(game)) return null;
  return (
    <button
      type="button"
      className="office-limit is-gold"
      data-testid="staff-open-office"
      onClick={() => open(office.id)}
    >
      <span>
        Direzione piena · {game.staff.length}/{headroom(game)}
      </span>
      <b>{office.level < 3 ? "Amplia" : "Livello massimo"} →</b>
    </button>
  );
}
