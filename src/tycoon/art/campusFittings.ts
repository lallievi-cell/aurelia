import { Group, Mesh } from "three";
import { mergeAttributes } from "three/addons/utils/BufferGeometryUtils.js";
import type { ProductionKit } from "./productionAssets.ts";
import { atelierGeometry } from "./atelierGeometry.ts";
import { campusFittings } from "./campusFittings.generated.ts";

// Keep the two matching fans eligible for instancing. The grille is fixed
// to the original cabinet, so it shares its geometry, draw and disposal.
function fitGrille(k:ProductionKit){
 const cabinet=k.root.children[0];
 if(!(cabinet instanceof Mesh)||!cabinet.material.vertexColors)throw Error("Missing HVAC cabinet");
 const geometry=cabinet.geometry,grille=atelierGeometry(campusFittings.hvac);
 for(const key of ["position","color","normal"]){
  geometry.setAttribute(key,mergeAttributes([geometry.getAttribute(key),grille.getAttribute(key)]));
 }
 grille.dispose();
 cabinet.name="campus-fitting-hvac";
}

export function addCampusFittings(k:ProductionKit,id:string,n:number){
 if(id==="hvac")return fitGrille(k);
 const key=id==="scaffale"?"scaffale"+n:id;
 if(!Object.hasOwn(campusFittings,key))return;
 // Shelf trays and cargo are separately instanced and counted. Keep the
 // two bolted braces on the permanent frame, even when the rack is empty.
 const frame=id==="scaffale"?new Group():k.root;
 if(frame!==k.root){frame.name="rack-frame";k.root.add(frame)}
 const detail=campusFittings[key as keyof typeof campusFittings];
 k.baked("campus-fitting",detail,frame).name="campus-fitting-"+id;
 if(id!=="ipc"&&id!=="accettazione")return;
 const inbound=id==="accettazione",head=new Group();
 head.name=inbound?"receiving-reader":"ipc-scan";
 if(inbound)head.position.z=-.131;
 k.baked(head.name,inbound?campusFittings.reader:campusFittings.scan,head);
 k.root.add(head);
 const move=inbound?k.slide(head,0,0,.49):k.slide(head,.375,0,0);
 k.setMotion((state,t)=>{
  if(state!=="working")return;
  // A replayed receipt drives the reader once, after the parcel lands.
  if(inbound&&head.userData.receiptScan)return;
  // Ease through the turnaround without snapping to the end of the rail.
  move(.5-.5*Math.cos(t*(inbound?2.45:3.71)));
 });
}
