import * as THREE from "three";
import type { Game } from "../model";
import { SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

type Department = "quarantine" | "shipping";

// The game records receipts and the latest weekly sales, not a local pallet
// count. Only animate an existing flow. Power/fault checks still take precedence.
export function logisticsActive(game: Pick<Game, "week" | "rooms" | "products">, room: Department) {
  if (room === "shipping") return game.products.some(p => (p.lastSold ?? 0) > 0);
  return game.rooms.some(r => r.type === "warehouse" && r.receipt?.week === game.week
    && !r.receipt.issue && r.receipt.units > 0);
}

/** One thin printed mesh per room, leaving the full wall at the door clear.
 * The broken bars span the holding lanes. Twin chevrons run toward the exit. */
export function logisticsBorder(room: Department, width:number, depth:number, door?:RoomSide) {
  const vertices:number[] = [], colors:number[] = [];
  const hold = room === "quarantine";
  const dark = new THREE.Color(hold ? "#394451" : "#166577");
  const accent = new THREE.Color(hold ? "#FDB838" : "#EA8239");
  const white = new THREE.Color("#FFF8DB");
  for (const side of SHELL_SIDES) {
    if (side === door) continue;
    const horizontal = side === "N" || side === "S";
    const sign = side === "N" || side === "W" ? -1 : 1;
    const half = (horizontal ? depth : width) / 2;
    const end = (horizontal ? width : depth) / 2 - .58;
    if (end < .36) continue;
    function strip(lo:number, hi:number, inset:number, size:number, color:THREE.Color, skew=0) {
      for (const [u,v] of [[lo,0],[hi,0],[hi+skew,size],[lo,0],[hi+skew,size],[lo+skew,size]]) {
        const edge = sign*(half-inset-v);
        vertices.push(horizontal ? u! : edge, .164, horizontal ? edge : u!);
        colors.push(color.r, color.g, color.b);
      }
    }
    const n = Math.max(1, Math.floor(end/.58));
    if (hold) {
      strip(-end, end, .30, .047, dark);
      // The alternating bars meet at the edges without coplanar overlap.
      for (const offset of [-end, end-.66]) {
        for (let i=0;i<5;i++) strip(offset+i*.11,offset+(i+1)*.11,.36,.13,i%2 ? dark : accent,.11);
      }
      if (end > .82) strip(-end+.71,end-.71,.395,.06,accent);
    } else {
      const dir = (door === "W" && horizontal) || (door === "N" && !horizontal) ? -1 : 1;
      strip(-end,end,.296,.055,dark);
      strip(-end,end,.521,.026,white);
      const skew = .081*dir;
      for(let i=0;i<n;i++) {
        const at = (i-(n-1)/2)*1.13;
        for (const c of [-1,1]) {
          const x = at+c*.085;
          const tint = c===dir ? dark : accent;
          strip(x-.054,x+.054,.364,.072,tint,skew);
          strip(x-.054+skew,x+.054+skew,.436,.072,tint,-skew);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name = room+"-floor-inlay";
  return mesh;
}
