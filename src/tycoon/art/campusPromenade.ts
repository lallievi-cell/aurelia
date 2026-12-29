import * as THREE from "three";
import { exteriorSitePlan } from "./exteriorArchitecture.ts";
import { ring, type Point } from "./scenicMesh.ts";

const limestone=[0xe9d5b6,0xf5e3c9,0xecd9be,0xf2dab7,0xf6e4c8];
const ivory=0xffefcf, jade=0x328c84, petrol=0x215060, brass=0xedac45;
const bed=0xb99d7e, nosing=0xd4b996;

/**
 * The podium is 12 cm below the lots. This is its pedestrian surface, not
 * part of the corridor graph. The ribbons share an opaque vertex-colour draw
 * so they receive the same sunlight and shadows as the rooms and the park.
 */
export function createCampusPromenade(w:number,d:number):THREE.Group{
  const X=w/2,Z=d/2;
  const {entrance,utilities}=exteriorSitePlan(w,d);
  const position:number[]=[],colors:number[]=[],indices:number[]=[];
  const pigment=new THREE.Color();
  // Local axes change with the side of the campus. Orient all top faces
  // toward the sky even when a ribbon is mirrored at the opposite edge.
  function face(color:number,a:Point,b:Point,c:Point,q?:Point){
    const base=position.length/3;
    pigment.setHex(color);
    for(const p of q?[a,b,c,q]:[a,b,c]){
      position.push(...p);
      colors.push(pigment.r,pigment.g,pigment.b);
    }
    const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(up>=0){
      indices.push(base,base+1,base+2);
      if(q)indices.push(base,base+2,base+3);
    }else{
      indices.push(base,base+2,base+1);
      if(q)indices.push(base,base+3,base+2);
    }
  }

  type Edge=(u:number,v:number,y:number)=>Point;
  const north:Edge=(u,v,y)=>[u,y,-Z-v], south:Edge=(u,v,y)=>[u,y,Z+v];
  const west:Edge=(u,v,y)=>[-X-v,y,u], east:Edge=(u,v,y)=>[X+v,y,u];
  function strip(edge:Edge,a:number,b:number,l:number,r:number,color:number,y=0,end=y){
    face(color,edge(a,l,y),edge(b,l,y),edge(b,r,end),edge(a,r,end));
  }

  // Stone flags, flush grout and a continuous glazed listello. Where the
  // promenade joins the garden walk the bevel descends to its pavement.
  function walk(edge:Edge,a:number,b:number,finish:"garden"|"road"|"yard"){
    const rows=Math.max(1,Math.round((b-a)/1.2));
    const at=(i:number)=>a+i*(b-a)/rows;
    strip(edge,a,b,0,.115,bed);
    for(let i=0;i<rows;i++){
      const left=at(i),right=at(i+1);
      strip(edge,left,left+.025,.115,1.015,bed);
      strip(edge,left+.025,right,.115,1.015,limestone[i%limestone.length]);
    }
    strip(edge,a,b,1.015,1.145,jade);
    strip(edge,a,b,1.145,1.205,brass);
    // Small lozenges at the transitions between groups of five flags.
    for(let i=2;i<rows;i+=5){
      const x=at(i);
      face(petrol,edge(x-.24,1.08,.005),edge(x,.885,.005),edge(x+.24,1.08,.005),edge(x,1.195,.005));
      face(brass,edge(x-.108,1.08,.01),edge(x,.99,.01),edge(x+.108,1.08,.01),edge(x,1.15,.01));
    }
    if(finish==="yard"){
      strip(edge,a,b,1.205,1.30,nosing,0,.02);
      return;
    }
    strip(edge,a,b,1.205,1.50,ivory,0,-.05);
    if(finish==="garden"){
      strip(edge,a,b,1.50,1.65,nosing,-.05,-.118);
      // The outer west walk stops briefly at either end of the service
      // yard. Continue the foundation down to the lawn through those gaps.
      if(edge===west){
        const x=-X-1.65;
        face(bed,[x,-.32,a],[x,-.32,b],[x,-.118,b],[x,-.118,a]);
      }
    }else{
      // Vertical riser to the street curb. Reverse winding for the east edge.
      const [l,r]=edge===south?[a,b]:[b,a];
      strip(edge,l,r,1.50,1.50,nosing,-.12,-.05);
    }
  }

  const front=utilities.z-utilities.depth/2,back=utilities.z+utilities.depth/2;
  walk(west,-Z,front,"garden");
  walk(west,front,back,"yard");
  walk(west,back,Z,"garden");
  walk(north,-X,-1.5,"garden");
  walk(north,1.5,X,"garden");
  walk(east,-Z,Z,"road");

  const gateStart=entrance.x-8.05/2,gateEnd=entrance.x+8.05/2;
  walk(south,-X,gateStart,"road");
  walk(south,2.875,X,"road");
  // The kiosk is on its own tiled pedestal. Its stonework, the inclined
  // zebra crossing and the walking surface meet at their actual edges.
  strip(south,gateStart,gateEnd,0,.10,nosing,0,.02);
  strip(south,gateStart,-2.875,1.4,1.5,nosing,.02,-.05);
  strip(south,gateEnd,2.875,0,.15,jade,0,.012);
  strip(south,gateEnd,2.875,.15,.75,ivory,.012);
  for(const x of [-1,0,1,2])strip(south,x-.015,x+.015,.15,.75,bed,.017);

  // The north garden axis is a gentle ramp up from the existing steps.
  strip(north,-1.5,1.5,0,1.65,limestone[1]);
  strip(north,-1.5,1.5,1.65,3.25,limestone[2],0,-.042);
  strip(north,-1.5,1.5,3.25,4.18,nosing,-.042,-.18);
  for(const s of [-1,1]){
    const x=s*1.35;
    strip(north,x-.08,x+.08,0,1.65,petrol,.007);
    strip(north,x-.08,x+.08,1.65,3.25,petrol,.007,-.035);
    strip(north,x-.08,x+.08,3.25,4.18,petrol,-.035,-.173);
  }

  // A wind rose and a gilded north point mark the turn behind Direzione.
  // Eight two-tone kites make up the mosaic. The small village medallion
  // repeats its colours on the line of sight toward the bell tower.
  function mosaic(cx:number,cz:number,radius:number){
    const outer=ring(cx,.006,cz,radius,32);
    const inner=ring(cx,.006,cz,radius*.84,32);
    for(let i=0;i<32;i++){
      const j=(i+1)%32;
      face(i%4===0?brass:petrol,outer[i],outer[j],inner[j],inner[i]);
      face(ivory,[cx,.006,cz],inner[i],inner[j]);
    }
    const polar=(i:number,r:number):Point=>[cx+radius*r*Math.sin(i*Math.PI/4),.011,cz+radius*r*Math.cos(i*Math.PI/4)];
    for(let i=0;i<8;i++){
      const tip=polar(i,i%2?.54:.815),heart=polar(0,0);
      face(i===4?brass:jade,heart,polar(i-.5,.245),tip);
      face(petrol,heart,tip,polar(i+.5,.245));
    }
  }
  mosaic(0,-Z-.82,.67);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const edge:Edge=(u,v,y)=>[sx*(X+u),y,sz*(Z+v)];
    const across:Edge=(u,v,y)=>edge(v,u,y);
    if(sx<0&&sz<0){
      // Outside the roads, both garden walks converge on a broader piazzetta.
      // The wings lower to the elevation of the two incoming pavements.
      strip(edge,0,.4,0,.4,ivory);
      strip(edge,.4,3.28,.4,3.28,limestone[1]);
      for(const wing of [edge,across]){
        strip(wing,.4,1.205,0,.4,ivory);
        face(ivory,wing(1.205,0,0),wing(1.5,0,-.05),wing(1.5,.4,0),wing(1.205,.4,0));
        face(ivory,wing(1.5,0,-.05),wing(1.65,0,-.118),wing(1.65,.4,0),wing(1.5,.4,0));
        strip(wing,1.65,3.28,0,.4,nosing,-.118,0);
        strip(wing,.4,3.07,3.07,3.20,jade,.006);
        const [l,r]=wing===edge?[0,3.28]:[3.28,0];
        strip(wing,l,r,3.28,3.28,nosing,-.32,0);
      }
      mosaic(-X-1.74,-Z-1.74,1.265);
      continue;
    }
    // Mitred corners drop to the same bevel as the adjoining ribbons.
    strip(edge,0,1.205,0,1.205,ivory);
    for(const wing of [edge,across]){
      face(ivory,wing(0,1.205,0),wing(0,1.5,-.05),wing(1.5,1.5,-.05),wing(1.205,1.205,0));
      const direction=wing===edge?sz:sx;
      if(direction<0)strip(wing,0,1.5,1.50,1.65,nosing,-.05,-.118);
      else{
        const [l,r]=(wing===edge?sx:-sz)>0?[0,1.5]:[1.5,0];
        strip(wing,l,r,1.5,1.5,nosing,-.12,-.05);
      }
    }
    mosaic(sx*(X+.6),sz*(Z+.6),.54);
  }

  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const pavement=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83}));
  pavement.receiveShadow=true;
  const root=new THREE.Group();
  root.name="aurelia-campus-promenade";
  root.add(pavement);
  return root;
}
