import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { StarterAsset, AssetActivity } from "./starterAssets";

export const PRODUCTION_ASSETS={
 "reattore-gmp":{room:"plant",name:"Reattore GMP",maxLevel:3},
 bioreattore:{room:"sterile",name:"Bioreattore",maxLevel:3},
 isolatore:{room:"sterile",name:"Isolatore",maxLevel:1},
 filtro:{room:"plant",name:"Filtro pressa",maxLevel:1},
 cip:{room:"plant",name:"CIP",maxLevel:1},
 riempimento:{room:"plant",name:"Linea di riempimento",maxLevel:1},
 "fill-sterile":{room:"sterile",name:"Riempimento asettico",maxLevel:1},
} as const;
export type ProductionAssetId=keyof typeof PRODUCTION_ASSETS;
export const hasProductionAsset=(id:string):id is ProductionAssetId=>Object.prototype.hasOwnProperty.call(PRODUCTION_ASSETS,id);

type Finish="ivory"|"steel"|"graphite"|"teal"|"bag"|"glass"|"gold"|"screen"|"lamp";
const finishes:Record<Finish,THREE.MeshStandardMaterialParameters>={
 ivory:{color:"#E5E5D9",roughness:.72},steel:{color:"#A9BDBD",roughness:.44,metalness:.65},
 graphite:{color:"#3A5053",roughness:.8},teal:{color:"#337F7A",roughness:.54,metalness:.12},
 bag:{color:"#CAE0D6",roughness:.78},glass:{color:"#B2D8D6",roughness:.26,transparent:true,opacity:.54,depthWrite:false},
 gold:{color:"#CBAD6A",roughness:.64},screen:{color:"#405D60",roughness:.38},lamp:{color:"#83958C",roughness:.52,emissive:"#000000",emissiveIntensity:0},
};
class ProductionKit{
 root=new THREE.Group();
 private mats=new Map<Finish,THREE.MeshStandardMaterial>();
 private geos=new Map<string,THREE.BufferGeometry>();
 private disposed=false;
 private lamp?:THREE.MeshStandardMaterial;
 private rotor?:THREE.Group;
 private mat(key:Finish){
  let m=this.mats.get(key);if(!m){m=new THREE.MeshStandardMaterial({emissiveIntensity:0,...finishes[key]});this.mats.set(key,m);}
  return m;
 }
 private mesh(parent:THREE.Object3D,key:string,build:()=>THREE.BufferGeometry,finish:Finish,x:number,y:number,z:number){
  let g=this.geos.get(key);if(!g){g=build();this.geos.set(key,g);}
  const m=new THREE.Mesh(g,this.mat(finish));m.position.set(x,y,z);m.castShadow=finish!=="glass";m.receiveShadow=true;parent.add(m);return m;
 }
 box(w:number,h:number,d:number,x:number,y:number,z:number,f:Finish,parent:THREE.Object3D=this.root){
  const bevel=Math.min(.025,w*.15,h*.15,d*.15);
  return this.mesh(parent,"b"+[w,h,d].join(":"),()=>new RoundedBoxGeometry(w,h,d,1,bevel),f,x,y,z);
 }
 cyl(r:number,h:number,x:number,y:number,z:number,f:Finish,parent:THREE.Object3D=this.root){
  return this.mesh(parent,"c"+[r,h].join(":"),()=>new THREE.CylinderGeometry(r,r,h,18),f,x,y,z);
 }
 dome(r:number,h:number,x:number,y:number,z:number,f:Finish){
  const m=this.mesh(this.root,"d"+r,()=>new THREE.SphereGeometry(r,20,10),f,x,y,z);
  m.scale.y=h/r;return m;
 }
 pipe(points:readonly (readonly [number,number,number])[],r:number,f:Finish){
  for(let i=1;i<points.length;i++){
   const a=new THREE.Vector3(...points[i-1]!),b=new THREE.Vector3(...points[i]!);
   const v=b.clone().sub(a);if(v.length()<.001)continue;
   const m=this.cyl(r,v.length(),(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,f);
   m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  }
  for(const p of points.slice(1,-1))this.dome(r,r,...p,f);
 }
 status(x:number,y:number,z:number){
  this.box(.11,.055,.04,x,y,z,"lamp");this.lamp=this.mat("lamp");
 }
 console(x:number,y:number,z:number,w=.34){
  this.box(w,.30,.21,x,y,z,"ivory");this.box(w*.78,.15,.022,x,y+.035,z+.114,"screen");
  for(const dx of [-.08,0,.08])this.box(.037,.024,.021,x+dx,y-.08,z+.115,"steel");
  this.status(x+w*.28,y-.08,z+.117);
 }
 base(w=1.65,d=1.14){
  this.box(w,.10,d,0,.09,0,"graphite");
  for(const x of [-w*.39,w*.39])for(const z of [-d*.37,d*.37])this.box(.12,.05,.12,x,.025,z,"steel");
 }
 drive(x:number,y:number,z:number){
  const p=new THREE.Group();p.position.set(x,y,z);this.root.add(p);this.rotor=p;
  this.cyl(.095,.17,0,0,0,"teal",p);
  this.box(.18,.035,.055,0,.099,0,"gold",p);
 }
 finish(id:ProductionAssetId):StarterAsset{
  this.root.name="aurelia-production-"+id;
  this.root.userData={assetId:id};
  const pose=(activity:AssetActivity,t:number)=>{
   if(this.disposed)return;
   if(this.lamp){
    this.lamp.color.set(activity==="working"?"#399278":activity==="offline"?"#B34B43":"#83958C");
    this.lamp.emissive.set(activity==="working"?"#399278":"#000000");
    this.lamp.emissiveIntensity=activity==="working"?.75:0;
   }
   if(this.rotor&&activity==="working"&&Number.isFinite(t))this.rotor.rotation.y=t*3;
  };
  return {root:this.root,pose,dispose:()=>{
   if(this.disposed)return;this.disposed=true;this.root.removeFromParent();this.root.clear();
   this.geos.forEach(g=>g.dispose());this.mats.forEach(m=>m.dispose());
   this.geos.clear();this.mats.clear();
  }};
 }
}
function gmp(k:ProductionKit,level:number){
 k.base();const x=-.25,r=.35+.035*(level-1),body=.83+.10*(level-1),bottom=.39,top=bottom+body;
 for(const dx of [-.22,.22])for(const z of [-.21,.21])k.cyl(.045,.29,x+dx,.27,z,"steel");
 k.cyl(r,body,x,bottom+body/2,0,"steel");
 k.dome(r,.12,x,bottom,0,"steel");k.dome(r,.12,x,top,0,"steel");
 for(const y of [bottom+.07,top-.07])k.cyl(r+.027,.045,x,y,0,"teal");
 k.cyl(.13,.13,x,top+.15,0,"graphite");k.drive(x,top+.29,0);
 k.box(.13,.27,.055,x-.13,bottom+body*.58,r+.016,"graphite");
 k.box(.065,.19,.025,x-.13,bottom+body*.58,r+.05,"glass");
 k.pipe([[x+r,top-.13,0],[.35,top-.13,0],[.35,.47,0],[.53,.47,0]],.035,"steel");
 k.pipe([[x,bottom-.09,0],[x,.20,0],[.30,.20,0],[.30,.35,0]],.035,"steel");
 k.box(.43,.68,.50,.53,.48,-.10,"ivory");
 k.console(.53,.96,-.08);
 for(const z of [-.26,.07])k.box(.31,.045,.055,.53,.25,z,"teal");
 if(level>=2){k.cyl(.085,.44,.60,.82,-.36,"steel");k.pipe([[.60,1.04,-.36],[.35,1.04,-.36],[.35,top-.13,0]],.026,"steel");}
 if(level>=3){k.box(.29,.22,.21,.53,.54,.31,"teal");k.box(.22,.045,.024,.53,.57,.43,"screen");}
}
function singleUse(k:ProductionKit,level:number){
 k.base();const x=-.25,r=.31+.025*(level-1),h=.79+.1*(level-1);
 const y=.43+h/2;
 // Rigid support and translucent-looking disposable vessel with visible seam/rim.
 k.cyl(r+.08,.19,x,.26,0,"graphite");
 k.cyl(r+.06,.13,x,.39,0,"teal");
 k.cyl(r,h,x,y,0,"bag");k.dome(r,.11,x,.43+h,0,"bag");
 for(const dx of [-r-.038,r+.038])for(const z of [-.24,.24])k.box(.052,h+.22,.052,x+dx,.44+h/2,z,"steel");
 k.cyl(r+.065,.08,x,.43+h+.075,0,"teal");
 k.box(.046,h*.78,.028,x,y,r+.008,"ivory");
 for(const dx of [-.14,.14]){k.cyl(.035,.13,x+dx,.43+h+.17,.04,"steel");}
 k.pipe([[x-.14,.43+h+.23,.04],[x-.14,.43+h+.28,.04],[.36,.43+h+.28,.04],[.36,.82,.04]],.022,"gold");
 k.pipe([[x+.14,.43+h+.23,.04],[x+.14,.43+h+.24,.18],[.56,.43+h+.24,.18],[.56,.69,.18]],.019,"teal");
 k.box(.43,.94,.46,.54,.65,-.13,"ivory");
 k.console(.54,1.20,-.11);
 for(const yy of [.40,.57,.74]){k.box(.29,.10,.045,.54,yy,.128,"teal");k.cyl(.045,.035,.54,yy,.17,"steel").rotation.x=Math.PI/2;}
 k.drive(x,.43+h+.22,-.16);
 if(level>=2)k.box(.30,.19,.32,.51,.28,.34,"graphite");
 if(level>=3){k.cyl(.073,.35,.74,.50,-.34,"bag");k.pipe([[.74,.68,-.34],[.65,.84,-.34],[.65,.84,-.12]],.019,"gold");}
}
function isolator(k:ProductionKit){
 k.base(1.70,1.12);
 for(const x of [-.59,.59]){
  k.box(.38,.47,.86,x,.39,0,"ivory");
  k.box(.28,.025,.025,x,.52,.45,"graphite");
 }
 k.box(1.64,.09,1.02,0,.66,0,"steel");
 k.box(1.59,.73,.08,0,1.05,-.46,"ivory");
 for(const x of [-.76,.76])k.box(.09,.73,.96,x,1.05,0,"ivory");
 k.box(1.65,.23,1.02,0,1.52,0,"teal");
 k.box(1.44,.59,.04,0,1.04,.47,"glass");
 for(const x of [-.39,.10]){
  const frame=k.cyl(.125,.038,x,1.01,.50,"graphite");frame.rotation.x=Math.PI/2;
  const glove=k.cyl(.082,.045,x,1.01,.525,"bag");glove.rotation.x=Math.PI/2;
 }
 for(const x of [-.72,.72])k.box(.045,.62,.045,x,1.05,.50,"steel");
 k.box(1.46,.045,.045,0,1.34,.50,"steel");
 k.box(1.46,.045,.045,0,.74,.50,"steel");
 k.box(.25,.25,.30,.51,.82,.02,"steel");
 k.box(.16,.06,.10,-.44,.76,-.10,"graphite");
 for(const x of [-.51,-.39])k.cyl(.035,.11,x,.845,-.10,"bag");
 k.console(.46,1.56,.39,.36);
 k.box(.28,.10,.32,-.51,1.69,-.20,"ivory");
}
function filterPress(k:ProductionKit){
 k.base(); 
 // Open frame, parallel filter plates, compressed pack and discharge tray.
 for(const x of [-.67,.67])for(const z of [-.37,.37])k.box(.075,1.08,.075,x,.68,z,"steel");
 for(const z of [-.37,.37])for(const y of [.24,1.19])k.box(1.40,.07,.07,0,y,z,"teal");
 k.box(1.40,.07,.73,0,.33,0,"steel");
 for(let i=0;i<8;i++){
  const x=-.47+i*.116;k.box(.068,.66,.59,x,.80,0,"ivory");k.box(.073,.10,.65,x,1.10,0,"graphite");
 }
 k.box(.13,.74,.66,-.60,.80,0,"teal");k.box(.13,.74,.66,.43,.80,0,"steel");
 k.cyl(.095,.28,.59,.79,0,"steel").rotation.z=Math.PI/2;
 k.cyl(.13,.14,.71,.79,0,"teal").rotation.z=Math.PI/2;
 k.pipe([[-.60,1.17,0],[-.60,1.29,0],[.40,1.29,0],[.40,1.17,0]],.027,"steel");
 k.pipe([[-.60,.47,0],[-.60,.28,0],[.33,.28,0]],.026,"steel");
 k.box(.31,.18,.28,.47,.25,-.28,"teal");k.console(.53,1.19,.25,.30);
}
function cipSkid(k:ProductionKit){
 k.base();
 for(const x of [-.45,.09]){
  for(const z of [-.13,.13])k.cyl(.034,.22,x,.23,z,"steel");
  k.cyl(.22,.68,x,.68,-.10,"steel");
  k.dome(.22,.095,x,1.02,-.10,"steel");k.dome(.22,.08,x,.34,-.10,"steel");
  k.cyl(.24,.045,x,1.04,-.10,"teal");k.cyl(.045,.15,x,1.15,-.10,"steel");
  k.box(.065,.30,.028,x,.68,.138,"graphite");
  k.box(.032,.21,.023,x,.68,.159,"bag");
 }
 k.pipe([[-.45,1.23,-.10],[-.45,1.36,-.10],[.09,1.36,-.10],[.09,1.23,-.10]],.027,"steel");
 k.pipe([[-.45,.34,-.10],[-.45,.26,.27],[.26,.26,.27],[.26,.46,.27]],.025,"steel");
 k.box(.28,.22,.33,.31,.31,.25,"teal");k.cyl(.10,.12,.31,.34,.45,"steel").rotation.x=Math.PI/2;
 k.box(.28,.69,.36,.61,.49,-.16,"ivory");k.console(.61,1.02,-.15,.29);
 k.drive(.31,.51,.25);
}
function fillLine(k:ProductionKit,aseptic:boolean){
 k.base(1.70,1.12);
 for(const x of [-.59,.59])for(const z of [-.35,.35])k.box(.11,.49,.11,x,.38,z,"steel");
 k.box(1.58,.12,.86,0,.64,0,"ivory");
 k.box(1.52,.07,.36,0,.76,.10,"graphite");
 for(const z of [-.11,.31])k.box(1.58,.045,.045,0,.84,z,"steel");
 for(const x of [-.57,-.34,-.11,.12,.35,.58]){
  k.cyl(.053,.15,x,.87,.10,"bag");k.cyl(.040,.035,x,.96,.10,"steel");
 }
 k.box(.59,.12,.52,-.14,1.23,.04,"teal");
 for(const x of [-.34,-.14,.06])k.cyl(.024,.23,x,1.06,.10,"steel");
 k.box(.075,.57,.075,-.45,1.01,-.20,"steel");
 k.box(.075,.57,.075,.22,1.01,-.20,"steel");
 k.pipe([[-.14,1.30,.04],[-.14,1.43,.04],[.46,1.43,.04],[.46,1.11,.04]],.023,"steel");
 k.cyl(.15,.26,.46,1.10,.04,"steel");
 k.console(.58,1.42,-.22,.30);
 if(aseptic){
  k.box(1.65,.095,.99,0,1.66,0,"teal");
  k.box(1.60,.78,.045,0,1.24,-.46,"ivory");
  for(const x of [-.79,.79]){
   k.box(.06,.79,.92,x,1.24,0,"ivory");
   k.box(.035,.76,.035,x*.94,1.24,.47,"steel");
  }
  k.box(1.46,.65,.035,0,1.23,.47,"glass");
  for(const x of [-.35,.18]){
   k.cyl(.105,.026,x,1.16,.495,"graphite").rotation.x=Math.PI/2;
   k.cyl(.066,.032,x,1.16,.518,"bag").rotation.x=Math.PI/2;
  }
 }else{
  k.box(.72,.08,.51,-.14,1.52,.04,"ivory");
  for(const x of [-.49,.21])k.box(.04,.40,.04,x,1.30,.29,"steel");
  k.box(.66,.34,.025,-.14,1.31,.30,"glass");
 }
}
export function createProductionAsset(id:ProductionAssetId,level=1):StarterAsset{
 const k=new ProductionKit(),n=Number.isFinite(level)?Math.max(1,Math.min(PRODUCTION_ASSETS[id].maxLevel,Math.floor(level))):1;
 switch(id){case "reattore-gmp":gmp(k,n);break;case "bioreattore":singleUse(k,n);break;case "isolatore":isolator(k);break;case "filtro":filterPress(k);break;case "cip":cipSkid(k);break;case "riempimento":fillLine(k,false);break;case "fill-sterile":fillLine(k,true);break;}
 return k.finish(id);
}
