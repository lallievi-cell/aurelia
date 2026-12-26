import * as THREE from "three";
import type { RoomSide } from "../engine/wallPlan.ts";

/** One continuous L with a mitred corner. Keep both strips off the door wall.
 * Ends stop short of the adjoining wall and its possible off-centre entry. */
export function pilotStripe(width:number,depth:number,door?:RoomSide){
  const x=width/2-.38,z=depth/2-.38;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute([
    -x+.42,0,z, x,0,z, x,0,-z+.42, x-.08,0,-z+.42,
    x-.08,0,z-.08, -x+.42,0,z-.08
  ],3));
  geometry.setIndex([0,1,4,0,4,5,1,2,3,1,3,4]);
  const stripe=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xf4af41}));
  stripe.scale.set(door==="E"?-1:1,1,door==="S"?-1:1);
  stripe.name="pilot-floor-inlay";
  stripe.position.y=.163;
  return stripe;
}

/** Broken double border in the QC terrazzo. The entire entry side stays clear. */
export function qualityBorder(width:number,depth:number,door?:RoomSide){
  const vertices:number[]=[],colors:number[]=[];
  const cobalt=new THREE.Color("#4265A3"),porcelain=new THREE.Color("#F1F8FF"),amber=new THREE.Color("#DA9831");
  for(const side of ["N","E","S","W"] as const){
    if(side===door)continue;
    const axis=side==="N"||side==="S",end=(axis?width:depth)/2-.52;
    const sign=side==="N"||side==="W"?-1:1;
    const rect=(a:number,b:number,inset:number,w:number,color:THREE.Color)=>{
      for(const [u,v] of [[a,0],[a,w],[b,w],[a,0],[b,w],[b,0]] as const){
        const edge=sign*((axis?depth:width)/2-inset-v);
        vertices.push(axis?u:edge,.163,axis?edge:u);
        colors.push(color.r,color.g,color.b);
      }
    };
    rect(-end,end,.295,.088,cobalt);
    rect(-end+.32,end-.32,.405,.045,porcelain);
    for(const k of [-1,1])rect(k*(end-.12)-.1,k*(end-.12)+.1,.405,.045,amber);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name="qc-terrazzo-border";
  return mesh;
}
