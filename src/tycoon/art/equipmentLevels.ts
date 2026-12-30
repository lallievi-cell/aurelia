import { levelParts } from "./equipmentLevels.generated.ts";
import { atelierGeometry, type PaintedMesh } from "./atelierGeometry.ts";

type Relief = {host:string; mesh:PaintedMesh};

/** Input level has already been clamped by the catalogue factory.
 * A shelf or drawer can share the same upgraded shape across instances. */
export function levelRelief(id:string,level:number):Relief|undefined {
  if(level<2 || !Object.hasOwn(levelParts,id))return;
  const {host,levels}=levelParts[id as keyof typeof levelParts];
  const mesh=levels[level-2];
  return mesh && {host,mesh};
}

/** Combine Blender triangles in the local frame before uploading. The kit
 * owns one geometry and one material, including for mirrored models. */
export function fittedGeometry(base:PaintedMesh,detail?:PaintedMesh){
  if(!detail)return atelierGeometry(base);
  const offset=base.xyz.length/3, colors=base.palette.length;
  return atelierGeometry({
    xyz:base.xyz.concat(detail.xyz),
    index:base.index.concat(detail.index.map(i=>i+offset)),
    palette:base.palette.concat(detail.palette),
    paint:base.paint.concat(detail.paint.map(i=>i+colors)),
  });
}
