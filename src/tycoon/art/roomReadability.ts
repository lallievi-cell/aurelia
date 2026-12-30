import * as THREE from "three";
import { DOOR_WIDTH,type ShellDoor } from "../engine/wallPlan.ts";

/** Keep the detailed action in the room panel. A 94–124 px map badge
 * should convey the missing role or object in a single short line. */
export function serviceBadge(label:string){
  if(label.startsWith("Assegna un commerciale"))return "Serve commerciale";
  if(label==="Assegna un operatore.")return "Serve operatore";
  if(label==="In attesa dell’addetto."||label.startsWith("Attendi l’arrivo del commerciale"))return "In arrivo";
  if(label==="Collega la Sala incontri alla Direzione."||label==="Collega la stanza e verifica il servizio.")return "Verifica sala";
  if(label==="Installa Tavolo negoziale e Terminale accordi.")return "Sala da arredare";
  if(label==="Installa il Tavolo negoziale.")return "Manca tavolo";
  if(label.startsWith("Installa o alimenta il Terminale accordi"))return "Verifica terminale";
  if(label.startsWith("Attiva Banco colloqui"))return "Attiva banco";
  if(label.startsWith("Attiva Terminale candidature"))return "Attiva terminale";
  return label;
}

/** Project the threshold, its two status lights and the approach as a
 * single label obstacle. It doesn't participate in navigation or picking. */
export function doorwayLabelBounds(x:number,z:number,width:number,depth:number,door:ShellDoor){
 const ns=door.side==="N"||door.side==="S";
 const sign=door.side==="N"||door.side==="W"?-1:1;
 const cx=x+(ns?door.offset:sign*width/2),cz=z+(ns?sign*depth/2:door.offset);
 const half=DOOR_WIDTH/2+.24,dx=ns?half:.6,dz=ns?.6:half;
 return new THREE.Box3(new THREE.Vector3(cx-dx,.16,cz-dz),new THREE.Vector3(cx+dx,1.66,cz+dz));
}


/** Physical brackets hug the outside of the slab, never cover equipment or use x-ray. */
export function createRoomSelection(width:number,depth:number,roomId:string){
 const root=new THREE.Group();root.name="aurelia-room-selection";root.userData.roomId=roomId;
 const halfW=width*.49,halfD=depth*.49;
 const length=Math.min(.68,width*.19,depth*.19);
 const horizontal=new THREE.BoxGeometry(length,.024,.10);
 const vertical=new THREE.BoxGeometry(.10,.024,length);
 const material=new THREE.MeshBasicMaterial({color:"#E7BF77",toneMapped:false});
 for(const x of [-1,1])for(const z of [-1,1]){
  const h=new THREE.Mesh(horizontal,material),v=new THREE.Mesh(vertical,material);
  h.position.set(x*(halfW-length/2),.185,z*halfD);
  v.position.set(x*halfW,.185,z*(halfD-length/2));
  root.add(h,v);
 }
 return root;
}

type Point={x:number;y:number};
export type LabelRect=Point&{width:number;height:number};
export type RoomLabelCandidate=LabelRect&{id:string;priority:number;anchors?:Point[]};
function overlaps(a:LabelRect,b:LabelRect,gap:number){
 return Math.abs(a.x-b.x)<(a.width+b.width)/2+gap&&Math.abs(a.y-b.y)<(a.height+b.height)/2+gap;
}

/** Start above the far wall. If zoom has cropped it, search inside the
 * visible room around the original anchor. Never clamp onto a neighbouring room. */
export function roomLabelAnchors(label:LabelRect,room:LabelRect,safe:LabelRect,blocked:LabelRect[]){
 const gap=5,dx=label.width/2+gap,dy=label.height/2+gap;
 const top=room.y-room.height/2;
 const left=Math.max(room.x-room.width/2,safe.x-safe.width/2+dx);
 const right=Math.min(room.x+room.width/2,safe.x+safe.width/2-dx);
 const min=Math.max(top-dy,safe.y-safe.height/2+dy);
 const bottom=room.y+room.height/2,lowerLimit=safe.y+safe.height/2-dy;
 const max=Math.min(bottom,lowerLimit);
 const result:Point[]=[];
 if(left>right||min>max||top>max)return result;
 function offer(x:number,y:number){
  if(x<left||x>right||y<min||y>max)return;
  const candidate={x,y,width:label.width,height:label.height};
  if(!blocked.some(b=>overlaps(candidate,b,gap)))result.push({x,y});
 }
 const x=Math.min(right,Math.max(left,label.x));
 // At close zoom a clear strip can remain immediately below the toolbar.
 // Try it as well, even when it lies between the regular search rows.
 if(top>=min-2*dy)offer(x,min);
 // A foreground doorway can be directly below the only far-wall anchor.
 // Keep the label centred just below the room when that edge is free.
 if(bottom+dy<=lowerLimit){
  const below={x,y:bottom+dy,width:label.width,height:label.height};
  if(!blocked.some(b=>overlaps(below,b,gap)))result.push({x,y:below.y});
 }
 // Prefer a stable position over following a moving staff member.
 for(const shift of [0,-1,1,-2,2,-3,3]){
  const y=label.y+shift*(label.height+gap);
  for(const column of [0,-1,1,-2,2])offer(x+column*dx,y);
 }
 for(const edge of [min,max]){
  for(const column of [0,-1,1,-2,2])offer(x+column*dx,edge);
 }
 return result;
}

/** Stable priority order: selected room > issue > active. Reject overlapping and clipped labels. */
export function placeRoomLabels(candidates:RoomLabelCandidate[],width:number,height:number,gap=5){
 const placed:RoomLabelCandidate[]=[];
 const ordered=[...candidates].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 for(const label of ordered){
  for(const {x,y} of label.anchors??[label]){
   if(x-label.width/2<3||x+label.width/2>width-3||y-label.height/2<3||y+label.height/2>height-3)continue;
   const candidate=label.anchors?{...label,x,y}:label;
   if(placed.some(p=>overlaps(candidate,p,gap)))continue;
   placed.push(candidate);
   break;
  }
 }
 return placed;
}

/** Use visible geometry only, ignoring hidden cutaway walls and decorative sprites. */
export function visibleRoomHit(object:THREE.Object3D){
 if(!(object instanceof THREE.Mesh))return null;
 let result:THREE.Object3D|null=null;
 for(let node:THREE.Object3D|null=object;node;node=node.parent){
  if(!node.visible)return null;
  if(!result&&["room","tile","parcel"].includes(node.userData.type))result=node;
 }
 return result;
}
