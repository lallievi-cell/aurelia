import type { CSSProperties } from "react";
import { GEAR, ROOMS } from "@/tycoon/model";
import type { TechnologyUnlock } from "@/tycoon/engine/technologyDossier";
import { technologyThumbnail } from "./technologyThumbs";
import shells from "./unlockShells.webp";
import rooms from "./unlockRooms.webp";
import gear from "./unlockGear.webp";

// Only the URLs are imported here. The browser requests a sheet when its
// first visible tile is painted. Regenerate with scripts/tech-unlock-thumbs.mjs.
const width = 192, height = 144, gutter = 8;
function sheet(ids: string[], columns: number, src: string) {
  const rows = Math.ceil(ids.length / columns);
  const x = width + gutter * 2, y = height + gutter * 2;
  const tiles = new Map<string, CSSProperties>(ids.sort().map((id, i) => [id, {
    backgroundImage: "url(" + src + ")",
    backgroundSize: (100 * columns * x / width) + "% " + (100 * rows * y / height) + "%",
    backgroundPosition: (100 * ((i % columns) * x + gutter) / (columns * x - width)) + "% " +
      (100 * (Math.floor(i / columns) * y + gutter) / (rows * y - height)) + "%",
    backgroundRepeat: "no-repeat",
  }]));
  return { ids, columns, rows, width, height, gutter, tiles };
}

const roomIds = ROOMS.filter(r => r.tech).map(r => r.type);
export const unlockSheets = {
  room: sheet(roomIds, 5, rooms),
  shell: sheet(roomIds, 5, shells),
  equipment: sheet(GEAR.filter(g => g.tech || g.id === "reattore").map(g => g.id), 9, gear),
};

export function unlockThumbnail(item: TechnologyUnlock, empty = false): CSSProperties | undefined {
  if (item.kind === "room" && item.roomType) return unlockSheets[empty ? "shell" : "room"].tiles.get(item.roomType);
  if (item.kind === "equipment" && item.assetId) return unlockSheets.equipment.tiles.get(item.assetId);
  // The live upgrade renderer reuses these exact two technology portraits.
  if (item.kind === "upgrade" && item.assetId === "reattore" && (item.level === 2 || item.level === 3))
    return technologyThumbnail(item.level === 2 ? "reattore50" : "scaleup");
}
