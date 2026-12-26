import { qcBench } from "./qc.generated.ts";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ART_PALETTE, ART_MATERIALS } from "./direction.ts";
import { equipmentScreenTexture } from "./screenTexture.ts";

/** Presentation-only contract. +Y up, +Z front, floor-center pivot; units match campus tile 2.4.
 * Every returned instance owns its own geometry/materials; sharing is local to that instance.
 * The renderer must call dispose() or take ownership of its resources, not both.
 * No capacity, unlock, task, or placement decision is made here.
 */
export const STARTER_ASSETS = {
  reattore: {room:"pilot",name:"Reattore da banco",motif:"Vessel, motor, cabinet, screen",maxLevel:3},
  "filtro-pilota": {room:"pilot",name:"Filtro in linea",motif:"Twin membrane cylinders, pump skid",maxLevel:1},
  cappa: {room:"pilot",name:"Cappa",motif:"Tall enclosure, sash and work surface",maxLevel:1},
  bilancia: {room:"qc",name:"Bilancia e pH",motif:"Scale pan, probe stand, sample rack",maxLevel:2},
  portacampioni: {room:"qc",name:"Portacampioni",motif:"Enamel trolley, twin trays, amber caps and beacon",maxLevel:1},
  hplc: {room:"qc",name:"HPLC",motif:"Stacked analyzer, autosampler, vials",maxLevel:3},
} as const;
export type StarterAssetId = keyof typeof STARTER_ASSETS;
export type AssetActivity = "idle" | "working" | "offline";
export type StarterAsset = {
  root: THREE.Group;
  /** Call with authoritative activity and presentation-only elapsed work seconds. */
  pose(activity: AssetActivity, elapsedWorkSeconds: number): void;
  dispose(): void;
};
export function hasStarterAsset(id:string): id is StarterAssetId {
  return Object.prototype.hasOwnProperty.call(STARTER_ASSETS,id);
}

type MaterialKey = "qcBench"|"ivory"|"teal"|"steel"|"dark"|"rubber"|"glass"|"ochre"|"qc"|"screen"|"display"|"lamp"|"sample";
const M = ART_PALETTE;

