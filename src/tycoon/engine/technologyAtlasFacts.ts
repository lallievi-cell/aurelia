import { euro, hasMastery, hasTech, techGate, type Game, type TechId } from "@/tycoon/model";
import { technologyDossier } from "@/tycoon/engine/technologyDossier";

// These benefits change how the campus works without adding a shop item.
// Keep quantities and changing mastery bonuses in the full dossier.
const benefits: Partial<Record<TechId, string>> = {
  licenze: "Cessione in licenza",
  continuo: "Impianto GMP più veloce",
  piattaforma: "Progetti in parallelo",
};

/** Facts for the selected node only. The full route has a separate budget. */
export function technologyAtlasFacts(game: Game, id: TechId) {
  const { tech, unlocks, cash, science } = technologyDossier(game, id);
  const owned = hasTech(game, id);
  const price = owned || game.adoption?.queue.some(p=>p.id===id) ? "" : euro(cash) + (science ? " · " + science + " conoscenza" : "");
  const requirement = owned
    ? hasMastery(game, id) ? "Approfondita" : "Sbloccata"
    : techGate(game, id) ?? "Disponibile";

  // Lead with the room instead of the parcel it stands on. Count every
  // additional unlock from this save's actual map, including decorations.
  const first = unlocks.find(item => item.kind === "room") ?? unlocks[0];
  const reward = first
    ? first.name + (unlocks.length > 1 ? " +" + (unlocks.length - 1) : "")
    : benefits[id] ?? tech.blurb;

  return { price, requirement, reward };
}
