import type { Cell } from "@/tycoon/engine/navigation";

/** A bounded, integer rectangle. Do not iterate untrusted or fractional coordinates. */
export function rectangleFootprint(c:number,r:number,w:number,h:number,cols:number,rows:number):Cell[]|null {
  if(![c,r,w,h,cols,rows].every(Number.isSafeInteger)||c<0||r<0||w<1||h<1||c+w>cols||r+h>rows)return null;
  const cells:Cell[]=[];
  for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)cells.push({c:x,r:y});
  return cells;
}

/** Outside cardinal edges only; corners never count as a door. */
export function rectanglePerimeter(c:number,r:number,w:number,h:number):Cell[]{
  const cells:Cell[]=[];
  for(let x=c;x<c+w;x++)cells.push({c:x,r:r-1},{c:x,r:r+h});
  for(let y=r;y<r+h;y++)cells.push({c:c-1,r:y},{c:c+w,r:y});
  return cells;
}
