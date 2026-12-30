import * as benches from "./firstBenches.generated.ts";
import { pilotInlays } from "./pilotInlays.generated.ts";
import { atelierGeometry, type PaintedMesh } from "./atelierGeometry.ts";
import * as fittings from "./starterFittings.generated.ts";
import { qcBench } from "./qc.generated.ts";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ART_PALETTE, ART_MATERIALS } from "./direction.ts";
import { finishInstrument, type StopReason } from "./equipmentFinish.ts";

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
  pose(activity: AssetActivity, elapsedWorkSeconds: number, stop?: StopReason): void;
  dispose(): void;
};
export function hasStarterAsset(id:string): id is StarterAssetId {
  return Object.prototype.hasOwnProperty.call(STARTER_ASSETS,id);
}

type MaterialKey = "qcBench"|"ivory"|"teal"|"steel"|"dark"|"rubber"|"glass"|"ochre"|"qc"|"screen"|"display"|"lamp"|"sample";
const M = ART_PALETTE;

// The fixed accessories ride in the existing inlay draw. The rest are baked
// into the moving enamel, so a stopped carriage never leaves a handle behind.
const fixed: Record<StarterAssetId,PaintedMesh> = {
  reattore:fittings.reactorDial, "filtro-pilota":fittings.filterValves,
  cappa:fittings.canopy, bilancia:fittings.scaleDial,
  portacampioni:fittings.dispatchPocket, hplc:fittings.bottles,
};
const moving: Partial<Record<keyof typeof benches,PaintedMesh>> = {
  impeller:fittings.rotorVanes, manifold:fittings.pointer, sash:fittings.sashTrim,
  probe:fittings.probeGrip, bin:fittings.drawerGrips, sampler:fittings.rackGuides,
};

function fitted(base:PaintedMesh,detail?:PaintedMesh){
  if(!detail)return atelierGeometry(base);
  const offset=base.xyz.length/3, colors=base.palette.length;
  return atelierGeometry({
    xyz:base.xyz.concat(detail.xyz),
    index:base.index.concat(detail.index.map(i=>i+offset)),
    palette:base.palette.concat(detail.palette),
    paint:base.paint.concat(detail.paint.map(i=>i+colors)),
  });
}

