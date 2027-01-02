import * as THREE from "three";
import { DOOR_WIDTH, type ShellDoor } from "../engine/wallPlan.ts";
import type { RoomType } from "../model.ts";
import { ROOM_ART } from "./direction.ts";
import { roomCharacter } from "./roomProfile.ts";

export function roomFinishLevel(type:RoomType, requested=1):1|2|3 {
  if(type==="verification"||type==="automation"||type==="energycenter"||!Number.isFinite(requested)||requested<2)return 1;
  return requested>=3?3:2;
}

// Insignia are printed into the existing detail map, never on a second plane.
// The white relief in the first version is kept as-is on a new room.
export function paintMedallion(ctx:CanvasRenderingContext2D,type:RoomType,level:2|3,mark:Path2D){
  const {sign,trim}=ROOM_ART[type];
  const gilded=level===3;
  const family=roomCharacter(type)!.family;
  const shape=family==="office"
    ?"M50 4 63 13H83L87 18V37L96 50 87 63V82L83 87H63L50 96 37 87H17L13 82V63L4 50 13 37V18L17 13H37Z"
    :family==="cleanroom"?"M50 3 91 26V74L50 97 9 74V26Z"
    :family==="research"?"M50 6A44 44 0 1 1 50 94A44 44 0 1 1 50 6Z"
    :family==="changing"?"M28 7H72Q93 7 93 28V72Q93 93 72 93H28Q7 93 7 72V28Q7 7 28 7Z"
    :"M23 7H77L93 23V77L77 93H23L7 77V23Z";
  const plate=new Path2D(shape);
  function layer(fill:string,edge:string,width:number,alpha:number){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=fill;ctx.fill(plate);
    ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(plate);
  }
  ctx.save();
  layer(gilded?sign:trim,sign,2.4,gilded?.76:.5);
  ctx.translate(50,50);
  ctx.scale(.91,.91);
  ctx.translate(-50,-50);
  layer(gilded?trim:"#fff4d8",gilded?"#ffcd68":"#fff7dd",3.3,gilded?.78:.71);
  if(gilded){
    ctx.translate(50,50);
    ctx.scale(.86,.86);
    ctx.translate(-50,-50);
    layer(sign,"#ffdf95",1.6,.89);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(50,50);
  for(let i=0;i<4;i++){
    ctx.fillStyle=gilded?"#ffdc7f":sign;
    ctx.globalAlpha=.96;
    ctx.fill(new Path2D("M0 -43 3.4 -38.5 0 -34 -3.4 -38.5Z"));
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();
  ctx.strokeStyle=gilded?"#fff1c1":sign;
  ctx.lineWidth=gilded?4.7:4.2;
  ctx.globalAlpha=.98;
  ctx.stroke(mark);
}

// Local physical coordinates leave the border at a constant distance from
// all four walls when the room grows. The real doorway breaks both fillets.
export function floorBorder(type:RoomType,level:2|3,width:number,depth:number,door?:ShellDoor){
  const horizontal=door?.side==="N"||door?.side==="S";
  const sign=door?.side==="N"||door?.side==="W"?-1:1;
  const normalX=door&&!horizontal?sign:0, normalZ=door&&horizontal?sign:0;
  const family=roomCharacter(type)!.family;
  return {
    floorEdges:{value:new THREE.Vector4(width/2,depth/2,level-2,family==="logistics"||family==="utility"?.12:.42)},
    floorPassage:{value:new THREE.Vector4(normalX,normalZ,door?.offset??0,door?DOOR_WIDTH*.5+.11:-1)},
    floorTrim:{value:new THREE.Color(ROOM_ART[type].sign)},
  };
}

export const borderUniforms=`
uniform vec4 floorEdges;
uniform vec4 floorPassage;
uniform vec3 floorTrim;
varying vec3 vFloorPoint;
`;
export const borderInk=`
  vec2 wallDist = floorEdges.xy-abs(vFloorPoint.xy);
  float aaHem = clamp(.56*max(fwidth(vFloorPoint.x),fwidth(vFloorPoint.y)),.004,.095);
  float corner = floorEdges.w;
  vec2 arc = vec2(.78+corner)-wallDist;
  float edge = length(max(arc,vec2(0.)))+min(max(arc.x,arc.y),0.)-corner;
  float alongDoor = dot(vFloorPoint.xy,abs(floorPassage.yx));
  float acrossDoor = dot(vFloorPoint.xy,floorPassage.xy);
  float nearDoor = dot(floorEdges.xy,abs(floorPassage.xy))-acrossDoor;
  float gap = smoothstep(floorPassage.w-.02,floorPassage.w+.02,abs(alongDoor-floorPassage.z));
  float hem = step(.99,vFloorPoint.z)*max(gap,smoothstep(.98,1.1,nearDoor));
  float gold = floorEdges.z;
  float mat = smoothstep(-aaHem,aaHem,edge);
  float stripe = 1.-smoothstep(.056-aaHem,.056+aaHem,abs(edge+.014));
  float thread = 1.-smoothstep(.024-aaHem,.024+aaHem,abs(edge+.127));
  vec3 seam = mix(vec3(.94,.90,.73),vec3(1.,.55,.105),gold);
  diffuseColor.rgb = mix(diffuseColor.rgb,floorTrim,hem*(mat*(.19+.23*gold)+stripe*.41));
  diffuseColor.rgb = mix(diffuseColor.rgb,seam,hem*(stripe*(.47+.4*gold)+thread*.86*gold));
`;
