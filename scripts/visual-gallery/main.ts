import * as THREE from "three";
import {createStaffRig,poseStaffRig} from "../../src/tycoon/art/staffRig.ts";
import {staffMotionStyle} from "../../src/tycoon/art/staffLocomotion.ts";
import type {Trait} from "../../src/tycoon/model.ts";
import type {StaffAttire} from "../../src/tycoon/art/staffAttire.ts";
import {staffIdentity,HAIR_STYLES} from "../../src/tycoon/art/staffIdentity.ts";
import {CAMPUS_OUTFITS} from "../../src/tycoon/art/staffWardrobe.ts";
import type {Role} from "../../src/tycoon/model.ts";
import { STARTER_ASSETS, createStarterAsset, type StarterAssetId, type AssetActivity } from "../../src/tycoon/art/starterAssets.ts";

import { PRODUCTION_ASSETS, createProductionAsset, type ProductionAssetId } from "../../src/tycoon/art/productionAssets.ts";
import { createSampleRoom, type SampleRoomKind } from "../../src/tycoon/art/sampleRooms.ts";
import { createStarterInterior, type InteriorKind } from "../../src/tycoon/art/starterInteriors.ts";

const gallery=document.querySelector<HTMLElement>("#gallery")!;
type View={renderer:THREE.WebGLRenderer;scene:THREE.Scene;camera:THREE.OrthographicCamera;asset:ReturnType<typeof createStarterAsset>;host:HTMLElement;draw:()=>void};
const views:View[]=[];
let state:AssetActivity="idle",angle=0,portrait=false,overview=false,motionPhase=0;
const furnitureLabels:Record<InteriorKind,{name:string;motif:string}>={hq:{name:"Reception",motif:"Legno, documenti e monitor"},warehouse:{name:"Scaffalatura",motif:"Ripiani industriali e contenitori"},pilot:{name:"Bancone pilota",motif:"Superfici lavabili e accessori"},qc:{name:"Bancone QC",motif:"Portacampioni e materiali analitici"}};
const family=new URLSearchParams(location.search).get("family");
const analyticalRooms=new Set(["verification","qc","discovery","stability","preclinical","proto","devstudio"]);
const productionRooms=new Set(["pilot","plant","sterile"]);
const packagingIds=new Set(["blister","astuccio","serial","hvac","hvacb"]);
const clinicalIds=new Set(["sintetizzatore","toss","freezer-campioni","monitor-1","letti","monitor-2"]);
const officeIds=new Set(["agenda","tavolo-negoziale","terminale-accordi","colloqui","candidature","espresso","banco-rapido","banco-qualifiche","postazione-tutor","banco-coppie","scrivania","sala","dossier","brevetti-desk","registro"]);
const supportIds=new Set(["armadietti","badge","gabbia","baia","gdp"]);
const accessoryIds=new Set(["transpallet","accettazione","allarme","ipc","vestizione","archivio-stab","banco"]);
const clinicalAccessoryIds=new Set(["pharmacy","unitdose","biostat","pv","imp","tmf"]);
const logisticsRooms=new Set(["warehouse","cold","power","water","workshop","energycenter"]);
const staffLabels:Record<Role,string>={operator:"Operatore GMP",scientist:"Scienziato",qa:"Analista qualità",clinical:"Clinico",regulatory:"Regolatorio",commercial:"Commerciale"};
const castNames=["Marco Riva","Elena Conti","Davide Greco","Noor Sala","Giulia Costa","Marta Marini","Sara Gallo","Pietro Leone"];
const cast=HAIR_STYLES.map((hair,i)=>{
 const name=castNames[i]!;
 const ids=Array.from({length:256},(_,j)=>"gallery-cast-"+i+"-"+j);
 const staffId=ids.find(id=>staffIdentity(id,name).hair===hair)??ids[0]!;
 return {id:"cast-"+i,staffId,staffName:name,staffRole:"scientist" as Role,attire:"campus" as StaffAttire,kind:null,interior:null,assetId:null,productionId:null,name,motif:"Stessa professione · identità individuale",room:"hq" as const,maxLevel:1};
});
const outfits=CAMPUS_OUTFITS.map((outfit,i)=>{const staffName=castNames[i]!;const staffId=Array.from({length:256},(_,j)=>"gallery-outfit-"+i+"-"+j).find(id=>staffIdentity(id,staffName).wardrobe===i)!;return {id:"outfit-"+outfit,staffId,staffName,staffRole:"scientist" as Role,attire:"campus" as StaffAttire,kind:null,interior:null,assetId:null,productionId:null,name:["Camicia","Polo","Maglione","Giacca"][i]!,motif:"Guardaroba campus · modello reale",room:"hq" as const,maxLevel:1};});
const motionTraits:Trait[]=["preciso","svelto","curioso","calmo","chiaro","negoziatore"];
const motionEntries=motionTraits.map(trait=>({id:"motion-"+trait,staffId:"gallery-motion-same",staffName:"Giulia Riva",staffRole:"scientist" as Role,attire:"campus" as StaffAttire,trait,kind:null,interior:null,assetId:null,productionId:null,name:trait,motif:"Stessa persona · stile di movimento",room:"hq" as const,maxLevel:1}));
const entries=family==="motion"?motionEntries:family==="outfits"?outfits:family==="cast"?cast:family==="wardrobe"?(["campus","lab","gmp"] as StaffAttire[]).map(attire=>({id:"wardrobe-"+attire,staffRole:"operator" as Role,attire,kind:null,interior:null,assetId:null,productionId:null,name:attire==="campus"?"Divisa campus":attire==="lab"?"Divisa laboratorio":"Tuta GMP",motif:"Stesso operatore · cambio di abbigliamento",room:"hq" as const,maxLevel:1})):family==="staff"?(Object.keys(staffLabels) as Role[]).map(staffRole=>({id:"staff-"+staffRole,staffRole,kind:null,interior:null,assetId:null,productionId:null,name:staffLabels[staffRole],motif:"Personaggio articolato · identità e uniforme",room:"hq" as const,maxLevel:1})):family==="welfare"?(["angolo-lettura","poltrona","divano","caffe","tavolo-mensa","bancone-mensa","postazione-recupero","console-appuntamenti","tavolo-gioco","cabinato"] as const).map(id=>({id,kind:null,interior:null,assetId:null,productionId:id,...PRODUCTION_ASSETS[id],motif:"Arredo benessere · modello dedicato"})):family==="automation"||family==="production"||family==="analytical"||family==="logistics"||family==="packaging"||family==="clinical"||family==="office"||family==="support"||family==="accessories"||family==="clinical-support"?(Object.keys(PRODUCTION_ASSETS) as ProductionAssetId[]).filter(id=>family==="automation"?PRODUCTION_ASSETS[id].room==="automation":family==="accessories"?accessoryIds.has(id):family==="clinical-support"?clinicalAccessoryIds.has(id):family==="office"?officeIds.has(id):family==="support"?supportIds.has(id):family==="clinical"?clinicalIds.has(id):family==="packaging"?packagingIds.has(id):!packagingIds.has(id)&&!clinicalIds.has(id)&&!officeIds.has(id)&&!supportIds.has(id)&&!accessoryIds.has(id)&&!clinicalAccessoryIds.has(id)&&(family==="analytical"?analyticalRooms:family==="logistics"?logisticsRooms:productionRooms).has(PRODUCTION_ASSETS[id].room)).map(id=>({id,kind:null,interior:null,assetId:null,productionId:id,...PRODUCTION_ASSETS[id],motif:family==="automation"?"Automazione · modello dedicato":family==="accessories"?"Accessori tecnici · modello dedicato":family==="clinical-support"?"Supporto clinico · modello dedicato":family==="office"?"Arredi amministrativi · modello dedicato":family==="support"?"Servizi e movimentazione · modello dedicato":family==="clinical"?"Ricerca e clinica · modello dedicato":family==="analytical"?"Strumentazione analitica · modello dedicato":family==="logistics"?"Logistica e utilities · modello dedicato":family==="packaging"?"Confezionamento e controllo ambientale · modello dedicato":"Attrezzatura di produzione · modello dedicato"})):[
  ...(Object.keys(furnitureLabels) as InteriorKind[]).map(interior=>({id:"interior-"+interior,productionId:null,kind:null,interior,assetId:null,...furnitureLabels[interior],room:interior,maxLevel:1})),
  ...(["pilot","qc"] as SampleRoomKind[]).map(kind=>({id:"room-"+kind,productionId:null,kind,interior:null,assetId:null,name:kind==="pilot"?"Laboratorio pilota":"Controllo qualità",motif:"Stanza campione · pareti sezionabili",room:kind,maxLevel:1})),
  ...(Object.keys(STARTER_ASSETS) as StarterAssetId[]).map(id=>({id,productionId:null,kind:null,interior:null,assetId:id,...STARTER_ASSETS[id]}))
];
for(const meta of entries){
  const id=meta.id;
  const staffRole="staffRole" in meta?meta.staffRole:null;
  const attire="attire" in meta?meta.attire:undefined;
  const card=document.createElement("article");
  card.className=meta.kind?"asset room-sample":meta.interior?"asset interior-sample":"asset";card.dataset.asset=id;
  const host=document.createElement("div");host.className="viewer";
  const tag=document.createElement("span");tag.className="tag";tag.textContent=staffRole?"PERSONALE":({wellness:"CENTRO BENESSERE",arcade:"SALA GIOCHI",meeting:"SALA INCONTRI",lounge:"SALA RELAX",canteen:"MENSA",hq:"DIREZIONE",warehouse:"MAGAZZINO",pilot:"PILOTA",verification:"VERIFICHE",qc:"CONTROLLO QUALITÀ",plant:"PRODUZIONE GMP",sterile:"ASETTICO",discovery:"RICERCA",stability:"STABILITÀ",preclinical:"PRECLINICA",proto:"PROTOTIPI",devstudio:"SVILUPPO",cold:"CATENA DEL FREDDO",workshop:"OFFICINA",automation:"AUTOMAZIONE",energycenter:"RETE CAMPUS",power:"ENERGIA",water:"ACQUA",pack:"CONFEZIONAMENTO",phase1:"CLINICA I",phase23:"CLINICA II–III",gown:"SPOGLIATOIO",quarantine:"QUARANTENA",shipping:"SPEDIZIONI",regulatory:"REGOLATORIO"} as const)[meta.room];host.append(tag);
  const label=document.createElement("div");label.className="label";
  const title=document.createElement("div");const h=document.createElement("h2");h.textContent=meta.name;
  const desc=document.createElement("p");desc.textContent=meta.motif;title.append(h,desc);
  const lev=document.createElement("span");lev.className="level";lev.textContent=meta.maxLevel>1?"1–"+meta.maxLevel+" livelli":"1 livello";
  label.append(title,lev);card.append(host,label);gallery.append(card);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color("#D5E6DF");
  scene.add(new THREE.HemisphereLight("#FFFAF1","#91A8A0",2.0));
  const sun=new THREE.DirectionalLight("#FFF2DA",3.1);sun.position.set(3.2,5,4);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const shadowExtent=meta.kind?6:3;sun.shadow.camera.left=-shadowExtent;sun.shadow.camera.right=shadowExtent;sun.shadow.camera.top=shadowExtent;sun.shadow.camera.bottom=-shadowExtent;sun.shadow.normalBias=.018;
  scene.add(sun);
  const rim=new THREE.DirectionalLight("#CFE5E7",1.3);rim.position.set(-4,2,-3);scene.add(rim);
  const sample=meta.kind?createSampleRoom(meta.kind):null;
  const furniture=meta.interior?createStarterInterior({kind:meta.interior,width:7.2,depth:4.8,occupied:[]}):null;
  if(furniture){
    // Isolated turntable: normalize the preview pivot, not the live placement.
    const child=furniture.children[0]!;
    child.position.set(0,0,0);child.rotation.y=0;
  }
  const furnitureAsset=furniture?{root:furniture,pose(){},dispose(){
    const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
    furniture.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);if(!Array.isArray(o.material))ms.add(o.material);}});
    gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());furniture.removeFromParent();furniture.clear();
  }}:null;
  const staffId="staffId" in meta?meta.staffId:"gallery-"+staffRole;
  const staffName="staffName" in meta?meta.staffName:family==="wardrobe"?"Giulia Riva":"";
  const rig=staffRole?createStaffRig(staffRole,staffId,attire,staffName):null;
  if(rig){const identity=rig.root.userData.identity;card.dataset.identity=JSON.stringify(identity);card.dataset.rigVersion=String(rig.root.userData.rigVersion);card.dataset.outfit=String(rig.root.userData.outfit);if(family==="cast"){desc.textContent="Capelli: "+identity.hair+" · corporatura: "+identity.body;lev.textContent="R"+rig.root.userData.rigVersion;}}
  if(rig&&"trait" in meta){rig.motionStyle=staffMotionStyle(meta.trait,100,75);card.dataset.motionStyle=JSON.stringify(rig.motionStyle);}
  const staffAsset=rig?{root:rig.root,pose(activity:AssetActivity,t:number){if(family==="motion")poseStaffRig(rig,"walking",t,motionPhase);else poseStaffRig(rig,activity==="working"?"working":activity==="offline"?"waiting":"idle",t,1.4);},dispose(){const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();rig.root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);if(!Array.isArray(o.material))ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());rig.root.removeFromParent();}}:null;
  const asset=staffAsset??sample??furnitureAsset??(meta.productionId?createProductionAsset(meta.productionId,PRODUCTION_ASSETS[meta.productionId].maxLevel):createStarterAsset(meta.assetId!));scene.add(asset.root);
  const base=new THREE.Mesh(new THREE.BoxGeometry(2.12,.10,1.95),new THREE.MeshStandardMaterial({color:"#EDE5D2",roughness:.93}));
  base.position.y=-.052;base.receiveShadow=true;if(!sample)scene.add(base);else{base.geometry.dispose();base.material.dispose();}
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:"#D5E6DF",roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.105;ground.receiveShadow=true;scene.add(ground);
  const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,30);
  function draw(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    const aspect=w/h,half=rig?(overview?Math.max(h/48,1):portrait?Math.max(.34,.31/aspect):Math.max(.84,.72/aspect)):sample?Math.max(3.7,4.9/aspect):Math.max(1.48,1.42/aspect);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    const a=angle+(family==="cast"?Math.PI*.10:Math.PI*.22);if(sample){sample.setViewAngle(a);camera.position.set(Math.sin(a)*10,7.8,Math.cos(a)*10);camera.lookAt(0,.75,0);}else{camera.position.set(Math.sin(a)*5,rig?(overview?4.35:2.45):3.8,Math.cos(a)*5);camera.lookAt(0,rig?(portrait?1.00:.64):furniture?.62:.91,0);}
    renderer.setSize(w,h,false);renderer.render(scene,camera);
  }
  views.push({renderer,scene,camera,asset,host,draw});
}
const resize=new ResizeObserver(()=>views.forEach(v=>v.draw()));views.forEach(v=>resize.observe(v.host));
function redraw(){views.forEach(v=>{v.asset.pose(state,2.1);if(family==="cast"){const marker=v.asset.root.children.find(o=>o instanceof THREE.Mesh&&o.geometry.type==="OctahedronGeometry");if(marker)marker.visible=!portrait&&!overview;}v.draw();});}
document.querySelectorAll<HTMLButtonElement>("[data-state]").forEach(b=>b.addEventListener("click",()=>{
  state=b.dataset.state as AssetActivity;
  document.querySelectorAll("[data-state]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  redraw();
}));
document.getElementById("rotate")!.addEventListener("click",()=>{angle+=Math.PI/2;redraw();});
if(family==="cast"){const b=document.createElement("button");b.id="portrait";b.textContent="Primo piano";b.setAttribute("aria-pressed","false");document.querySelector(".controls")?.append(b);b.addEventListener("click",()=>{portrait=!portrait;b.setAttribute("aria-pressed",String(portrait));redraw();});}
window.addEventListener("pagehide",()=>{resize.disconnect();for(const v of views){v.asset.dispose();v.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose();}});v.renderer.dispose();}});
if(family==="cast"){const b=document.createElement("button");b.id="overview";b.textContent="Scala campus";b.setAttribute("aria-pressed","false");document.querySelector(".controls")?.append(b);b.addEventListener("click",()=>{overview=!overview;portrait=false;document.getElementById("portrait")?.setAttribute("aria-pressed","false");b.setAttribute("aria-pressed",String(overview));redraw();});}
if(family==="motion"){const controls=document.querySelector(".controls")!;const next=document.createElement("button");next.textContent="Fase successiva";next.id="motion-next";controls.append(next);next.addEventListener("click",()=>{motionPhase=(motionPhase+Math.PI/4)%(2*Math.PI);document.body.dataset.motionPhase=String(motionPhase);redraw();});document.body.dataset.motionPhase="0";}
redraw();document.body.dataset.ready="true";
