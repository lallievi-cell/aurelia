import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { getCareer, type SaveSlotId } from "@/tycoon/save";
import { mergeCareer, type CampusGame } from "@/tycoon/engine/scenarioProgress";
import type { Career } from "@/tycoon/engine/scenarios";
import "./saveRecovery.css";

type Props = {
  game: CampusGame;
  slot: SaveSlotId;
  career: Career;
  conflict: boolean;
  retry: () => boolean;
};

/** A copy of the pending turn, never the older turn currently on disk. */
export function SaveRecovery({ game, slot, career, conflict, retry }: Props) {
  const [feedback, setFeedback] = useState("");
  function download() {
    try {
      const run = game.scenario;
      const snapshot =
        run && run.id !== "sandbox"
          ? {
              ...game,
              scenarioCareer: mergeCareer(mergeCareer(career, getCareer()), {
                [run.id]: run.stars,
              }),
            }
          : game;
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot)], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "pharma-campus-" + slot + "-S" + game.week + ".json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setFeedback("Controlla i download prima di uscire.");
    } catch {
      setFeedback("Copia non riuscita. Riprova.");
    }
  }
  return (
    <div className="campus-save-recovery" data-testid="save-recovery">
      <div role="alert">
        <strong>Partita non salvata · S{game.week}</strong>
        <span>
          {feedback ||
            (conflict
              ? "Partita cambiata. Scarica una copia."
              : "Slot " + slot.slice(-1) + " · Verifica lo spazio.")}
        </span>
      </div>
      <button
        type="button"
        className="save-copy"
        onClick={download}
        data-testid="save-copy"
        aria-label="Scarica una copia dei progressi"
        title="Scarica una copia dei progressi"
      >
        <Download size={19} aria-hidden="true" />
        <span>Copia</span>
      </button>
      <button
        type="button"
        className="save-retry"
        data-testid="retry-pending"
        aria-label="Riprova a salvare"
        onClick={() => {
          if (!retry())
            setFeedback(
              conflict ? "Il salvataggio è cambiato. Conserva una copia." : "Verifica spazio e permessi.",
            );
        }}
      >
        <RefreshCw size={17} aria-hidden="true" />
        Riprova
      </button>
    </div>
  );
}