class Kit {
  root = new THREE.Group();
  materials = new Map<MaterialKey,THREE.MeshStandardMaterial>();
  geometries = new Map<string,THREE.BufferGeometry>();
  rotor: THREE.Group | null = null;
  lamp?: THREE.MeshStandardMaterial;
  screen?: THREE.MeshStandardMaterial;
  mat(k:MaterialKey):THREE.MeshStandardMaterial {
    const cached=this.materials.get(k); if(cached)return cached;
    const props: Record<MaterialKey,THREE.MeshStandardMaterialParameters> = {
      qcBench:{vertexColors:true,roughness:.52},
      ivory:{color:"#F4F0E5",roughness:.56,metalness:0},
      teal:{color:"#228E85",roughness:.38,metalness:.16},
      steel:{color:"#C2D3D6",roughness:.30,metalness:.62},
      dark:{color:"#284044",roughness:.52,metalness:.16},
      rubber:ART_MATERIALS.rubber,
      glass:{color:"#C6EEF0",roughness:.12,metalness:.14,transparent:true,opacity:.48,depthWrite:false},
      ochre:{color:"#E2B24C",roughness:.40,metalness:.24},
      qc:{color:"#5E84C2",roughness:.42,metalness:.16},
      screen:{color:"#1C3A40",roughness:.30,metalness:.08},
      display:{color:"#76F0DC",roughness:.20,metalness:.08,emissive:"#28C4AA",emissiveIntensity:.20},
      lamp:{color:"#8DA49B",roughness:.28,metalness:.10,emissive:"#000000",emissiveIntensity:0},
      sample:{color:"#F2B644",roughness:.22,metalness:.08,emissive:"#7A4C0E",emissiveIntensity:.14},
    };
    const mat=new THREE.MeshStandardMaterial({emissiveIntensity:0,...props[k]});
    if(k==="display"){
      const tex=equipmentScreenTexture();
      if(tex){mat.map=tex;mat.emissiveMap=tex;}
    }
    this.materials.set(k,mat);return mat;
  }
  geom(key:string,create:()=>THREE.BufferGeometry) {
    let g=this.geometries.get(key); if(!g){g=create();this.geometries.set(key,g);}return g;
  }
  mesh(parent:THREE.Object3D,g:THREE.BufferGeometry,k:MaterialKey,x:number,y:number,z:number){
    const m=new THREE.Mesh(g,this.mat(k));m.position.set(x,y,z);
    m.castShadow=k!=="glass";m.receiveShadow=true;parent.add(m);return m;
  }
  box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,k:MaterialKey,bevel=.025){
    const r=Math.min(bevel,w*.22,h*.22,d*.22);
    return this.mesh(parent,this.geom("b:"+[w,h,d,r].join(","),()=>new RoundedBoxGeometry(w,h,d,2,r)),k,x,y,z);
  }
  cyl(parent:THREE.Object3D,r:number,h:number,x:number,y:number,z:number,k:MaterialKey,r2=r){
    return this.mesh(parent,this.geom("c:"+[r,r2,h].join(","),()=>new THREE.CylinderGeometry(r2,r,h,16,1)),k,x,y,z);
  }
  ring(parent:THREE.Object3D,r:number,t:number,x:number,y:number,z:number,k:MaterialKey){
    const m=this.mesh(parent,this.geom("r:"+[r,t].join(","),()=>new THREE.TorusGeometry(r,t,6,20)),k,x,y,z);
    m.rotation.x=Math.PI/2;return m;
  }
  rod(parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,k:MaterialKey){
    const delta=b.clone().sub(a);
    const center=a.clone().add(b).multiplyScalar(.5);
    const m=this.cyl(parent,r,delta.length(),center.x,center.y,center.z,k);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
  }
  pipe(parent:THREE.Object3D,points:readonly (readonly [number,number,number])[],r:number,k:MaterialKey){
    for(let i=1;i<points.length;i++){
      const a=new THREE.Vector3(...points[i-1]!),b=new THREE.Vector3(...points[i]!);
      this.rod(parent,a,b,r,k);
      if(i<points.length-1)this.mesh(parent,this.geom("joint:"+r,()=>new THREE.SphereGeometry(r,10,8)),k,b.x,b.y,b.z);
    }
  }
  assayBench(analyzer=false){
    const geometry=this.geom("qc-bench",()=>{
      const geom=new THREE.BufferGeometry();
      const colors=qcBench.palette.map(hex=>new THREE.Color("#"+hex));
      const xyz=new Float32Array(qcBench.index.length*3);
      const rgb=new Float32Array(xyz.length);
      qcBench.index.forEach((v,i)=>{
        for(let j=0;j<3;j++)xyz[i*3+j]=qcBench.xyz[v*3+j]!/1000;
        colors[qcBench.paint[Math.floor(i/3)]!]!.toArray(rgb,i*3);
      });
      geom.setAttribute("position",new THREE.BufferAttribute(xyz,3));
      geom.setAttribute("color",new THREE.BufferAttribute(rgb,3));
      geom.computeVertexNormals();
      return geom;
    });
    const base=this.mesh(this.root,geometry,"qcBench",0,0,0);
    // Keep the original bounds and mirror the pedestal under the analyzer.
    if(analyzer)base.scale.set(-1.65/1.6,1,1.03/1.02);
  }
  bench(w=1.58,d=1.02){
    const p=this.root;
    for(const x of [-w/2+.11,w/2-.11])for(const z of [-d/2+.11,d/2-.11]){
      this.box(p,.09,.49,.09,x,.27,z,"steel");
      this.box(p,.14,.07,.14,x,.035,z,"rubber");
    }
    this.box(p,w,.09,d,0,.565,0,"ivory");
    this.box(p,w-.08,.055,d-.07,0,.495,0,"teal");
    this.box(p,w-.19,.06,.07,0,.18,-d/2+.13,"steel");
  }
  cabinet(x:number,w:number,z=0){
    const p=this.root;
    this.box(p,w,.43,.69,x,.265,z,"ivory");
    this.box(p,w-.06,.18,.035,x,.35,z+.356,"teal");
    this.box(p,w-.06,.17,.035,x,.145,z+.356,"ivory");
    for(const y of [.35,.145])this.box(p,.17,.035,.045,x,y,z+.395,"steel");
  }
  console(parent:THREE.Object3D,x:number,y:number,z:number,w=.33,h=.24){
    this.box(parent,w,h,.14,x,y,z,"dark");
    this.box(parent,w-.045,h-.06,.025,x,y+.015,z+.078,"display",.012);
    this.screen=this.mat("display");
    for(let i=0;i<3;i++)this.box(parent,.04,.019,.027,x-w*.28+i*w*.28,y-h*.33,z+.083,"ivory",.005);
  }
  status(parent:THREE.Object3D,x:number,y:number,z:number){
    this.box(parent,.105,.105,.045,x,y,z,"dark",.015);
    this.mesh(parent,this.geom("lamp",()=>new THREE.SphereGeometry(.041,10,8)),"lamp",x,y,z+.024);
    this.lamp=this.mat("lamp");
  }
  vial(parent:THREE.Object3D,x:number,y:number,z:number,h=.16){
    this.cyl(parent,.047,h,x,y+h/2,z,"glass");
    this.cyl(parent,.046,h*.45,x,y+h*.225,z,"sample");
    this.cyl(parent,.054,.035,x,y+h+.014,z,"teal");
  }
  finish(id:StarterAssetId):StarterAsset {
    this.root.name="aurelia-art:"+id;
    const root=this.root, rotor=this.rotor, lamp=this.lamp, screen=this.screen??this.materials.get("display");
    const materials=this.materials, geometries=this.geometries;
    let disposed=false;
    const pose=(activity:AssetActivity,t:number)=>{
      if(disposed)return;
      if(lamp){
        const pulse=.78+.18*Math.sin((Number.isFinite(t)?t:0)*4.5);
        lamp.color.set(activity==="working"?"#3BE8A8":activity==="offline"?M.danger:"#8DA49B");
        lamp.emissive.set(activity==="working"?"#24C488":activity==="offline"?"#9E2A22":"#000000");
        lamp.emissiveIntensity=activity==="working"?pulse:activity==="offline"?.30:0;
      }
      if(screen){
        screen.color.set(activity==="working"?"#82F8E6":activity==="offline"?"#3A4E52":"#6AD8C6");
        screen.emissive.set(activity==="working"?"#2EDAC0":activity==="offline"?"#000000":"#209E8C");
        screen.emissiveIntensity=activity==="working"?.38:activity==="idle"?.18:0;
      }
      if(rotor&&activity==="working"&&Number.isFinite(t))rotor.rotation.y=t*3.4;
    };
    pose("idle",0);
    return {root,pose,dispose(){
      if(disposed)return;disposed=true;root.removeFromParent();
      for(const g of geometries.values())g.dispose();
      for(const m of materials.values())m.dispose();
      root.clear();geometries.clear();materials.clear();
    }};
  }
}
function reactor(k:Kit,level:number){
  const p=k.root;k.bench();k.cabinet(.47,.48);
  const x=-.23,r=.245+(level-1)*.025,y=.64,bodyH=.55+(level-1)*.11;
  k.box(p,.75,.065,.63,x,y,0,"dark");
  for(const a of [-1,1])k.box(p,.075,.16,.075,x+a*r,y+.10,0,"steel");
  k.cyl(p,r,bodyH,x,y+.16+bodyH/2,0,"steel");
  k.cyl(p,r+.035,.075,x,y+.16,0,"dark");
  k.cyl(p,r+.045,.075,x,y+.16+bodyH,0,"steel");
  for(const h of [.30,.73])k.ring(p,r+.01,.018,x,y+.16+bodyH*h,0,"dark");
  for(let i=0;i<8;i++){const a=i*Math.PI/4;k.cyl(p,.028,.034,x+Math.cos(a)*r,y+.218+bodyH,Math.sin(a)*r,"steel");}
  const top=y+.22+bodyH;
  k.cyl(p,.10,.17,x,top+.085,0,"teal");
  k.cyl(p,.065,.045,x,top+.19,0,"steel");
  const rotor=new THREE.Group();rotor.position.set(x,top+.23,0);p.add(rotor);k.rotor=rotor;
  k.box(rotor,.26,.042,.055,0,0,0,"teal");
  k.cyl(rotor,.044,.055,0,0,0,"steel");
  // Gauge on the visible front, no real-world process diagram.
  k.box(p,.11,bodyH*.72,.055,x+.105,y+.16+bodyH*.49,r+.018,"dark");
  k.box(p,.055,bodyH*.55,.025,x+.105,y+.16+bodyH*.49,r+.052,"sample");
  k.pipe(p,[[x+r*.75,top,.06],[.24,top,.06],[.24,.81,.06],[.41,.81,.06]],.034,"steel");
  k.box(p,.38,.35,.40,.48,.80,-.04,"ivory");
  k.console(p,.48,.87,.19,.32,.23);
  k.status(p,.60,.69,.19);
  if(level>1)k.cyl(p,.067,.53,-.65,.91,-.22,"teal");
  if(level>2)k.box(p,.16,.25,.24,.63,.77,-.27,"qc");
}
function filter(k:Kit){
  const p=k.root;k.bench(1.48,.96);k.cabinet(.34,.55);
  k.box(p,1.27,.09,.76,0,.645,0,"dark");
  for(const x of [-.38,-.04]){
    k.cyl(p,.126,.52,x,.94,-.08,"ivory");
    k.cyl(p,.15,.07,x,.71,-.08,"teal");
    k.cyl(p,.15,.07,x,1.20,-.08,"teal");
    k.box(p,.07,.30,.028,x,.94,.06,"qc");
  }
  k.pipe(p,[[-.38,1.24,-.08],[-.38,1.34,-.08],[-.04,1.34,-.08],[-.04,1.24,-.08]],.035,"steel");
  k.pipe(p,[[-.04,.71,-.08],[-.04,.72,.24],[.31,.72,.24]],.035,"steel");
  k.box(p,.43,.23,.38,.36,.78,-.04,"teal");
  k.cyl(p,.10,.17,.36,.79,.19,"steel").rotation.x=Math.PI/2;
  k.console(p,.39,1.04,-.01,.31,.20);k.status(p,.52,.78,.17);
}
function hood(k:Kit){
  const p=k.root;k.bench(1.64,1.08);k.cabinet(-.43,.57);k.cabinet(.43,.57);
  k.box(p,1.60,.08,.98,0,.65,0,"dark");
  k.box(p,1.52,1.02,.09,0,1.17,-.46,"ivory");
  for(const x of [-.75,.75]){
    k.box(p,.09,1.04,.94,x,1.17,0,"ivory");
    k.box(p,.045,.89,.06,x*.93,1.12,.47,"teal");
  }
  k.box(p,1.63,.24,1.02,0,1.77,0,"teal");
  k.box(p,1.31,.27,.045,0,1.48,.47,"glass");
  k.box(p,1.36,.06,.07,0,1.34,.49,"steel");
  k.box(p,.42,.12,.04,.43,1.77,.53,"dark");
  k.status(p,.57,1.77,.56);
  k.vial(p,-.37,.70,-.06,.22);k.vial(p,-.20,.70,-.16,.16);
  k.box(p,.29,.035,.25,.30,.72,.03,"steel");
}
function balance(k:Kit,level:number){
  const p=k.root;k.assayBench();
  k.box(p,.56,.15,.49,-.40,.69,.10,"qc");
  k.box(p,.42,.06,.33,-.40,.795,.03,"steel");
  k.cyl(p,.118,.026,-.40,.84,.03,"steel");
  k.cyl(p,.079,.12,-.40,.91,.03,"glass");
  k.cyl(p,.070,.045,-.40,.88,.03,"sample");
  k.box(p,.24,.045,.029,-.40,.72,.36,"display");k.screen=k.mat("display");
  k.box(p,.39,.18,.36,.19,.70,.19,"ivory");
  k.console(p,.19,.77,.37,.31,.13);
  k.cyl(p,.035,.56,.50,.92,-.23,"steel");
  k.box(p,.36,.04,.045,.34,1.13,-.23,"steel");
  k.cyl(p,.022,.28,.19,.99,-.23,"dark");
  k.cyl(p,.074,.14,.19,.71,-.23,"glass");
  k.box(p,.27,.06,.22,.52,.66,.28,"qc");
  for(let i=0;i<3;i++)k.vial(p,.43+i*.09,.69,.28,.12);
  k.status(p,.33,.70,.38);
  if(level>=2)k.box(p,.36,.17,.30,-.46,.72,-.34,"teal");
}
function sampleTrolley(k:Kit){
  const p=k.root;
  for(const x of [-.5,.5])for(const z of [-.29,.29]){
    k.cyl(p,.093,.075,x,.095,z,"rubber").rotation.x=Math.PI/2;
    k.cyl(p,.04,.081,x,.095,z,"steel").rotation.x=Math.PI/2;
    k.cyl(p,.036,.69,x,.50,z,"steel");
  }
  for(const y of [.24,.83]){
    k.box(p,1.22,.095,.8,0,y,0,"teal");
    k.box(p,1.14,.055,.73,0,y+.045,0,"ivory");
  }
  // Two under-shelf bins with recessed pulls, and a raised loop handle.
  for(const x of [-.25,.25]){
    k.box(p,.448,.275,.58,x,.46,0,"qc");
    k.box(p,.23,.055,.61,x,.52,0,"dark");
    k.box(p,.14,.026,.625,x,.52,0,"ivory");
  }
  k.pipe(p,[[.5,.82,-.29],[.66,1.17,-.29],[.66,1.17,.29],[.5,.82,.29]],.036,"steel");
  k.cyl(p,.048,.42,.66,1.17,0,"teal").rotation.x=Math.PI/2;
  for(const z of [-.145,.145]){
    k.box(p,.85,.11,.235,-.07,.965,z,z<0?"ochre":"qc");
    for(let i=0;i<5;i++){
      const x=-.39+i*.16;
      k.cyl(p,.054,.21,x,1.111,z,"ivory");
      k.cyl(p,.056,.073,x,1.113,z,"sample");
      k.cyl(p,.065,.061,x,1.236,z,z<0?"teal":"ochre");
    }
  }
  k.box(p,.24,.155,.14,-.38,.805,.38,"dark");
  k.status(p,-.38,.805,.454);
  // A second lamp faces the opposite aisle.
  k.box(p,.34,.08,.026,0,.82,-.409,"lamp");
}
function hplc(k:Kit,level:number){
  const p=k.root;k.assayBench(true);
  const x=-.25;
  for(let i=0;i<3;i++){
    const y=.76+i*.24;
    k.box(p,.82,.22,.66,x,y,-.09,"ivory");
    k.box(p,.69,.15,.045,x,y,.26,"qc");
    k.box(p,.34,.09,.025,x-.12,y,.292,"dark");
    k.box(p,.22,.045,.025,x-.12,y,.308,"display");
    k.box(p,.09,.11,.025,x+.26,y,.294,"steel");
    for(let j=0;j<3;j++)k.box(p,.036,.015,.022,x-.24+j*.05,y-.05,.31,"ivory",.005);
  }
  k.box(p,.86,.06,.71,x,1.39,-.09,"dark");
  for(let j=0;j<3;j++)k.vial(p,x-.22+j*.22,1.42,-.12,.20);
  k.box(p,.49,.28,.45,.43,.77,.11,"qc");
  k.box(p,.41,.13,.025,.43,.80,.35,"glass");
  k.box(p,.36,.055,.20,.43,.93,.12,"dark");
  for(let i=0;i<4;i++)k.vial(p,.29+i*.09,.96,.12,.12);
  k.status(p,.59,.70,.36);
  if(level>1)k.console(p,.46,1.20,-.14,.36,.25);
  if(level>2)k.box(p,.32,.30,.29,.53,.78,-.34,"teal");
}
export function createStarterAsset(id:StarterAssetId,level=1):StarterAsset{
  const k=new Kit();
  const max=STARTER_ASSETS[id].maxLevel;
  const n=Number.isFinite(level)?Math.min(max,Math.max(1,Math.floor(level))):1;
  switch(id){
    case "reattore":reactor(k,n);break;
    case "filtro-pilota":filter(k);break;
    case "cappa":hood(k);break;
    case "bilancia":balance(k,n);break;
    case "portacampioni":sampleTrolley(k);break;
    case "hplc":hplc(k,n);break;
  }
  return k.finish(id);
}

/** Snapshot coverage is honest: old renderer remains the fallback for all other IDs. */
export function auditStarterCoverage(catalog:readonly {id:string;room:string}[]){
  const catalogIds=new Set(catalog.map(x=>x.id));
  const prototypes=catalog.filter(x=>hasStarterAsset(x.id)).map(x=>x.id);
  return {catalogCount:catalog.length,prototypeIds:prototypes,
    remainingIds:catalog.filter(x=>!hasStarterAsset(x.id)).map(x=>x.id),
    orphanIds:Object.keys(STARTER_ASSETS).filter(id=>!catalogIds.has(id)),
    wrongRoomIds:catalog.filter(x=>hasStarterAsset(x.id)&&STARTER_ASSETS[x.id].room!==x.room).map(x=>x.id)};
}
