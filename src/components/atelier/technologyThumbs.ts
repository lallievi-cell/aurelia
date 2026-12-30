import type { CSSProperties } from "react";
import type { TechId } from "@/tycoon/model";
import { TECHNOLOGY_PORTRAITS } from "@/tycoon/art/technologyPortraits";
import sheet from "./technologyThumbs.webp";

// Keep the grid deterministic even when the catalogue changes its display order.
// Regenerate after model or catalogue changes with node scripts/tech-thumbs.mjs --write.
const ids = (Object.keys(TECHNOLOGY_PORTRAITS) as TechId[]).sort();
const columns = 8, rows = Math.ceil(ids.length / columns), size = 96, gutter = 8;
const stride = size + 2 * gutter;
export const technologySheet = { ids, columns, rows, size, gutter, stride };

// Crop out the margins. They absorb texture filtering on fractional zoom levels.
const position = (index: number, count: number) =>
  (100 * (index * stride + gutter) / (count * stride - size)) + "%";
const tiles = new Map<TechId, CSSProperties>(ids.map((id, i) => [id, {
  backgroundImage: "url(" + sheet + ")",
  backgroundSize: (100 * columns * stride / size) + "% " + (100 * rows * stride / size) + "%",
  backgroundPosition: position(i % columns, columns) + " " + position(Math.floor(i / columns), rows),
  backgroundRepeat: "no-repeat",
}]));

export function technologyThumbnail(id: TechId): CSSProperties {
  return tiles.get(id)!;
}
