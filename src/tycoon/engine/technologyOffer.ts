import {
  automationStatus, campusParcels, campusRoomName, decorDef, flexibleRoomShell, gearDef, gearList, gearNote,
  gearUpgradeNote, hasMastery, hasTech, parcelPurchaseQuote, roomDef, techDef, upgradeGearCost, type Game,
} from "@/tycoon/model";
import { BALANCE } from "@/tycoon/balance";
import type { TechnologyUnlock } from "@/tycoon/engine/technologyDossier";

export type TechnologyOffer = {
  cost: number | null;
  priceLabel: string;
  benefit: string;
  location: string;
  note?: string;
};

/** One catalogue purchase after research. This is not a quote for a fully
 * fitted room or a claim that the player can already place the item. */
export function technologyOffer(game: Game, item: TechnologyUnlock): TechnologyOffer {
  const { kind, cost, detail: location, roomType, assetId, level } = item;
  if (kind === "room" && roomType) {
    return {
      cost, location, priceLabel: "Stanza vuota", benefit: roomDef(roomType).blurb,
      note: flexibleRoomShell(game, roomType)
        ? "Il prezzo varia con la superficie. Arredi esclusi."
        : "Arredi e attrezzature si acquistano a parte.",
    };
  }
  if (kind === "equipment" && assetId) {
    return {
      cost, location, priceLabel: "Acquisto", benefit: gearNote(assetId),
      note: assetId === "banco-supervisione"
        ? "Il ritmo passa da +" + Math.round(BALANCE.automation.base * 100) + "% a +" +
          Math.round(BALANCE.automation.withBench * 100) + "% sulla linea scelta."
        : assetId === "proiettore-comparativo"
        ? "La ricerca aggiunge una quarta postazione. Servono anche Banco prove, Simulatore di mercato e Armadio campioni."
        : gearDef(assetId).needExpand ? "Richiede la stanza ampliata." : undefined,
    };
  }
  if (kind === "upgrade" && assetId && level && level > 1) {
    // Quote exactly the step this technology opens. An installed machine
    // may still be two levels away, already upgraded, or absent altogether.
    const previous = { defId: assetId, level: level - 1 };
    const installed = gearList(game, assetId);
    const ready = installed.some(slot => slot.item.level === previous.level);
    const upgraded = installed.some(slot => slot.item.level >= level);
    const def = gearDef(assetId);
    return {
      cost: upgradeGearCost(previous),
      priceLabel: "Potenziamento L" + previous.level + " → L" + level,
      location: roomDef(def.room).name,
      benefit: gearUpgradeNote(previous) ?? item.detail,
      note: ready ? undefined : upgraded
        ? "Hai già raggiunto questo livello."
        : "Richiede un reattore di livello " + previous.level + ".",
    };
  }
  if (kind === "decor") {
    const decor = decorDef(item.id.slice("decor-".length));
    if (decor) return {
      cost, location, priceLabel: decor.placement === "wall" ? "A parete" : "A pavimento",
      benefit: decor.blurb,
    };
  }
  if (kind === "parcel") {
    const parcel = campusParcels(game).find(p => item.id === "parcel-" + p.id);
    const quote = parcel && parcelPurchaseQuote(game, parcel.id);
    if (quote) return {
      cost: quote.cost, location, priceLabel: quote.owned ? "Prezzo di listino" : "Acquisto lotto",
      benefit: quote.owned
        ? "Lotto già tuo. Caselle libere " + quote.space.free + " su " + quote.space.total + "."
        : "Aggiunge " + quote.space.free + " caselle libere al campus.",
      note: quote.owned ? undefined : quote.requirements.filter(r => (r.id === "edge" || r.id === "delivery") && !r.ok)
        .map(r => r.reason).join(" ") || undefined,
    };
  }
  return { cost, location, priceLabel: "Acquisto", benefit: item.name };
}

/** Minimum fit-out at the reference size. Staff can be reassigned and the
 * optional bench is a separate purchase. Neither is charged here. */
export function automationQuote(game: Game) {
  const room = roomDef("automation");
  const console = gearDef("console-automatica");
  const signal = gearDef("ripetitore-linea");
  return {
    cost: room.shell + console.cost + signal.cost,
    upkeep: room.upkeep + console.upkeep + signal.upkeep,
    kw: automationStatus(game).kw,
    bonus: BALANCE.automation.base,
  };
}

/** Minimum fit-out for specialist orders, excluding research and salaries.
 * A custom shell quote comes from the current placement on the map. */
export function verificationQuote(game: Game, shell?: { cost: number; upkeep: number }) {
  const room = roomDef("verification");
  const station = gearDef("stazione-specialistica");
  return {
    cost: (shell?.cost ?? room.shell) + station.cost,
    upkeep: (shell?.upkeep ?? room.upkeep) + station.upkeep,
    kw: hasMastery(game, "specialistiche") ? 1 : station.kw,
    speed: BALANCE.verification.speed,
    withDesk: BALANCE.verification.withDesk,
  };
}

/** Only the extra purchases needed for a forecast. A studio in use for
 * product development already has the three basic tools. */
export function marketStudyQuote(game: Game, shell?: { cost: number; upkeep: number }) {
  const room = roomDef("devstudio");
  const studio = game.rooms.find(r => r.type === room.type);
  const device = gearDef("proiettore-comparativo");
  const tools = ["banco-prove", "simulatore-mercato", "armadio-campioni"].map(gearDef);
  const missing = [...tools, device].filter(t => !studio?.slots.some(s => s.item?.defId === t.id));
  const paid = hasTech(game, "scenari-mercato") || game.adoption?.queue.some(p => p.id === "scenari-mercato");
  const researchDue = paid ? 0 : techDef("scenari-mercato").cash;
  const cost = missing.reduce((n, t) => n + t.cost, studio ? 0 : shell?.cost ?? room.shell);
  const upkeep = missing.reduce((n, t) => n + t.upkeep, studio ? 0 : shell?.upkeep ?? room.upkeep);
  const mastered = hasMastery(game, "scenari-mercato");
  const kw = missing.reduce((n, t) => n + (t.id === device.id && mastered ? 0 : t.kw), 0);
  return { room, studio, device, missing, researchDue, cost, total: cost + researchDue, upkeep, kw };
}

/** Cost for a single line. An additional selector needs no further research.
 * The reference shell is included only when no plant has been built yet. */
export function flexibleLineQuote(game: Game) {
  const selector = gearDef("selettore-linea");
  const plant = roomDef(selector.room);
  const plants = game.rooms.filter(room => room.type === plant.type).map(room => ({
    id: room.id,
    name: campusRoomName(game, room),
    installed: room.slots.some(slot => slot.item?.defId === selector.id),
  }));
  const paid = hasTech(game, "flessibili") || game.adoption?.queue.some(p => p.id === "flessibili");
  const researchDue = paid ? 0 : techDef("flessibili").cash;
  const selectorDue = plants.length > 0 && plants.every(p => p.installed) ? 0 : selector.cost;
  const total = researchDue + selectorDue + (plants.length ? 0 : plant.shell);
  const downtime = hasMastery(game, "flessibili")
    ? BALANCE.production.masteredSelectorShare : BALANCE.production.manualSwitchShare;
  return { selector, plant, plants, researchDue, total, downtime };
}
