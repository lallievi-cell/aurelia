import * as THREE from "three";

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

export type RoomLabelCandidate={id:string;x:number;y:number;width:number;height:number;priority:number};
/** Stable priority order: selected room > issue > active. Reject overlapping and clipped labels. */
export function placeRoomLabels(candidates:RoomLabelCandidate[],width:number,height:number,gap=5){
 const placed:RoomLabelCandidate[]=[];
 const ordered=[...candidates].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 for(const label of ordered){
  if(label.x-label.width/2<3||label.x+label.width/2>width-3||label.y-label.height/2<3||label.y+label.height/2>height-3)continue;
  if(placed.some(p=>Math.abs(p.x-label.x)<(p.width+label.width)/2+gap&&Math.abs(p.y-label.y)<(p.height+label.height)/2+gap))continue;
  placed.push(label);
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
