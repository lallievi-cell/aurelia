import { DECOR_CATALOG } from "@/tycoon/engine/roomComfort";
import portraits from "./decor.webp";
import "./campusCollection.css";

// Nine columns keep every tile at 192 px without a 10,368 px wide texture.
// Regenerate in catalogue order with scripts/aurelia-decor-portraits.mjs.
const columns = 9;
const rows = Math.ceil(DECOR_CATALOG.length / columns);

export function DecorPortrait({id}:{id:string}) {
  const index = DECOR_CATALOG.findIndex(item => item.id === id);
  if (index < 0) return null;
  return <span aria-hidden="true" className="decor-portrait" data-decor={id}
    style={{
      backgroundImage: "url(" + portraits + ")",
      backgroundSize: columns * 100 + "% " + rows * 100 + "%",
      backgroundPositionX: (100 * (index % columns) / (columns - 1)) + "%",
      backgroundPositionY: (100 * Math.floor(index / columns) / Math.max(1, rows - 1)) + "%",
    }}/>;
}
