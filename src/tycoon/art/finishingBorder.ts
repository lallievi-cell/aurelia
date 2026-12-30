import * as THREE from "three";
import { SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

/** One printed layer per room. Cartons between guide rails for packaging,
 * minute marks and hour pips for stability. Leave the entrance edge blank. */
export function finishingBorder(room:"pack"|"stability",width:number,depth:number,door?:RoomSide){
  const vertices:number[]=[],colors:number[]=[];
  const cartons=room==="pack";
  const ink=new THREE.Color(cartons?"#304560":"#5A408C");
  const accent=new THREE.Color(cartons?"#E7641A":"#EAA326");
  const edge=new THREE.Color(cartons?"#FFF5C9":"#F9FAFF");
  for(const side of SHELL_SIDES){
    if(side===door)continue;
    const horizontal=side==="N"||side==="S",end=(horizontal?width:depth)/2-.69;
    const sign=side==="N"||side==="W"?-1:1;
    const point=(u:number,v:number,tint:THREE.Color)=>{
      const offset=sign*((horizontal?depth:width)/2-v);
      vertices.push(horizontal?u:offset,.164,horizontal?offset:u);
      colors.push(tint.r,tint.g,tint.b);
    };
    const stripe=(left:number,right:number,near:number,far:number,tint:THREE.Color,skew=0)=>{
      point(left,near,tint);point(right,near,tint);point(left+skew,far,tint);
      point(right,near,tint);point(right+skew,far,tint);point(left+skew,far,tint);
    };
    stripe(-end,end,.284,.334,ink);
    if(cartons){
      stripe(-end,end,.543,.573,edge);
      const n=Math.max(1,Math.floor(end/.69)),pitch=2*end/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        // Small cartons with an unprinted band in the middle.
        stripe(x-.117,x-.028,.363,.509,accent);
        stripe(x+.028,x+.117,.363,.509,accent);
        stripe(x-.028,x+.028,.363,.509,edge);
        for(const s of [-1,1]){
          const a=x+s*.319;
          stripe(a-.038,a+.038,.37,.436,ink,.061);
          stripe(a-.038+.061,a+.038+.061,.436,.502,ink,-.061);
        }
      }
    }else{
      const n=Math.max(1,Math.floor(end/.54)),pitch=2*end/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        stripe(x-.056,x+.056,.335,.484,ink);
        for(const k of [-2,-1,1,2]){
          const mark=x+k*pitch/5;
          stripe(mark-.024,mark+.024,.335,.413,edge);
        }
        stripe(x-.075,x+.075,.501,.564,accent);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const result=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  result.name=room+"-floor-inlay";
  return result;
}
