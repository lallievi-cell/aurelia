import * as THREE from "three";
import type { InteriorPlacement } from "../engine/interiorPlan.ts";
import { WALL_THICKNESS } from "../engine/wallPlan.ts";
import type { Glazing } from "./roomEnvelope.ts";

type Kind="hq"|"pilot"|"qc"|"plant"|"discovery";
const finishes={
  hq:    {sun:[1,.79,.51],bounce:[1,.52,.21]},
  pilot: {sun:[1,.95,.76],bounce:[.26,.94,.82]},
  discovery: {sun:[1,.92,.72],bounce:[.33,.88,.69]},
  plant: {sun:[.88,.86,.69],bounce:[.30,.64,.85]},
  qc:    {sun:[1,.955,.92],bounce:[.48,.73,1]},
} as const;

// Ground travel per unit of height. Use one ray for both the window
// and the shade thrown by the solid, roughly 55 cm high cabinet beneath.
const RAY_Z=1.19,RAY_X=RAY_Z*26/21;
const COUNTER_TOP=.55;

// 0..1, with a soft transition on either side of the projected frame.
function feather(distance:number,radius:number) {
  const t=Math.max(0,Math.min(1,.5+.5*distance/radius));
  return t*t*(3-2*t);
}

/** Warm/cool diffuse irradiance at floor height. Local X runs east, Z south.
 * Match the campus sun's azimuth (26,-21), stylise the length for legibility.
 * Window openings are collected before the cutaway, so orbiting never moves
 * the patches. No extra light sources, transparent planes or shadow passes.
 */
export function addInteriorDaylight(
  material:THREE.MeshStandardMaterial, geometry:THREE.BoxGeometry, kind:Kind,
  width:number, depth:number, panes:readonly Glazing[], furniture:InteriorPlacement|null,
) {
  const sources=panes.filter(p=>p.side==="N"||p.side==="E");
  if(!sources.length)return;
  const w=Math.min(192,Math.ceil(width*20)),h=Math.min(192,Math.ceil(depth*20));
  const data=new Uint8Array(w*h*4);
  const {sun,bounce}=finishes[kind];
  const footprint=furniture?.bounds;
  const softness=Math.max(.08,geometry.parameters.width/w,geometry.parameters.depth/h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=((i+.5)/w-.5)*geometry.parameters.width;
    const z=(.5-(j+.5)/h)*geometry.parameters.depth;
    let beam=0,spill=0,sky=0;
    for(const pane of sources){
      const north=pane.side==="N";
      const d=(north?depth/2+z:width/2-x)-WALL_THICKNESS/2;
      if(d<0||d>3.1)continue;
      // Skylight falls almost straight down under an opening. It is
      // broader than the projected sun and fades between neighbouring bays.
      const axis=((north?x:z)-pane.center)/(pane.width*.57+.45);
      const reach=Math.max(0,1-axis*axis-((d-.55)/1.8)**2);
      sky=Math.max(sky,reach*reach);
      const along=(north?x+d*26/21:z-d*21/26)-pane.center;
      const edge=pane.width/2-Math.abs(along);
      if(edge<-.67)continue;
      const height=d/(north?RAY_Z:RAY_X);
      const vertical=Math.min(height-pane.sill,pane.head-height);
      // The penumbra widens towards the far edge. Keep the shadow of
      // the thin centre bar sharper than the outer edge of the light.
      const blur=softness+.084*d;
      const bar=pane.mullion===undefined?1:feather(Math.abs(along-pane.mullion)-.057,softness+.018*d);
      const patch=feather(edge,blur)*feather(vertical,blur*.82)*(.09+.91*bar);
      beam=Math.max(beam,patch);
      spill=Math.max(spill,feather(edge+.15,.52)*feather(vertical+.17,.52));
    }
    let occlusion=1,contact=0;
    if(footprint){
      const dx=Math.abs(x-footprint.x)-footprint.width/2;
      const dz=Math.abs(z-footprint.z)-footprint.depth/2;
      const distance=Math.sqrt(Math.max(dx,0)**2+Math.max(dz,0)**2);
      occlusion=feather(distance-.16,.16);
      // Reuse the fourth channel for the small shadow at the plinth.
      // Rounded corners and a tight core keep the base grounded even
      // when the directional shadow map is disabled.
      contact=.30*(1-feather(distance-.076,.076))+.18*(1-feather(distance-.22,.22));
      if(beam>0){
        // The beam reaches this texel only if its path to the window misses
        // the counter. Bounds are already rotated by the furnishing plan.
        const u=footprint.x-x,v=z-footprint.z;
        const enter=Math.max(0,(u-footprint.width/2)/RAY_X,(v-footprint.depth/2)/RAY_Z);
        const leave=Math.min(COUNTER_TOP,(u+footprint.width/2)/RAY_X,(v+footprint.depth/2)/RAY_Z);
        beam*=feather(enter-leave,softness);
      }
    }
    const offset=(j*w+i)*4;
    for(let k=0;k<3;k++){
      // The direct beam retains a warm core. Sky bounce takes a hint of
      // the local trim colour, with a neutral component for pale floors.
      const light=(beam*.80*sun[k]!+spill*.12*bounce[k]!+sky*(.08+.16*bounce[k]!))*occlusion;
      data[offset+k]=Math.round(255*Math.min(1,light));
    }
    data[offset+3]=Math.round(255*(1-contact));
  }
  // Map only the top face. The other five faces sample an unlit corner.
  data.set([0,0,0,255],0);
  const uv=geometry.getAttribute("uv").clone(),normal=geometry.getAttribute("normal");
  for(let i=0;i<uv.count;i++)if(normal.getY(i)<.99)uv.setXY(i,0,0);
  geometry.setAttribute("uv1",uv);
  const map=new THREE.DataTexture(data,w,h);
  map.channel=1;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  material.lightMap=map;
  material.lightMapIntensity=2.95;
  material.addEventListener("dispose",()=>map.dispose());
}
