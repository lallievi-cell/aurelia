import * as THREE from "three";
import { DOOR_WIDTH, SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

const palette={
  hq:["#6A3824","#153F44","#FFCE72"],
  pilot:["#0B5A58","#1CB6A0","#FFB645"],
  qc:["#203665","#4B82CF","#FFFFFF"],
  plant:["#163348","#416377","#FF952D"],
  discovery:["#1A5343","#399C65","#FECD56"],
  warehouse:["#20354A","#F37920","#FFCA4C"],
};
export type FoundingRoom=keyof typeof palette;
export function isFoundingRoom(type:string):type is FoundingRoom{
  return Object.hasOwn(palette,type);
}

// One draw per room, in the same coordinates on the campus and the shop floor.
// The side with a door is unprinted. Corners are clear even at an end entrance.
export function foundingFloor(type:FoundingRoom,width:number,depth:number,door?:RoomSide){
  const vertices:number[]=[],colors:number[]=[];
  const [ink,mid,bright]=palette[type].map(c=>new THREE.Color(c));
  for(const side of SHELL_SIDES){
    if(door===side)continue;
    const horizontal=side==="N"||side==="S";
    // On a return by a doorway, reserve an extra half slant for the chevrons.
    const returnsToDoor=door&&(horizontal!==(door==="N"||door==="S"));
    const inset=DOOR_WIDTH/2+.07+(type==="discovery"&&returnsToDoor?.089:0);
    const end=(horizontal?width:depth)*.5-inset;
    const dir=side==="N"||side==="W"?-1:1;
    const point=(u:number,v:number,tint:THREE.Color)=>{
      const edge=dir*((horizontal?depth:width)*.5-v);
      vertices.push(horizontal?u:edge,.164,horizontal?edge:u);
      colors.push(tint.r,tint.g,tint.b);
    };
    function band(x:number,y:number,w:number,h:number,tint:THREE.Color,slant=0){
      const a=x-w/2-slant/2,b=a+w,t=y-h/2;
      point(a,t,tint);point(b,t,tint);point(b+slant,t+h,tint);
      point(a,t,tint);point(b+slant,t+h,tint);point(a+slant,t+h,tint);
    }
    function diamond(x:number,y:number,w:number,h:number,tint:THREE.Color){
      point(x-w,y,tint);point(x,y+h,tint);point(x+w,y,tint);
      point(x-w,y,tint);point(x,y-h,tint);point(x+w,y,tint);
    }
    const count=Math.max(2,Math.round(end*2/(type==="warehouse"?1.43:1.04))),pitch=end*2/count;
    band(0,.307,end*2,.067,ink);
    for(let i=0;i<count;i++){
      const x=-end+pitch*(i+.5);
      switch(type){
        case "hq":
          // Two-tone marquetry with a brass lozenge.
          band(x,.39,pitch,.058,bright);
          for(const d of [-1,1]){
            band(x+d*(pitch/4+.115),.508,pitch/2-.23,.052,mid);
            band(x+d*.148,.473,.079,.088,ink,-d*.099);
            band(x+d*.148,.561,.079,.088,ink,d*.099);
          }
          diamond(x,.517,.1,.076,bright);
          band(x,.644,pitch,.039,ink);
          break;
        case "pilot":
          band(x,.427,pitch-.054,.099,mid);
          band(x-.115,.552,pitch-.31,.039,ink);
          band(x+pitch/2-.146,.55,.161,.095,bright,.048);
          break;
        case "qc":
          // Paired calibration bars alternate with a white gauge.
          band(x-.102,.421,pitch-.245,.094,mid);
          band(x+pitch/2-.102,.421,.15,.094,bright);
          for(let t=0;t<5;t++){
            const h=t===0?.146:t%2?.052:.09;
            band(x+pitch*(t/5-.42),.479+h/2,.055,h,ink);
          }
          break;
        case "plant":
          band(x,.406,pitch-.021,.082,mid);
          band(x,.556,pitch-.37,.068,ink);
          for(const d of [-1,1])band(x+d*(pitch/2-.094),.558,.077,.163,bright,.082);
          break;
        case "discovery":
          for(const d of [-1,1]){
            band(x+d*pitch*.25,.5,pitch*.48,.059,mid,d*.178);
          }
          diamond(x,.41,.068,.061,bright);
          diamond(x+pitch*.435,.624,.055,.05,ink);
          break;
        case "warehouse":
          // Loading lanes with double chevrons set into the resin.
          band(x-.23,.459,pitch-.596,.158,mid);
          for(const d of [-1,1]){
            band(x+pitch/2-.37,.474+d*.067,.104,.133,ink,-d*.1);
            band(x+pitch/2-.186,.474+d*.067,.104,.133,bright,-d*.1);
          }
          band(x,.646,pitch-.086,.055,ink);
          break;
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
  mesh.name=type+"-floor-marquetry";
  return mesh;
}