class Kit {
  root = new THREE.Group();
  materials = new Map<MaterialKey,THREE.MeshStandardMaterial>();
  geometries = new Map<string,THREE.BufferGeometry>();
  rotor: THREE.Group | null = null;
  slider?: THREE.Group;
  lamp?: THREE.MeshStandardMaterial;
  screen?: THREE.MeshStandardMaterial;
  mat(k:MaterialKey):THREE.MeshStandardMaterial {
    const cached=this.materials.get(k); if(cached)return cached;
    const props: Record<MaterialKey,THREE.MeshStandardMaterialParameters> = {
      qcBench:{vertexColors:true,roughness:.41,metalness:.09},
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
    // Keep the full bevel on large housings. On small keys, lamp bezels
    // and feet one chamfer catches the light at a fraction of the cost.
    const steps=Math.min(w,h,d)<=.07?1:2;
    return this.mesh(parent,this.geom("b:"+[w,h,d,r].join(","),()=>new RoundedBoxGeometry(w,h,d,steps,r)),k,x,y,z);
  }
  cyl(parent:THREE.Object3D,r:number,h:number,x:number,y:number,z:number,k:MaterialKey,r2=r){
    return this.mesh(parent,this.geom("c:"+[r,r2,h].join(","),()=>new THREE.CylinderGeometry(r2,r,h,Math.max(r,r2)<.075?12:16,1)),k,x,y,z);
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
  enamel(name:keyof typeof benches,parent:THREE.Object3D=this.root){
    const geometry=this.geom(name,()=>fitted(benches[name],moving[name]));
    const body=this.mesh(parent,geometry,"qcBench",0,0,0);
    body.name="starter-"+name;
    return body;
  }
  slide(name:keyof typeof benches,delta:[number,number,number]){
    const g=new THREE.Group();
    g.name="starter-"+name;
    g.userData.slide={origin:[0,0,0],delta};
    this.root.add(g);
    this.slider=g;
    this.enamel(name,g).name=name+"-enamel";
    return g;
  }
  assayBench(analyzer=false){
    const geometry=this.geom("qc-bench",()=>atelierGeometry(qcBench));
    const base=this.mesh(this.root,geometry,"qcBench",0,0,0);
    // Keep the original bounds and mirror the pedestal under the analyzer.
    const drawers=this.enamel("assayCase");
    if(analyzer){
      base.scale.set(-1.65/1.6,1,1.03/1.02);
      drawers.scale.copy(base.scale);
    }
    this.backlight(-.12,.496,-.492);
  }
  bench(w=1.58,d=1.02){
    this.enamel("pilotCase").scale.set(w/1.58,1,d/1.02);
    for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*(w/2-.155),z=end*(d/2-.152);
      this.box(this.root,.153,.079,.153,x,.0395,z,"rubber");
      this.box(this.root,.151,.032,.151,x,.065,z,"steel");
    }
    this.backlight(0,.485,-d/2+.011);
  }
  backlight(x:number,y:number,z:number){
    this.box(this.root,.313,.054,.021,x,y,z,"lamp",.009).name="starter-rear-signal";
    this.lamp=this.mat("lamp");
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
    const root=this.root, rotor=this.rotor, slider=this.slider, lamp=this.lamp, screen=this.screen??this.materials.get("display");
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
      if(activity==="working"&&Number.isFinite(t)){
        if(rotor)rotor.rotation.y=t*3.4;
        if(slider){
          // A short settle at either end of the guide. Keep the same period
          // and exact stroke for work contacts and swept placement bounds.
          const travel=.5-.5*Math.cos(t*2.9);
          slider.position.fromArray(slider.userData.slide.delta).multiplyScalar(travel*travel*(3-2*travel));
        }
      }
    };
    return finishInstrument({root,pose,dispose(){
      if(disposed)return;disposed=true;root.removeFromParent();
      for(const g of geometries.values())g.dispose();
      for(const m of materials.values())m.dispose();
      root.clear();geometries.clear();materials.clear();
    }},id,materials.get("qcBench"),lamp,screen);
  }
}
function reactor(k:Kit,level:number){
  const p=k.root;k.bench();k.enamel("mixerStand");
  const x=-.23,r=.245+(level-1)*.025,y=.64,bodyH=.55+(level-1)*.11;
  k.cyl(p,r+.035,.075,x,y+.16,0,"dark");
  k.cyl(p,r+.045,.075,x,y+.16+bodyH,0,"steel");
  for(const h of [.30,.73])k.ring(p,r+.01,.018,x,y+.16+bodyH*h,0,"dark");
  for(let i=0;i<8;i++){const a=i*Math.PI/4;k.cyl(p,.028,.034,x+Math.cos(a)*r,y+.218+bodyH,Math.sin(a)*r,"steel");}
  const top=y+.22+bodyH;
  k.cyl(p,.119,.17,x,top+.085,0,"teal");
  k.cyl(p,.108,.045,x,top+.19,0,"steel");
  const rotor=new THREE.Group();rotor.position.set(x,top+.23,0);p.add(rotor);k.rotor=rotor;
  rotor.name="starter-impeller";k.enamel("impeller",rotor).name="rotor-enamel";
  k.cyl(rotor,.044,.055,0,0,0,"ochre");
  k.box(p,.11,bodyH*.72,.055,x+.105,y+.16+bodyH*.49,r+.018,"dark");
  k.box(p,.055,bodyH*.55,.025,x+.105,y+.16+bodyH*.49,r+.052,"sample");
  k.pipe(p,[[x+r*.75,top,.06],[.24,top,.06],[.24,1.05,.06]],.038,"steel");
  k.box(p,.339,.173,.027,.449,.925,.375,"display");
  k.status(p,.58,.712,.318);
  if(level>1){
    k.cyl(p,.083,.614,-.65,.917,-.19,"teal");
    for(const h of [.724,1.15])k.cyl(p,.094,.052,-.65,h,-.19,"ochre");
  }
  if(level>2){
    k.cyl(p,.096,.313,.567,1.258,-.206,"teal");
    k.cyl(p,.103,.057,.567,1.421,-.206,"ochre");
  }
}
function filter(k:Kit){
  const p=k.root;k.bench(1.48,.96);k.enamel("filterStand");
  k.pipe(p,[[-.38,1.24,-.08],[-.38,1.34,-.08],[-.04,1.34,-.08],[-.04,1.24,-.08]],.035,"steel");
  k.pipe(p,[[-.04,.71,-.08],[-.04,.72,.24],[.31,.72,.24]],.035,"steel");
  k.box(p,.359,.127,.025,.37,1.109,.232,"display");
  k.slide("manifold",[.53,0,0]);
  k.status(p,.533,.835,.215);
}
function hood(k:Kit){
  const p=k.root;k.bench(1.64,1.08);k.enamel("hoodBody");
  const sash=k.slide("sash",[0,-.31,0]);
  k.box(sash,1.31,.392,.032,0,1.438,.452,"glass");
  k.status(p,.57,1.77,.56);
  k.vial(p,-.37,.742,-.06,.22);k.vial(p,-.20,.742,-.16,.16);
  k.vial(p,-.46,.742,-.17,.142);
}
function balance(k:Kit,level:number){
  const p=k.root;k.assayBench();k.enamel("balanceStand");
  k.cyl(p,.138,.034,-.40,.823,.03,"steel");
  k.cyl(p,.079,.123,-.40,.901,.03,"glass");
  k.cyl(p,.070,.045,-.40,.865,.03,"sample");
  k.box(p,.315,.063,.029,-.412,.705,.412,"display");
  k.box(p,.246,.076,.022,.224,.802,.388,"display");
  k.cyl(p,.088,.128,.19,.875,-.23,"glass");
  k.cyl(p,.083,.045,.19,.834,-.23,"sample");
  k.slide("probe",[0,-.076,0]);
  for(let i=0;i<2;i++)k.vial(p,.48+i*.117,.91,.20,.108);
  k.status(p,.573,.787,.366);
  if(level>1)k.enamel("calibrator");
}
function sampleTrolley(k:Kit){
  const p=k.root;k.enamel("trolley");
  for(const x of [-.5,.5])for(const z of [-.29,.29]){
    k.cyl(p,.093,.119,x,.095,z,"rubber").rotation.x=Math.PI/2;
    k.cyl(p,.057,.132,x,.095,z,"steel").rotation.x=Math.PI/2;
    k.cyl(p,.027,.14,x,.095,z,"qc").rotation.x=Math.PI/2;
  }
  k.pipe(p,[[.5,.82,-.29],[.66,1.17,-.29],[.66,1.17,.29],[.5,.82,.29]],.036,"steel");
  k.cyl(p,.048,.42,.66,1.17,0,"qc").rotation.x=Math.PI/2;
  for(const z of [-.145,.145])for(let i=0;i<5;i++){
    const x=-.39+i*.16;
    k.cyl(p,.058,.21,x,1.111,z,"ivory");
    k.cyl(p,.059,.073,x,1.113,z,"sample");
    k.cyl(p,.065,.061,x,1.236,z,z<0?"qc":"ochre");
  }
  k.slide("bin",[0,0,.151]);
  k.status(p,-.38,.805,.454);
  k.backlight(.119,.833,-.4115);
}
function hplc(k:Kit,level:number){
  const p=k.root;k.assayBench(true);k.enamel("analyzer");
  for(let i=0;i<3;i++){
    const y=.76+i*.24;
    k.box(p,.296,.073,.018,-.379,y+.01,.335,"display");
    for(let j=0;j<3;j++)k.box(p,.04,.013,.022,-.451+j*.07,y-.041,.335,"ivory",.005);
    k.cyl(p,.054,.035,-.47+i*.22,1.634,-.12,"teal");
  }
  k.box(p,.323,.089,.024,.4,.79,.394,"glass");
  const tray=k.slide("sampler",[0,0,.144]);
  for(let i=0;i<4;i++)k.vial(tray,.283+i*.11,1.153,.163,.12);
  k.status(p,.619,.78,.39);
  if(level>1){
    k.enamel("consoleCase");
    k.box(p,.322,.154,.027,.46,1.272,-.073,"display");
  }
  if(level>2)k.enamel("analyzerTower");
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
  const model=id==="reattore" ? pilotInlays[(["reattore1","reattore2","reattore3"] as const)[n-1]!] : pilotInlays[id];
  k.mesh(k.root,k.geom("atelier",()=>fitted(model,fixed[id])),"qcBench",0,0,0).name="atelier-"+id;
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
