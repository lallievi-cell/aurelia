import { coldBody, coldShelf, coldCrown, coldImpeller, coldAlarm } from "./cold.generated.ts";
import { dockTray, apiCrate, powderBin, liquidDrum, parcel, checkIn, dispatch, palletMotor, carrier } from "./depot.generated.ts";
import { studyBase, chemCanopy, spectrometer, studyMonitor, synthesisArch, studyLibrary, ideas } from "./discovery.generated.ts";
import {
 plantStand,plantPanel,pressFin,pressFrame,cipTwin,cipBridge,cipSpin,
 plantStud,lineFrame,lineParcel,airCabinet,airFan,ipcDesk,ipcChip,
} from "./plant.generated.ts";
import { gmpBase, gmpDrum, gmpHead, gmpWheel, gmpFins, gmpCrown } from "./gmp.generated.ts";
import { officeInlays } from "./officeInlays.generated.ts";
import { atelierGeometry } from "./atelierGeometry.ts";
import { skirt, vessel, deck } from "./bioreactor.generated.ts";
import { studio } from "./direzione.generated.ts";
import * as THREE from "three";
import { WELFARE_SEAT_TOP } from "./staffSeat.ts";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ColdStorageStatus } from "./coldStorage";
import type { MatKey } from "../model";
import type { StarterAsset, AssetActivity } from "./starterAssets";
import { equipmentScreenTexture } from "./screenTexture.ts";

export const PRODUCTION_ASSETS={
 "pianificatore":{room:"warehouse",name:"Pianificatore arrivi",maxLevel:1},
 "agenda":{room:"hq",name:"Agenda rinnovi",maxLevel:1},
 "colloqui":{room:"hr",name:"Banco colloqui",maxLevel:1},
 "candidature":{room:"hr",name:"Terminale candidature",maxLevel:1},
 "espresso":{room:"cafe",name:"Macchina espresso",maxLevel:1},
 "banco-rapido":{room:"cafe",name:"Banco servizio rapido",maxLevel:1},
 "tabellone-turni":{room:"pilot",name:"Tabellone turni",maxLevel:1},
 "banco-qualifiche":{room:"classroom",name:"Banco qualifiche",maxLevel:1},
 "postazione-tutor":{room:"classroom",name:"Postazione tutor",maxLevel:1},
 "banco-coppie":{room:"classroom",name:"Banco esercizi a coppie",maxLevel:1},
 docente:{room:"classroom",name:"Postazione docente",maxLevel:1},
 "lavagna-aula":{room:"classroom",name:"Lavagna didattica",maxLevel:1},
 simulatore:{room:"classroom",name:"Simulatore",maxLevel:1},
 "angolo-lettura":{room:"lounge",name:"Angolo lettura",maxLevel:1},
 poltrona:{room:"lounge",name:"Poltrona Alba",maxLevel:1},
 divano:{room:"lounge",name:"Divano",maxLevel:1},
 caffe:{room:"lounge",name:"Distributore di caffè",maxLevel:1},
 "tavolo-mensa":{room:"canteen",name:"Tavolo con sedute",maxLevel:1},
 "bancone-mensa":{room:"canteen",name:"Bancone ristoro",maxLevel:1},
 "postazione-recupero":{room:"wellness",name:"Postazione recupero",maxLevel:1},
 "console-appuntamenti":{room:"wellness",name:"Console appuntamenti",maxLevel:1},
 "tavolo-gioco":{room:"arcade",name:"Tavolo da gioco",maxLevel:1},
 "cabinato":{room:"arcade",name:"Cabinato cooperativo",maxLevel:1},
 "tavolo-negoziale":{room:"meeting",name:"Tavolo negoziale",maxLevel:1},
 "terminale-accordi":{room:"meeting",name:"Terminale accordi",maxLevel:1},
 "reattore-gmp":{room:"plant",name:"Reattore GMP",maxLevel:3},
 bioreattore:{room:"sterile",name:"Bioreattore",maxLevel:3},
 isolatore:{room:"sterile",name:"Isolatore",maxLevel:1},
 filtro:{room:"plant",name:"Filtro pressa",maxLevel:1},
 cip:{room:"plant",name:"CIP",maxLevel:1},
 riempimento:{room:"plant",name:"Linea di riempimento",maxLevel:1},
 "fill-sterile":{room:"sterile",name:"Riempimento asettico",maxLevel:1},
 smistatore:{room:"qc",name:"Smistatore",maxLevel:1},
 "analizzatore-rapido":{room:"qc",name:"Analizzatore rapido",maxLevel:1},
 autoverifica:{room:"qc",name:"Unità di autoverifica",maxLevel:1},
 "carrello-compatto":{room:"warehouse",name:"Carrello compatto",maxLevel:1},
 "carrello-modulare":{room:"pilot",name:"Carrello modulare",maxLevel:1},
 "lavagna-idee":{room:"discovery",name:"Lavagna idee",maxLevel:1},
 "banco-prototipi":{room:"proto",name:"Banco prototipi",maxLevel:1},
 comparatore:{room:"proto",name:"Comparatore di progetto",maxLevel:1},
 "banco-prove":{room:"devstudio",name:"Banco prove",maxLevel:1},
 "simulatore-mercato":{room:"devstudio",name:"Simulatore di mercato",maxLevel:1},
 "armadio-campioni":{room:"devstudio",name:"Armadio campioni",maxLevel:1},
 "archivio-ricerca":{room:"discovery",name:"Archivio studi",maxLevel:1},
 lcms:{room:"discovery",name:"LC-MS",maxLevel:3},
 micro:{room:"qc",name:"Microbiologia",maxLevel:3},
 climatica:{room:"stability",name:"Camera climatica",maxLevel:1},
 saggi:{room:"preclinical",name:"Piattaforma saggi",maxLevel:3},
 scaffale:{room:"warehouse",name:"Scaffale",maxLevel:3},
 freezer:{room:"cold",name:"Freezer",maxLevel:3},
 "quadro-consumi":{room:"power",name:"Quadro consumi",maxLevel:1},
 accumulatore:{room:"power",name:"Accumulatore",maxLevel:1},
 "banco-riparazioni":{room:"workshop",name:"Banco riparazioni",maxLevel:1},
 "armadio-ricambi":{room:"workshop",name:"Armadio ricambi",maxLevel:1},
 "carrello-diagnostico":{room:"workshop",name:"Carrello diagnostico",maxLevel:1},
 trasformatore:{room:"power",name:"Trasformatore",maxLevel:3},
 generatore:{room:"power",name:"Gruppo elettrogeno",maxLevel:3},
 pw:{room:"water",name:"Loop PW",maxLevel:1},
 wfi:{room:"water",name:"Loop WFI",maxLevel:1},
 blister:{room:"pack",name:"Blisteratrice",maxLevel:3},
 astuccio:{room:"pack",name:"Astucciatrice",maxLevel:1},
 serial:{room:"pack",name:"Serializzazione",maxLevel:1},
 hvac:{room:"plant",name:"HVAC di sala",maxLevel:1},
 hvacb:{room:"sterile",name:"HVAC classe B",maxLevel:1},
 sintetizzatore:{room:"discovery",name:"Sintetizzatore",maxLevel:1},
 toss:{room:"preclinical",name:"Tossicologia in vitro",maxLevel:1},
 "freezer-campioni":{room:"preclinical",name:"Freezer campioni",maxLevel:1},
 "monitor-1":{room:"phase1",name:"Monitoraggio",maxLevel:3},
 letti:{room:"phase1",name:"Unità letti",maxLevel:1},
 "monitor-2":{room:"phase23",name:"Monitoraggio centrale",maxLevel:3},
 scrivania:{room:"hq",name:"Scrivania",maxLevel:1},
 sala:{room:"hq",name:"Sala contratti",maxLevel:1},
 armadietti:{room:"gown",name:"Armadietti",maxLevel:1},
 badge:{room:"gown",name:"Monitoraggio accessi",maxLevel:1},
 gabbia:{room:"quarantine",name:"Gabbia di quarantena",maxLevel:1},
 registro:{room:"quarantine",name:"Registro lotti",maxLevel:1},
 baia:{room:"shipping",name:"Baia di carico",maxLevel:1},
 gdp:{room:"shipping",name:"Logger GDP",maxLevel:1},
 dossier:{room:"regulatory",name:"Archivio dossier",maxLevel:3},
 "brevetti-desk":{room:"regulatory",name:"Banco brevetti",maxLevel:1},
 "transpallet":{room:"warehouse",name:"Transpallet",maxLevel:1},
 "accettazione":{room:"warehouse",name:"Banco accettazione",maxLevel:1},
 "allarme":{room:"cold",name:"Allarme temperatura",maxLevel:1},
 "ipc":{room:"plant",name:"Banco IPC",maxLevel:1},
 "vestizione":{room:"sterile",name:"Banco vestizione",maxLevel:1},
 "archivio-stab":{room:"stability",name:"Archivio stabilità",maxLevel:1},
 "banco":{room:"discovery",name:"Banco chimico",maxLevel:1},
 "pharmacy":{room:"phase1",name:"Pharmacy clinica",maxLevel:1},
 "unitdose":{room:"phase23",name:"Unit dose",maxLevel:1},
 "biostat":{room:"phase23",name:"Biostatistica",maxLevel:1},
 "pv":{room:"phase23",name:"Farmacovigilanza",maxLevel:1},
 "imp":{room:"phase23",name:"Magazzino IMP",maxLevel:1},
 "tmf":{room:"phase23",name:"Archivio TMF",maxLevel:1},
} as const;
export type ProductionAssetId=keyof typeof PRODUCTION_ASSETS;
export const hasProductionAsset=(id:string):id is ProductionAssetId=>Object.prototype.hasOwnProperty.call(PRODUCTION_ASSETS,id);

type Finish="ice"|"warning"|"studio"|"velvet"|"wood"|"ivory"|"steel"|"graphite"|"teal"|"bag"|"glass"|"gold"|"screen"|"lamp";
const finishes:Record<Finish,THREE.MeshStandardMaterialParameters>={
 ice:{color:"#65f7ff",emissive:"#10b4ef",emissiveIntensity:.75,roughness:.32},
 warning:{color:"#ffad42",emissive:"#ff7b12",emissiveIntensity:.68,roughness:.32},
 studio:{vertexColors:true,roughness:.65},
 velvet:{color:"#D9743A",roughness:.86},
 wood:{color:"#BD8858",roughness:.66},
 ivory:{color:"#F2EFE4",roughness:.56},steel:{color:"#C2D3D6",roughness:.30,metalness:.62},
 graphite:{color:"#32484C",roughness:.54,metalness:.18},teal:{color:"#258C84",roughness:.38,metalness:.16},
 bag:{color:"#A2E0D6",roughness:.26,metalness:.06},glass:{color:"#C6EEF0",roughness:.12,metalness:.14,transparent:true,opacity:.46,depthWrite:false},
 gold:{color:"#DEB656",roughness:.34,metalness:.42},screen:{color:"#68E4D0",roughness:.20,metalness:.08,emissive:"#24B59E",emissiveIntensity:.18},
 lamp:{color:"#8DA49B",roughness:.30,metalness:.10,emissive:"#000000",emissiveIntensity:0},
};
class ProductionKit{
 root=new THREE.Group();
 private mats=new Map<Finish,THREE.MeshStandardMaterial>();
 private geos=new Map<string,THREE.BufferGeometry>();
 private disposed=false;
 private lamp?:THREE.MeshStandardMaterial;
 private screen?:THREE.MeshStandardMaterial;
 private rotor?:THREE.Group;
 private fans?:THREE.Group[];
 coldFan(x:number,y:number){
  const pivot=new THREE.Group();
  pivot.name="cold-fan";pivot.position.set(x,y,0);
  this.baked("cold-impeller",coldImpeller,pivot);
  this.root.add(pivot);
  (this.fans??=[]).push(pivot);
 }
 private indicators?:Record<AssetActivity,THREE.Group>;
 private mat(key:Finish){
  let m=this.mats.get(key);
  if(!m){
   m=new THREE.MeshStandardMaterial({emissiveIntensity:0,...finishes[key]});
   if(key==="screen"){
    const tex=equipmentScreenTexture();
    if(tex){m.map=tex;m.emissiveMap=tex;}
    this.screen=m;
   }
   this.mats.set(key,m);
  }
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
 // Flat inserts are too small for the 108 triangles of a rounded box.
 inset(w:number,h:number,d:number,x:number,y:number,z:number,f:Finish){
  const face=this.mesh(this.root,"inset",()=>new THREE.BoxGeometry(1,1,1),f,x,y,z);
  face.scale.set(w,h,d);
  return face;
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
 baked(key:string,data:typeof studio,parent:THREE.Object3D=this.root){
  return this.mesh(parent,key,()=>atelierGeometry(data),"studio",0,0,0);
 }
 executive(){
  this.baked("studio",studio);
  this.baked("atelier",officeInlays.scrivania).name="atelier-scrivania";
  // Keep the live display, activity lamp and accessible station facing +Z.
  this.box(.31,.03,.175,.125,.807,-.287,"graphite");
  this.box(.083,.225,.064,.125,.919,-.327,"gold");
  this.box(.71,.397,.077,.125,1.116,-.323,"graphite");
  this.box(.655,.325,.013,.125,1.121,-.278,"screen");
  this.status(.384,.949,-.273);
  this.box(.389,.029,.132,.122,.809,.048,"graphite");
  for(let i=0;i<3;i++)this.box(.329,.006,.014,.122,.825,.011+.036*i,"ivory");
  this.box(.079,.033,.112,.433,.813,.031,"ivory");
  for(let i=0;i<3;i++){
   const y=.255+i*.151;
   this.box(.319,.136,.029,-.605,y,.083,"wood");
   this.box(.148,.025,.026,-.605,y+.01,.106,"gold");
  }
  for(const x of [-.637,-.459]){
   this.box(.169,.031,.236,x,.798,-.016,"graphite");
   this.box(.151,.012,.221,x,.819,-.016,"ivory");
  }
  this.box(.03,.022,.21,-.37,.822,.016,"gold");
  // Preserve the registered 1.65 × 1.14 floor envelope and 1.21 height.
  // The campus sets root.scale itself, so fit the full assembly below it.
  const fit=new THREE.Vector3(1.65/1.77,1.21/1.3145,1.14/1.46);
  for(const part of this.root.children){
   part.position.multiply(fit);
   part.scale.multiply(fit);
  }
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
 // Rounded trim without a full sphere at each joint.
 trimCurve(key:string,points:[number,number,number][],radius:number,finish:Finish){
  const vertices=points.map(p=>new THREE.Vector3(...p));
  const path=new THREE.CurvePath<THREE.Vector3>();
  let start=vertices[0]!;
  for(let i=1;i<vertices.length-1;i++){
   const corner=vertices[i]!;
   const arcStart=corner.clone().lerp(vertices[i-1]!,.26);
   const arcEnd=corner.clone().lerp(vertices[i+1]!,.26);
   path.add(new THREE.LineCurve3(start,arcStart));
   path.add(new THREE.QuadraticBezierCurve3(arcStart,corner,arcEnd));
   start=arcEnd;
  }
  path.add(new THREE.LineCurve3(start,vertices.at(-1)!));
  this.mesh(this.root,key,()=>new THREE.TubeGeometry(path,15,radius,7,false),finish,0,0,0);
 }
 // The same raised symbol on the deck and rear panel is readable without color.
 bioControls(height:number){
  const panel=new THREE.Group();
  panel.position.set(.505,height,-.045);
  panel.rotation.x=.52;
  this.root.add(panel);
  this.baked("deck",deck,panel);
  this.box(.366,.195,.024,0,.104,-.139,"screen",panel).rotation.x=-Math.PI/2;
  this.box(.348,.027,.227,0,.105,.106,"lamp",panel);
  this.lamp=this.mat("lamp");
  this.box(.294,.195,.025,.505,.646,-.417,"lamp");
  this.activityMarks("bio",panel,.122,.106,.646,-.433);
 }
 gmpDrive(x:number,height:number){
  const rotor=new THREE.Group();
  rotor.name="gmp-wheel";
  rotor.position.set(x,height,0);
  this.root.add(rotor);
  this.rotor=rotor;
  this.baked("wheel",gmpWheel,rotor);
  this.cyl(.158,.059,x,height-.085,0,"lamp");
 }
 gmpControls(level:number){
  const panel=new THREE.Group();
  panel.position.set(.508,1.009,.018);
  panel.rotation.x=.67;
  this.root.add(panel);
  this.baked("head",gmpHead,panel);
  this.box(.368,.17,.02,0,.117,-.129,"screen",panel).rotation.x=-Math.PI/2;
  this.box(.37,.021,.232,0,.118,.10,"lamp",panel);
  this.lamp=this.mat("lamp");
  this.box(.305,.223,.026,.508,.568,-.431,"lamp");
  this.activityMarks("gmp",panel,.132,.10,.568,-.448);
  // Raised level bars on both faces. One shared geometry, instanced after assembly.
  for(let i=0;i<level;i++){
   const x=.508+(i-(level-1)/2)*.103;
   this.box(.065,.142,.03,x,.554,.351,"gold");
   this.box(.065,.142,.03,x,.895,-.287,"gold");
  }
 }
 plantConsole(id:"filtro"|"cip"){
  this.baked("plant-stand",plantStand);
  for(const x of [-.65,.65])for(const z of [-.43,.43]){
   this.cyl(.084,.065,x,.0325,z,"graphite");
   this.cyl(.035,.022,x,.211,z,"gold");
  }
  const panel=new THREE.Group();
  panel.position.set(.556,1.007,.064);
  panel.rotation.x=.62;
  this.root.add(panel);
  this.baked("plant-deck",plantPanel,panel);
  this.box(.32,.147,.019,0,.122,-.119,"screen",panel).rotation.x=-Math.PI/2;
  this.box(.324,.02,.218,0,.123,.089,"lamp",panel);
  this.box(.29,.215,.024,.556,.59,-.41,"lamp");
  this.lamp=this.mat("lamp");
  this.activityMarks(id,panel,.138,.089,.59,-.426,id==="cip");
 }
 cipDial(){
  const dial=new THREE.Group();
  dial.name="cip-dial";
  dial.position.set(-.23,.439,.334);
  this.root.add(dial);
  this.rotor=dial;
  this.baked("cip-spin",cipSpin,dial);
  this.cyl(.124,.06,-.23,.356,.334,"steel");
 }
 plantTrim(id:"riempimento"|"hvac"|"ipc",x:number,y:number,frontZ:number,rearY:number,rearZ:number){
  // Identical corner castings and opposed lamps are instanced after assembly.
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const foot=this.baked("plant-stud",plantStud);
   foot.position.set(.66*sx,0,.427*sz);
   const pin=this.baked("plant-stud",plantStud);
   pin.position.set(.728*sx,.187,.467*sz);
   pin.scale.setScalar(.41);
  }
  const front=this.box(.299,.024,.219,x,y,frontZ,"lamp");
  front.rotation.x=Math.PI/2;
  this.box(.299,.024,.219,x,rearY,rearZ,"lamp").rotation.x=Math.PI/2;
  this.lamp=this.mat("lamp");
  this.activityMarks(id,front,.017,0,rearY,rearZ-.017,true);
 }
 dockSignals(id:"scaffale"|"accettazione"|"pianificatore"|"transpallet"|"carrello-compatto",x:number,y:number,z:number){
  // Paired front/rear plates. Share the same instanced reflectors at each corner.
  const cart=id==="carrello-compatto";
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const h=cart?.32:.09;
   this.box(.084,.035,cart?.032:.016,.69*sx,h,sz*(cart?.523:.562),"gold");
   this.box(.044,.035,cart?.032:.016,.597*sx,h,sz*(cart?.523:.562),"ivory");
  }
  const front=this.box(.275,.024,.208,x,y,z,"lamp");
  front.rotation.x=Math.PI/2;
  this.box(.275,.024,.208,x,y,-z,"lamp").rotation.x=Math.PI/2;
  this.lamp=this.mat("lamp");
  this.activityMarks(id,front,.017,0,y,-z-.017,true);
 }
 studyTrim(id:string){
  const board=id==="lavagna-idee",library=id==="archivio-ricerca";
  const y=board?.794:library?.519:.384,z=board?.147:.528;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   if(board){
    this.cyl(.084,.08,.612*sx,.084,.397*sz,"graphite").rotation.x=Math.PI/2;
    this.cyl(.039,.086,.612*sx,.084,.397*sz,"gold").rotation.x=Math.PI/2;
   }else{
    this.baked("plant-stud",plantStud).position.set(.655*sx,0,.427*sz);
    this.box(.076,.03,.016,.69*sx,.11,.562*sz,"gold");
   }
   this.box(.058,.034,.015,.698*sx,board?1.713:library?1.603:.641,
    (board?.105:library?.511:.532)*sz,"gold");
  }
  const front=this.box(.302,.024,.219,0,y,z,"lamp");
  front.rotation.x=Math.PI/2;
  this.box(.302,.024,.219,0,y,-z,"lamp").rotation.x=Math.PI/2;
  this.lamp=this.mat("lamp");
  this.activityMarks(id,front,.017,0,y,-z-.017,library);
 }
 private activityMarks(prefix:string,panel:THREE.Object3D,height:number,z:number,rearY:number,rearZ:number,passive=false){
  const mark=(name:AssetActivity)=>{
   const g=new THREE.Group();
   g.name=prefix+"-"+name;
   this.root.add(g);
   const glyph=()=>{
    const shape=new THREE.Shape();
    // A powered passive utility is available without an active production job.
    const ready=passive&&name==="idle";
    const points=ready?[[-.11,.005],[-.068,.047],[-.023,.002],[.066,.091],[.108,.049],[-.023,-.082]]:
      name==="working"?[[-.096,-.093],[.106,0],[-.096,.093]]:
      name==="idle"?[[-.077,-.077],[-.028,-.077],[-.028,.077],[-.077,.077]]:
      [[-.094,-.058],[-.058,-.094],[0,-.036],[.058,-.094],[.094,-.058],[.036,0],[.094,.058],[.058,.094],[0,.036],[-.058,.094],[-.094,.058],[-.036,0]];
    const contour=points.map(([x,y])=>new THREE.Vector2(x,y));
    shape.setFromPoints(contour);
    const shapes=[shape];
    if(name==="idle"&&!ready)shapes.push(new THREE.Shape(contour.map(v=>new THREE.Vector2(-v.x,v.y))));
    return new THREE.ShapeGeometry(shapes);
   };
   const tint=name==="offline"?"ivory":"graphite";
   const front=this.mesh(g,prefix+"-symbol-"+name,glyph,tint,0,height,z);
   front.position.applyEuler(panel.rotation).add(panel.position);
   front.rotation.x=panel.rotation.x-Math.PI/2;
   const rear=this.mesh(g,prefix+"-symbol-"+name,glyph,tint,panel.position.x,rearY,rearZ);
   rear.rotation.y=Math.PI;
   rear.scale.setScalar(.85);
   front.castShadow=rear.castShadow=false;
   return g;
  };
  const idle=mark("idle"),working=mark("working"),offline=mark("offline");
  this.indicators={idle,working,offline};
  working.visible=offline.visible=false;
 }
 finish(id:ProductionAssetId):StarterAsset{
  this.root.name="aurelia-production-"+id;
  this.root.userData.assetId=id;
  // Upright signs receive less overhead light than the sloping consoles.
  const upright=PRODUCTION_ASSETS[id].room==="warehouse"||id==="archivio-ricerca"||id==="riempimento"||id==="hvac"||id==="ipc";
  const pose=(activity:AssetActivity,t:number)=>{
   if(this.disposed)return;
   if(this.indicators){
    this.indicators.idle.visible=activity==="idle";
    this.indicators.working.visible=activity==="working";
    this.indicators.offline.visible=activity==="offline";
   }
   if(this.lamp){
    const pulse=.78+.18*Math.sin((Number.isFinite(t)?t:0)*4.5);
    const ready=upright&&activity==="idle";
    this.lamp.color.set(activity==="working"?"#3BE8A8":activity==="offline"?"#B34B43":ready?"#D5EAD7":"#8DA49B");
    this.lamp.emissive.set(activity==="working"?"#28C88E":activity==="offline"?"#9E2A22":ready?"#A9D6C1":"#000000");
    this.lamp.emissiveIntensity=activity==="working"?pulse:activity==="offline"?.30:ready?.16:0;
   }
   if(this.screen){
    this.screen.color.set(activity==="working"?"#7EF6E4":activity==="offline"?"#32494D":"#62D2C0");
    this.screen.emissive.set(activity==="working"?"#2CD8BC":activity==="offline"?"#000000":"#1F9A88");
    this.screen.emissiveIntensity=activity==="working"?.38:activity==="idle"?.18:0;
   }
   if(activity==="working"&&Number.isFinite(t)){
    if(this.rotor)this.rotor.rotation.y=t*3;
    if(this.fans)for(const fan of this.fans)fan.rotation.y=t*2.35;
   }
  };
  return {root:this.root,pose,dispose:()=>{
   if(this.disposed)return;this.disposed=true;this.root.removeFromParent();this.root.clear();
   this.geos.forEach(g=>g.dispose());this.mats.forEach(m=>m.dispose());
   this.geos.clear();this.mats.clear();
  }};
 }
}
function gmp(k:ProductionKit,level:number){
 const n=level-1,x=-.282,scale=1+.054*n;
 const top=1.5805+.1*n;
 k.baked("gmp-base",gmpBase);
 // Keep the seat of the drum fixed while lifting the driven cap at each level.
 const drum=k.baked("gmp-drum",gmpDrum);
 drum.name="gmp-shell";
 drum.scale.set(scale,1+.1*n/(1.358-.194),scale);
 drum.position.set(x,.194*(1-drum.scale.y),0);
 if(level>=2){
  const fins=k.baked("fins",gmpFins);
  fins.name="gmp-frame";
  fins.scale.copy(drum.scale);
  fins.position.copy(drum.position);
 }
 if(level===3){
  const crown=k.baked("crown",gmpCrown);
  crown.name="gmp-crown";
  crown.position.set(x,.193,0);
 }
 k.cyl(.143,.17,x,top-.161,0,"graphite");
 k.gmpDrive(x,top);
 k.gmpControls(level);
 for(const side of [-1,1]){
  const z=side*.382;
  k.trimCurve("rail"+side,[[.23,.215,z],[.23,.928,z],[.146,1.07,z*.63],[.028,1.07,z*.63]],.029,"steel");
  for(const y of [.302,.868])k.cyl(.05,.058,.23,y,z,"teal");
 }
}
function singleUse(k:ProductionKit,level:number){
 const n=level-1,x=-.307,r=1+.073*n,top=1.22+.1*n;
 k.baked("skirt",skirt);
 const body=k.baked("vessel",vessel);
 // The pedestal stays on the floor while the top follows the level-specific drive.
 body.scale.set(r,1+.1*n/1.148,r);
 body.position.set(x,.205*(1-body.scale.y),0);
 k.cyl(.15,.081,x,top+.138,0,"graphite");
 k.drive(x,top+.22,0);
 k.cyl(.156,.047,x,top+.153,0,"lamp");
 // Paired trim arcs and distinct silhouettes, including from the back.
 if(level>=2){
  k.cyl(.332*r,.069,x,.884+.055*n,0,"gold");
  k.cyl(.334*r,.025,x,.848+.055*n,0,"graphite");
  k.trimCurve("handle",[[x-.33,top-.24,-.085],[x-.439,top-.24,-.085],[x-.439,.51,-.085],[x-.32,.51,-.085]],.036,"steel");
 }
 if(level===3){
  k.cyl(.404,.093,x,top+.022,0,"gold");
  k.cyl(.234,.048,x,top+.092,0,"teal");
  for(const z of [-.24,.24]){
   k.cyl(.069,.484,x-.339,.791,z,"teal");
   k.cyl(.074,.064,x-.339,1.052,z,"gold");
  }
 }
 // The level pips remain visible from above, even with a paused camera.
 for(let i=0;i<level;i++){
  const px=.494+(i-n/2)*.108;
  k.box(.081,.043,.144,px,.224,.403,"gold");
 }
 const panelHeight=1.009+n*.058;
 k.box(.224,.244+n*.058,.226,.505,.927+n*.029,-.096,"graphite");
 for(const y of [.437,.606,.775]){
  k.box(.29,.103,.04,.505,y,.255,"teal");
  k.cyl(.038,.03,.424,y,.285,"steel").rotation.x=Math.PI/2;
 }
 k.trimCurve("arch",[[x+.15,top+.05,-.141],[x+.15,top+.164,-.141],[.073,top+.164,-.141],[.257,top+.065,-.141],[.341,panelHeight,-.141]],.028,"gold");
 k.trimCurve("link",[[x+.26,.493,.16],[.159,.493,.16],[.159,.72,.16],[.324,.72,.16]],.034,"steel");
 k.bioControls(panelHeight);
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
 k.plantConsole("filtro");
 k.baked("press-frame",pressFrame);
 for(let i=0;i<7;i++)k.baked("press-fin",pressFin).position.x=-.507+.115*i;
}
function cipSkid(k:ProductionKit){
 k.plantConsole("cip");
 k.baked("cip-bridge",cipBridge);
 for(const x of [-.5,.04]){
  k.baked("cip-twin",cipTwin).position.set(x,0,-.06);
  k.cyl(.041,.183,x,1.258,-.06,"steel");
  k.cyl(.067,.064,x,1.29,-.06,"gold");
 }
 k.cipDial();
}
function plantLine(k:ProductionKit){
 k.baked("line-frame",lineFrame);
 for(let i=0;i<7;i++)k.baked("line-parcel",lineParcel).position.set(-.66+.22*i,.77,.17);
 k.box(.362,.115,.024,.535,1.431,-.034,"screen");
 k.plantTrim("riempimento",.535,1.219,-.034,1.219,-.441);
}
function plantAir(k:ProductionKit){
 k.baked("air-cabinet",airCabinet);
 for(const x of [-.366,.366])k.baked("air-fan",airFan).position.x=x;
 k.box(.211,.083,.024,0,.977,.503,"screen");
 k.plantTrim("hvac",0,.698,.489,.698,-.489);
}
function plantBench(k:ProductionKit){
 k.baked("ipc-desk",ipcDesk);
 for(const x of [.158,.365,.572])k.baked("ipc-chip",ipcChip).position.set(x,.713,.146);
 k.box(.614,.255,.022,.36,1.136,-.154,"screen");
 k.plantTrim("ipc",-.423,1.211,.304,1.211,-.386);
}
function sterileLine(k:ProductionKit){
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
}
function labBench(k:ProductionKit){
 k.base();for(const x of [-.58,.58]){k.box(.35,.47,.79,x,.375,-.04,"ivory");for(const y of [.29,.46])k.box(.24,.035,.035,x,y,.375,"graphite");}
 k.box(1.63,.085,1.02,0,.65,0,"steel");
}
function sampleVial(k:ProductionKit,x:number,y:number,z:number){
 k.cyl(.043,.12,x,y+.06,z,"bag");k.cyl(.039,.032,x,y+.135,z,"gold");
}
function sorter(k:ProductionKit){
 k.base();
 k.box(1.48,.65,.95,0,.47,0,"ivory");
 k.box(1.57,.12,1.04,0,.82,0,"graphite");
 k.box(1.42,.78,.27,0,1.21,-.37,"teal");
 k.box(1.53,.06,.47,0,1.61,-.29,"ivory");
 k.box(.62,.31,.06,0,1.35,-.202,"screen");
 for(const x of [-.38,.38]){
  k.box(.65,.095,.8,x,.93,.16,"steel");
  for(let i=0;i<3;i++)for(const z of [.04,.29]){
   const dx=x+(i-1)*.178;
   k.cyl(.066,.19,dx,1.07,z,"ivory");
   k.cyl(.077,.058,dx,1.19,z,x<0?"gold":"teal");
  }
  k.box(.62,.29,.07,x,.49,.48,"teal");
  k.box(.29,.045,.06,x,.52,.535,"steel");
 }
 k.status(0,.82,.525);
}
function compactCart(k:ProductionKit){
 k.baked("carrier",carrier);
 for(const x of [-.59,.59])for(const z of [-.38,.38]){
  k.cyl(.146,.103,x,.146,z,"graphite").rotation.x=Math.PI/2;
  k.cyl(.075,.12,x,.146,z,"gold").rotation.x=Math.PI/2;
 }
 k.dockSignals("carrello-compatto",.065,1.025,.451);
}
function modularCart(k:ProductionKit){
 for(const x of [-.61,.61])for(const z of [-.38,.38]){
  k.cyl(.125,.095,x,.125,z,"graphite").rotation.x=Math.PI/2;
  k.cyl(.055,.105,x,.125,z,"steel").rotation.x=Math.PI/2;
  k.box(.068,.98,.068,x,.69,z,"steel");
 }
 for(const y of [.29,1.04]){
  k.box(1.48,.10,1.02,0,y,0,"teal");
  k.box(1.44,.075,.05,0,y+.075,-.48,"gold");
 }
 k.box(1.03,.62,.76,-.04,.66,0,"graphite");
 for(let i=0;i<3;i++){
  const y=.46+i*.20;
  k.box(.99,.175,.058,-.04,y,.4,i===2?"gold":"ivory");
  k.box(.43,.043,.039,-.04,y+.028,.45,"steel");
 }
 for(const z of [-.37,.37])k.box(.08,.38,.08,.71,1.19,z,"steel");
 k.box(.12,.09,.83,.71,1.38,0,"graphite");
 for(const x of [-.44,-.06,.32]){
  k.box(.32,.23,.62,x,1.207,-.05,"ivory");
  k.box(.33,.05,.64,x,1.34,-.05,"teal");
  k.box(.17,.067,.027,x,1.215,.261,"screen");
 }
 k.status(-.43,.86,.436);
}
function ideaBoard(k:ProductionKit){
 k.baked("ideas",ideas);
 k.studyTrim("lavagna-idee");
}
function researchArchive(k:ProductionKit){
 k.baked("library",studyLibrary);
 k.studyTrim("archivio-ricerca");
}
function lcms(k:ProductionKit,level:number){
 k.baked("study-base",studyBase);
 k.baked("spectrometer",spectrometer);
 const rise=.081*(level-1);
 k.baked("monitor",studyMonitor).position.y=rise;
 k.box(.591,.146,.016,.342,1.545+rise,.179,"screen");
 for(let i=0;i<level;i++){
  const y=1.394+i*.08;
  k.box(.724,.081,.489,.342,y,-.106,"graphite");
  k.box(.512,.036,.031,.342,y,.144,"gold");
 }
 k.studyTrim("lcms");
}
function microbiology(k:ProductionKit,level:number){
 labBench(k);
 // Incubator with sample shelves and a separate microscope.
 const h=.68+.10*(level-1),y=.70+h/2;
 k.box(.76,h,.71,-.40,y,-.10,"ivory");k.box(.65,h-.10,.045,-.40,y,.28,"graphite");
 k.box(.52,h-.23,.035,-.40,y-.03,.31,"glass");
 for(let i=0;i<level+1;i++){
  const sy=.78+i*.15;k.box(.43,.025,.32,-.40,sy,.25,"steel");
  for(const x of [-.53,-.29])k.cyl(.074,.035,x,sy+.032,.27,"bag");
 }
 k.box(.055,.20,.045,-.10,y,.34,"steel");
 k.box(.39,.075,.39,.39,.735,.12,"graphite");
 k.box(.065,.43,.075,.54,.99,-.01,"ivory");
 k.box(.26,.08,.19,.40,1.16,-.01,"teal");
 const tube=k.cyl(.065,.26,.34,1.23,.03,"graphite");tube.rotation.z=-.42;
 k.cyl(.038,.13,.35,1.03,.07,"steel");
 k.box(.30,.055,.25,.36,.91,.10,"steel");
 k.cyl(.055,.045,.36,.96,.10,"bag");
 k.console(.52,1.43+.06*(level-1),-.22,.30);
}
function climatic(k:ProductionKit){
 k.base();
 for(const x of [-.40,.40]){
  k.box(.72,1.43,.88,x,.86,0,"ivory");k.box(.63,1.18,.052,x,.84,.46,"teal");
  k.box(.49,.82,.025,x,.88,.497,"glass");
  for(const y of [.61,.84,1.07]){
   k.box(.44,.028,.14,x,y,.51,"steel");
   for(const dx of [-.14,0,.14])sampleVial(k,x+dx,y+.025,.51);
  }
  k.box(.049,.24,.057,x+.25,.82,.52,"graphite");
  for(const dx of [-.17,0,.17])k.box(.10,.033,.025,x+dx,.34,.50,"graphite");
  k.box(.49,.13,.035,x,1.42,.46,"graphite");k.status(x+.18,1.42,.49);
 }
}
function assay(k:ProductionKit,level:number){
 labBench(k);
 const h=.55+.10*(level-1);
 k.box(.82,h,.65,-.35,.70+h/2,-.10,"ivory");
 k.box(.71,h-.10,.035,-.35,.70+h/2,.247,"glass");
 for(const x of [-.68,-.02])k.box(.055,h-.10,.05,x,.70+h/2,.28,"teal");
 k.box(.60,.065,.37,-.35,.78,.08,"graphite");
 for(const x of [-.56,-.32,-.08])for(const z of [.02,.14])k.cyl(.037,.045,x,.835,z,"gold");
 k.box(.35,.10,.26,-.35,.70+h-.09,.06,"teal");
 for(const x of [-.47,-.35,-.23])k.cyl(.017,.13,x,.70+h-.18,.06,"steel");
 k.box(.53,.37,.45,.43,.885,-.12,"ivory");k.box(.42,.12,.026,.43,.93,.12,"screen");
 k.box(.42,.055,.25,.43,.77,.25,"graphite");
 for(const x of [.30,.42,.54])for(const z of [.21,.32])k.cyl(.034,.04,x,.81,z,"bag");
 k.console(.47,1.40+.10*(level-1),-.15,.32);
}
function warehouseRack(k:ProductionKit,level:number,matKey?:MatKey,fill?:number){
 k.base();
 const h=1.28+.18*(level-1),step=(h-.26)/level;
 for(const x of [-.727,.727])for(const z of [-.445,.445]){
  k.box(.079,h,.084,x,.14+h/2,z,"graphite");
  k.box(.116,.257,.122,x,.268,z,"gold");
  k.box(.104,.062,.105,x,h+.117,z,"teal");
 }
 // Catalog, footprint audit and placement ghosts keep the complete exemplar.
 // In play use three coarse bays per level and a continuous gauge on the cap.
 const fraction=fill===undefined?1:Math.max(0,Math.min(1,fill));
 const occupied=fraction>0?Math.ceil(fraction*3*level-1e-9):0;
 if(fill!==undefined){
  const tone=matKey==="solvent"?"teal":matKey==="eccipient"?"ivory":"gold";
  k.box(1.345,.052,.341,0,h+.062,0,"graphite");
  k.box(1.262,.022,.205,0,h+.091,0,"steel");
  if(fraction>0){
   const bar=k.box(1.24,.026,.186,0,h+.115,0,tone);
   bar.scale.x=fraction;
   bar.position.x=(fraction-1)*.62;
  }
  for(const x of [-.31,0,.31])k.box(.019,.011,.219,x,h+.134,0,"graphite");
  k.root.userData.filledBays=occupied;
 }
 for(let i=0;i<=level;i++){
  const y=.26+i*step;
  k.baked("tray",dockTray).position.y=y;
  if(i===level)continue;
  // Fill the lower shelves first, preserving the fixed frame and hit box.
  const scale=Math.min(1.7,(step-.117)/.31);
  for(const [column,x] of [-.462,0,.462].entries()){
   if(3*i+column>=occupied)break;
   const item=k.baked("cargo",matKey==="solvent"?liquidDrum:matKey==="eccipient"?powderBin:apiCrate);
   item.position.set(x,y+.031,0);
   item.scale.y=scale;
   if(matKey==="solvent")k.cyl(.054,.034,x,y+.04+.29*scale,.041,"teal");
   else if(matKey==="eccipient")k.box(.127,.018,.137,x,y+.036+.294*scale,0,"ivory");
  }
 }
 k.dockSignals("scaffale",.47,h+.017,.511);
}
function freezer(k:ProductionKit,level:number,cold?:ColdStorageStatus){
 k.base();
 k.baked("cold-body",coldBody).name="cold-insulated-cabinet";
 // The drawers identify equipment upgrades, not the current stock of vials.
 const top=1.202+.17*(level-1);
 for(let i=1;i<level;i++){
  const drawer=k.baked("cold-shelf",coldShelf);
  drawer.name="cold-upgrade-"+i;drawer.position.y=1.202+.17*(i-1);
 }
 const crown=k.baked("cold-crown",coldCrown);
 crown.name="cold-crown";crown.position.y=top;
 // In the campus view, read the shared reserve from above, even with cutaway walls.
 // A catalogue model has no game state and must never pretend to show stock.
 if(cold){
  k.root.userData.coldStorage=cold;
  const y=top+.284,z=.394;
  k.inset(1.37,.024,.131,0,y-.012,z,"graphite");
  for(let i=0;i<6;i++){
   const lit=cold.freezer==="online" && i<cold.segments;
   k.inset(.147,.01,.084,-.563+i*.171,y+.005,z,lit?(cold.stock>cold.capacity?"warning":"ice"):"teal");
  }
  // Check = installed (steel when unpowered). Amber exclamation = missing.
  if(cold.alarm==="missing"){
   k.inset(.091,.01,.066,.512,y+.005,z,"warning");
   k.inset(.037,.01,.066,.60,y+.005,z,"warning");
  }else{
   const finish=cold.alarm==="online"?"ice":"steel";
   k.inset(.075,.01,.036,.462,y+.005,z+.012,finish).rotation.y=-.66;
   k.inset(.15,.01,.036,.551,y+.005,z,finish).rotation.y=.49;
  }
 }
 for(const side of [-1,1]){
  const x=.368*side;
  k.coldFan(x,top);
  k.inset(.333,.090,.018,x-.044,top+.128,.526,"screen");
  k.status(x+.189,top+.128,.526);
  for(const height of [.468,1.036]){
   k.inset(.078,.135,.040,.713*side,height,.542,"steel");
  }
  for(const height of [.595,.919]){
   k.inset(.066,.056,.055,.130*side,height,.540,"steel");
  }
  k.box(.057,.357,.042,.130*side,.757,.549,"gold");
  k.inset(.187,.039,.020,x,top+.137,-.500,"lamp");
 }
}
function switchboard(k:ProductionKit){
 k.base();k.box(1.54,1.56,.68,0,.92,-.10,"teal");
 k.box(1.45,1.41,.055,0,.94,.26,"ivory");
 for(let i=0;i<3;i++){
   const x=(i-1)*.46;
   k.box(.39,.30,.05,x,1.37,.3,"graphite");
   for(let j=0;j<4;j++){
     const h=.05+.043*((i+j)%4);
     k.box(.048,h,.025,x-.12+j*.08,1.26+h/2,.34,j===3?"gold":"teal");
   }
   for(let j=0;j<=i;j++)k.box(.04,.08,.04,x+(j-i/2)*.07,1.12,.315,"graphite");
   for(const y of [.48,.87]){
     k.box(.32,.28,.05,x,y,.32,"graphite");
     k.box(.18,.13,.09,x,y+.04,.39,"gold").rotation.x=-.35;
     k.status(x,y-.08,.37);
   }
 }
 k.pipe([[-.67,1.68,-.1],[-.67,1.82,-.1],[.67,1.82,-.1],[.67,1.68,-.1]],.04,"steel");
}
function repairBench(k:ProductionKit){
 k.base();k.box(1.6,.105,.94,0,.79,0,"wood");
 k.box(1.55,.91,.095,0,1.2,-.4,"teal");
 for(const x of [-.54,.54]){
   k.box(.42,.59,.78,x,.44,0,"graphite");
   for(let j=0;j<3;j++){
     k.box(.39,.165,.04,x,.255+j*.18,.41,"teal");
     k.box(.23,.034,.045,x,.295+j*.18,.44,"steel");
   }
 }
 for(let i=0;i<6;i++){
   const x=.04+i*.115;
   k.box(.038,.32,.045,x,1.26,-.32,"steel");
   k.box(.06,.17,.06,x,1.15,-.31,i%2?"gold":"graphite");
   k.cyl(.044,.045,x,1.45,-.32,"steel").rotation.x=Math.PI/2;
 }
 k.box(.3,.18,.27,.39,.94,.17,"graphite");
 for(const x of [.28,.50])k.box(.07,.12,.27,x,1.065,.17,"steel");
 k.console(-.42,1.025,.07,.45);
}
function spares(k:ProductionKit){
 k.base();k.box(1.55,1.58,.81,0,.93,-.09,"graphite");
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const x=-.545+.365*col,y=.35+.369*row;
   k.box(.34,.32,.16,x,y,.36,row===2?"gold":"teal");
   k.box(.21,.08,.024,x,y+.06,.454,"ivory");
   k.box(.17,.032,.072,x,y-.045,.47,"steel");
 }
 k.status(0,1.69,.325);
}
function diagnosticCart(k:ProductionKit){
 for(const x of [-.6,.6])for(const z of [-.42,.42]){
   k.cyl(.107,.084,x,.11,z,"graphite").rotation.x=Math.PI/2;
   k.cyl(.033,.86,x,.61,z,"steel");
 }
 for(const y of [.26,.98])k.box(1.51,.09,1.01,0,y,0,"teal");
 for(let i=0;i<3;i++){
   k.box(.92,.165,.75,0,.43+i*.2,0,"gold");
   k.box(.46,.036,.08,0,.45+i*.2,.39,"graphite");
 }
 k.pipe([[.67,.9,.4],[.67,1.17,.4],[.67,1.17,-.4],[.67,.9,-.4]],.032,"steel");
 k.console(-.28,1.19,.06,.65);
 k.box(.34,.21,.37,.31,1.13,0,"graphite");
 for(let j=0;j<3;j++)k.cyl(.034,.12,.22+j*.09,1.26,0,"gold");
}
function transformer(k:ProductionKit,level:number){
 k.base();const h=.90+.18*(level-1);
 k.box(.83,h,.72,-.21,.15+h/2,-.04,"teal");
 for(let i=0;i<8;i++)for(const x of [-.64,.22])k.box(.11,h*.78,.041,x,.15+h/2,-.34+i*.09,"steel");
 k.box(.94,.07,.82,-.21,.17+h,-.04,"graphite");
 for(const x of [-.48,-.21,.06]){
  k.cyl(.058,.30,x,.35+h,-.03,"ivory");
  for(const y of [.23,.31,.39,.47])k.cyl(.095,.035,x,h+y,-.03,"steel");
  k.cyl(.045,.07,x,h+.53,-.03,"gold");
 }
 k.box(.38,.81,.56,.52,.56,.04,"ivory");
 k.console(.52,1.10+.07*(level-1),.05,.32);
}
function generator(k:ProductionKit,level:number){
 k.base();const h=.96+.13*(level-1);
 k.box(1.49,h,.88,0,.14+h/2,0,"teal");
 k.box(.96,h-.15,.05,-.18,.14+h/2,.46,"ivory");
 for(let i=0;i<7;i++)k.box(.54,.035,.025,-.18,.28+i*.085,.49,"graphite");
 k.box(.33,h-.15,.05,.51,.14+h/2,.46,"graphite");
 k.box(.23,.12,.026,.51,.14+h*.72,.50,"screen");k.status(.51,.14+h*.52,.50);
 k.pipe([[-.50,.14+h,-.12],[-.50,.28+h,-.12],[-.27,.28+h,-.12],[-.27,.38+h,-.12]],.055,"steel");
 k.box(.33,.085,.20,.25,.19+h,-.12,"gold");
 for(const x of [-.57,.57])k.box(.17,.075,.08,x,.13,.46,"steel");
 k.drive(.35,.28+h,-.19);
}
function waterLoop(k:ProductionKit,hot:boolean){
 k.base();
 for(const x of [-.69,.69])for(const z of [-.39,.39])k.box(.052,1.33,.052,x,.80,z,"steel");
 for(const z of [-.39,.39])k.box(1.43,.052,.052,0,1.45,z,"steel");
 k.cyl(.24,.83,-.39,.74,-.05,"steel");k.dome(.24,.10,-.39,1.16,-.05,"steel");k.dome(.24,.08,-.39,.32,-.05,"steel");
 for(const x of [-.49,-.29])k.cyl(.04,.18,x,.23,-.05,"steel");
 for(const x of [.06,.26]){k.cyl(.083,.78,x,.79,-.08,"ivory");for(const y of [.40,1.17])k.cyl(.10,.06,x,y,-.08,"teal");}
 k.pipe([[-.39,1.25,-.05],[-.39,1.36,-.05],[.26,1.36,-.05],[.26,1.17,-.05]],.023,"steel");
 k.pipe([[-.39,.32,-.05],[-.39,.26,.23],[.26,.26,.23],[.26,.40,-.08]],.023,"steel");
 k.box(.29,.22,.30,.17,.37,.31,"teal");k.cyl(.09,.12,.17,.38,.48,"steel").rotation.x=Math.PI/2;
 k.box(.28,.65,.39,.57,.60,-.07,"ivory");k.console(.57,1.09,-.05,.29);
 if(hot){for(const x of [-.47,-.31])k.box(.055,.48,.06,x,.76,.21,"gold");k.pipe([[.26,1.36,-.05],[.53,1.36,-.05],[.53,1.26,.31],[.05,1.26,.31]],.026,"gold");}
 else{k.box(.28,.12,.055,-.39,.74,.205,"teal");}
}
function packConveyor(k:ProductionKit){
 k.base();for(const x of [-.59,.59])for(const z of [-.35,.35])k.box(.09,.49,.09,x,.38,z,"steel");
 k.box(1.55,.12,.87,0,.64,0,"ivory");k.box(1.50,.075,.39,0,.75,.16,"graphite");
 for(const z of [-.06,.38])k.box(1.54,.05,.05,0,.83,z,"steel");
 for(const x of [-.71,.71]){k.cyl(.065,.40,x,.76,.16,"steel").rotation.x=Math.PI/2;}
}
function blisterLine(k:ProductionKit,level:number){
 packConveyor(k);const h=1.30+.13*(level-1);
 k.box(.82,h-.67,.54,-.04,.67+(h-.67)/2,-.20,"ivory");
 for(const x of [-.45,.37])k.box(.055,h-.74,.055,x,.78+(h-.74)/2,.22,"steel");
 k.box(.83,.095,.64,-.04,h-.04,-.04,"teal");
 k.box(.72,h-.88,.033,-.04,(h+.78)/2,.245,"glass");
 k.box(.48,.07,.29,-.04,1.02,-.02,"steel");
 for(const x of [-.58,-.28,.04,.36,.61]){
  k.box(.20,.025,.27,x,.81,.15,"steel");
  for(const z of [.08,.22])for(const dx of [-.048,.048])k.cyl(.036,.035,x+dx,.844,z,"bag");
 }
 k.cyl(.14,.20,-.61,1.15,-.23,"gold").rotation.x=Math.PI/2;
 k.cyl(.05,.24,-.61,1.15,-.23,"steel").rotation.x=Math.PI/2;
 k.console(.53,h-.04,-.10,.29);
 if(level>=2)k.box(.29,.12,.28,.53,.98,-.10,"teal");
 if(level>=3){k.box(.29,.10,.26,-.04,h+.07,-.12,"graphite");k.status(-.04,h+.15,.04);}
}
function cartoner(k:ProductionKit){
 packConveyor(k);
 k.box(.78,.68,.59,-.10,1.08,-.12,"ivory");
 k.box(.64,.42,.035,-.10,1.10,.192,"glass");
 for(const x of [-.45,.25])k.box(.05,.55,.055,x,1.09,.22,"teal");
 for(let i=0;i<5;i++)k.box(.27,.025,.39,-.59,.88+i*.045,-.18,"gold");
 k.box(.33,.085,.44,-.59,.82,-.18,"steel");
 for(const x of [.22,.43,.65]){
  k.box(.17,.14,.27,x,.86,.16,"ivory");k.box(.13,.035,.275,x,.90,.16,"teal");
 }
 k.box(.22,.15,.25,-.10,.93,.12,"graphite");
 k.console(.53,1.29,-.16,.31);
}
function serialization(k:ProductionKit){
 packConveyor(k);
 for(const x of [-.32,.32])k.box(.07,.67,.075,x,1.12,-.10,"steel");
 k.box(.73,.12,.55,0,1.47,-.02,"teal");
 for(const x of [-.23,0,.23]){k.box(.11,.12,.16,x,1.33,.16,"graphite");k.cyl(.039,.025,x,1.25,.16,"glass");}
 for(const x of [-.58,-.27,.05,.37,.62]){
  k.box(.18,.15,.26,x,.86,.16,"ivory");
  for(let i=0;i<5;i++)k.box(.012,.036,.018,x-.055+i*.024,.89,.299,"graphite");
 }
 k.box(.31,.43,.40,.55,.97,-.22,"ivory");
 k.console(.55,1.42,-.19,.31);
 k.box(.21,.045,.18,-.56,.84,-.23,"gold");
}
function sterileAir(k:ProductionKit){
 k.base();const h=1.52;
 for(const x of [-.48,0,.48])k.box(.45,h-.12,.87,x,.14+(h-.12)/2,-.03,"ivory");
 k.box(1.48,.085,.93,0,.14+h-.07,-.03,"steel");
 for(const x of [-.48,0,.48]){
  k.box(.39,.73,.043,x,.79,.43,"teal");
  for(let j=0;j<7;j++)k.box(.30,.028,.023,x,.54+j*.075,.463,"graphite");
  k.box(.044,.17,.055,x+.15,1.08,.46,"steel");
 }
 for(const x of [-.45,.45]){
  k.cyl(.18,.12,x,h+.07,-.04,"steel");
  k.cyl(.14,.13,x,h+.19,-.04,"graphite");
 }
 k.box(.43,.11,.32,0,h+.075,-.04,"steel");
 k.box(.24,.09,.028,0,1.13,.465,"screen");k.status(.14,1.13,.49);
 k.box(.37,.13,.048,-.48,1.25,.46,"gold");k.box(.37,.13,.048,.48,1.25,.46,"gold");
}
function synthesizer(k:ProductionKit){
 k.baked("study-base",studyBase);
 k.baked("arch",synthesisArch);
 k.box(.529,.084,.018,0,1.452,.466,"screen");
 k.studyTrim("sintetizzatore");
}
function toxicology(k:ProductionKit){
 labBench(k);
 k.box(.76,.64,.65,-.42,1.02,-.10,"ivory");k.box(.63,.49,.032,-.42,1.04,.24,"glass");
 k.box(.64,.08,.54,-.42,1.33,-.10,"teal");
 for(const y of [.78,.97,1.15]){k.box(.50,.029,.31,-.42,y,.05,"steel");for(const x of [-.57,-.27]){k.box(.18,.038,.19,x,y+.035,.10,"bag");for(const z of [.06,.14])k.cyl(.025,.025,x,y+.063,z,"gold");}}
 k.box(.51,.42,.49,.42,.91,-.11,"ivory");k.box(.43,.11,.027,.42,.97,.15,"screen");
 k.box(.45,.065,.30,.42,.78,.26,"graphite");
 for(const x of [.29,.42,.55])for(const z of [.21,.31])k.cyl(.033,.035,x,.83,z,"bag");
 k.console(.46,1.44,-.16,.32);
}
function sampleFreezer(k:ProductionKit){
 k.base();k.box(.88,1.44,.88,-.28,.86,-.04,"ivory");k.box(.80,1.24,.058,-.28,.82,.43,"teal");
 k.box(.055,.34,.06,.02,.88,.48,"steel");k.box(.65,.12,.04,-.28,1.48,.43,"graphite");
 k.box(.28,.055,.025,-.35,1.48,.47,"screen");k.status(-.04,1.48,.47);
 for(let i=0;i<5;i++)k.box(.54,.026,.026,-.28,.25+i*.045,.46,"graphite");
 k.box(.37,.95,.67,.57,.615,-.03,"ivory");
 for(const y of [.39,.63,.87]){k.box(.31,.17,.035,.57,y,.33,"teal");k.box(.14,.027,.035,.57,y,.36,"steel");}
 for(const x of [.48,.65])sampleVial(k,x,1.10,.12);
}
function patientBed(k:ProductionKit,withMonitor:boolean){
 k.base(1.70,1.18);
 k.box(.63,.09,1.01,-.30,.42,-.01,"steel");for(const z of [-.40,.39]){k.box(.59,.22,.07,-.30,.53,z,"ivory");for(const x of [-.56,-.04])k.cyl(.067,.10,x,.23,z,"graphite").rotation.x=Math.PI/2;}
 k.box(.64,.16,.93,-.30,.55,-.01,"ivory");k.box(.58,.13,.61,-.30,.65,.13,"bag");k.box(.45,.09,.22,-.30,.67,-.34,"ivory");
 for(const x of [-.64,.04]){k.box(.045,.15,.61,x,.71,.07,"steel");k.box(.045,.035,.61,x,.81,.07,"teal");}
 k.cyl(.032,1.20,.50,.74,-.24,"steel");k.box(.34,.04,.05,.50,1.36,-.24,"steel");k.box(.13,.25,.07,.61,1.11,-.24,"bag");
 k.pipe([[.61,.99,-.24],[.61,.76,-.24],[.15,.76,-.24]],.012,"teal");
 if(withMonitor){k.box(.35,.25,.15,.47,1.45,.09,"ivory");k.box(.29,.17,.025,.47,1.45,.18,"screen");k.status(.57,1.34,.18);}
 else{k.box(.28,.38,.38,.53,.42,.25,"ivory");k.box(.22,.035,.03,.53,.52,.45,"steel");k.status(.53,.61,.45);}
}
function patientMonitor(k:ProductionKit,level:number){
 patientBed(k,true);
 const h=1.38+.10*level;
 k.box(.33,.19,.12,.47,h,.09,"graphite");k.box(.27,.12,.02,.47,h,.16,"screen");
 for(let i=0;i<level;i++)k.box(.06,.018,.024,.37+i*.08,h-.065,.166,"gold");
}
function centralMonitor(k:ProductionKit,level:number){
 labBench(k);
 const h=1.23+.10*(level-1);
 for(const x of [-.49,0,.49]){
  k.box(.09,.30,.13,x,h-.18,-.16,"steel");k.box(.45,.34,.11,x,h,-.14,"graphite");k.box(.40,.27,.025,x,h,-.073,"screen");
  for(let i=0;i<5;i++)k.box(.047,.018+(i%3)*.016,.025,x-.15+i*.073,h-.06+(i%2)*.07,-.057,i===2?"gold":"teal");
  k.box(.31,.043,.19,x,.71,.24,"graphite");for(let i=0;i<4;i++)k.box(.043,.023,.022,x-.11+i*.07,.744,.25,"ivory");
 }
 k.status(.69,h-.12,-.07);k.box(.13,.15,.14,.64,.77,.32,"teal");
}
function officeChair(k:ProductionKit,x:number,z:number,reverse=false){
 k.cyl(.045,.27,x,.27,z,"steel");k.cyl(.19,.035,x,.15,z,"graphite");
 k.box(.29,.085,.29,x,.43,z,"teal");
 k.box(.29,.31,.07,x,.59,z+(reverse?.145:-.145),"teal");
 for(const dx of [-.17,.17]){k.box(.035,.13,.035,x+dx,.51,z,"steel");k.box(.065,.035,.23,x+dx,.58,z,"graphite");}
}
function desk(k:ProductionKit,patent=false){
 k.base();k.box(1.48,.085,.65,0,.68,-.16,"wood");
 for(const x of [-.65,.65])k.box(.07,.53,.58,x,.39,-.16,"graphite");
 k.box(.36,.44,.54,-.42,.39,-.16,"ivory");for(const y of [.29,.45,.58]){k.box(.30,.12,.026,-.42,y,.125,"wood");k.box(.13,.027,.02,-.42,y,.147,"steel");}
 k.box(.10,.19,.09,.19,.82,-.26,"steel");k.box(.52,.32,.085,.19,1.05,-.27,"graphite");k.box(.46,.26,.018,.19,1.05,-.216,"screen");
 k.box(.31,.035,.13,.19,.745,.03,"graphite");k.box(.078,.035,.11,.43,.745,.04,"ivory");
 for(const x of [-.44,-.30]){k.box(.15,.06,.22,x,.755,-.04,patent?"teal":"ivory");k.box(.13,.009,.19,x,.79,-.04,"ivory");}
 if(patent){for(let i=0;i<4;i++)k.box(.08,.31,.19,-.60+i*.09,.86,-.35,i%2?"teal":"gold");}
 officeChair(k,.16,.37,true);k.status(.40,.93,-.21);
}
function meeting(k:ProductionKit){
 k.base(1.70,1.32);k.box(1.10,.09,.54,0,.70,0,"wood");
 for(const x of [-.43,.43])k.box(.12,.52,.34,x,.40,0,"graphite");
 for(const x of [-.32,.32]){officeChair(k,x,.44,true);officeChair(k,x,-.44,false);}
 for(const x of [-.32,.32])for(const z of [-.14,.14]){k.box(.18,.024,.15,x,.758,z,"ivory");k.box(.11,.009,.10,x,.776,z,"gold");}
 k.box(.22,.045,.16,0,.768,0,"graphite");k.status(.0,.795,.05);
}
function lockers(k:ProductionKit){
 k.base();
 for(const x of [-.55,0,.55]){
  k.box(.48,1.38,.49,x,.84,-.22,"ivory");
  k.box(.44,1.26,.045,x,.84,.05,"teal");
  for(let i=0;i<4;i++)k.box(.27,.025,.02,x,1.31-i*.045,.083,"graphite");
  k.box(.055,.20,.035,x+.13,.78,.09,"steel");k.box(.14,.07,.022,x,1.17,.082,"ivory");
 }
 k.box(1.40,.07,.34,0,.45,.30,"wood");
 for(const x of [-.58,.58])k.box(.065,.30,.29,x,.27,.30,"steel");
 k.status(.69,1.42,.07);
}
function accessStation(k:ProductionKit){
 k.base();
 k.box(.52,1.28,.45,-.48,.78,-.18,"ivory");k.box(.43,.29,.035,-.48,1.19,.06,"graphite");
 k.box(.33,.19,.025,-.48,1.19,.085,"screen");k.box(.18,.10,.045,-.48,.83,.07,"teal");k.status(-.28,1.00,.085);
 for(const x of [.03,.66]){k.box(.12,.94,.18,x,.61,.03,"steel");k.box(.14,.065,.19,x,1.11,.03,"teal");}
 k.cyl(.028,.56,.35,.82,.03,"steel").rotation.z=Math.PI/2;
 k.box(.57,.30,.045,.35,.70,.03,"glass");
 for(const z of [-.38,.40])k.box(.64,.025,.06,.35,.15,z,"gold");
 for(const x of [-.65,-.31])k.box(.08,.08,.08,x,.22,-.18,"graphite");
}
function quarantineCage(k:ProductionKit){
 k.base();
 for(const x of [-.72,.72])for(const z of [-.42,.42])k.box(.065,1.38,.065,x,.84,z,"graphite");
 for(const y of [.23,1.52])for(const z of [-.42,.42])k.box(1.48,.055,.055,0,y,z,"gold");
 for(const y of [.23,1.52])for(const x of [-.72,.72])k.box(.055,.055,.88,x,y,0,"gold");
 for(const x of [-.60,-.36,-.12,.12,.36,.60])k.box(.024,1.23,.024,x,.87,-.42,"steel");
 for(const z of [-.26,0,.26])for(const x of [-.72,.72])k.box(.024,1.23,.024,x,.87,z,"steel");
 for(const x of [-.40,.12,.48]){k.box(.31,.37,.45,x,.37,-.07,"gold");k.box(.15,.065,.018,x,.42,.165,"ivory");}
 k.box(.56,.06,.045,-.36,.98,.42,"gold");k.box(.035,.72,.035,-.05,.78,.42,"graphite");k.box(.10,.12,.07,-.08,.88,.45,"steel");k.status(.67,1.43,.43);
}
function lotRegistry(k:ProductionKit){
 labBench(k);
 for(const x of [-.58,-.34,-.10]){k.box(.19,.45,.35,x,.94,-.24,"teal");k.box(.14,.075,.025,x,1.02,-.05,"ivory");k.box(.032,.032,.025,x,.83,-.05,"steel");}
 k.box(.34,.24,.14,.42,1.18,-.16,"graphite");k.box(.29,.18,.025,.42,1.18,-.076,"screen");k.box(.10,.23,.10,.42,.91,-.16,"steel");
 k.box(.32,.08,.27,.38,.76,.25,"ivory");k.box(.22,.018,.18,.38,.81,.25,"gold");
 for(const x of [-.52,-.30]){k.box(.18,.07,.24,x,.735,.23,"wood");k.box(.15,.012,.20,x,.777,.23,"ivory");}
 k.status(.58,1.11,-.07);
}
function loadingDock(k:ProductionKit){
 k.base(1.70,1.20);
 k.box(1.54,.20,.64,0,.25,-.21,"steel");
 for(const x of [-.73,.73])k.box(.09,1.18,.10,x,.84,-.48,"gold");
 k.box(1.53,.10,.10,0,1.42,-.48,"gold");k.box(1.32,1.03,.06,0,.87,-.49,"graphite");
 for(let i=0;i<9;i++)k.box(1.22,.025,.035,0,.41+i*.105,-.445,"steel");
 k.box(1.37,.07,.48,0,.33,.31,"graphite");
 for(const x of [-.58,0,.58])k.box(.11,.032,.40,x,.38,.31,"gold");
 for(const x of [-.40,.29]){k.box(.47,.08,.40,x,.40,-.12,"wood");k.box(.40,.28,.34,x,.58,-.12,"gold");k.box(.17,.07,.025,x,.64,.06,"ivory");}
 k.status(.73,1.26,-.40);
}
function logger(k:ProductionKit){
 labBench(k);
 for(const x of [-.50,-.04]){k.box(.39,.42,.46,x,.91,-.09,"ivory");k.box(.35,.34,.035,x,.91,.16,"teal");k.box(.15,.075,.022,x,1.03,.19,"screen");k.box(.035,.14,.035,x+.13,.89,.19,"steel");}
 k.box(.36,.29,.13,.50,1.23,-.16,"graphite");k.box(.30,.23,.02,.50,1.23,-.082,"screen");
 k.box(.09,.29,.10,.50,.94,-.16,"steel");
 for(const x of [-.42,-.18,.06]){k.box(.14,.085,.16,x,.75,.32,"graphite");k.box(.10,.035,.025,x,.78,.407,"screen");}
 k.pipe([[.50,1.09,-.08],[.50,.79,.06],[.06,.79,.32]],.012,"teal");k.status(.64,1.13,-.08);
}
function dossierArchive(k:ProductionKit,level:number){
 k.base();const h=1.27+.18*(level-1);
 for(const x of [-.49,0,.49]){
  k.box(.45,h,.62,x,.14+h/2,-.12,"wood");
  for(let j=0;j<level+2;j++){
   const y=.23+j*(h-.17)/(level+1);
   k.box(.40,.045,.63,x,y,-.10,"graphite");
   if(j<level+1)for(let i=0;i<4;i++){const bx=x-.145+i*.095;k.box(.077,.19,.28,bx,y+.12,.02,i%2?"ivory":"teal");k.box(.045,.055,.016,bx,y+.14,.169,"gold");}
  }
 }
 k.box(.30,.08,.33,.48,.30,.35,"wood");k.box(.18,.035,.19,.48,.36,.35,"ivory");k.status(.64,h+.10,.18);
}
function palletJack(k:ProductionKit){
 k.base();
 k.baked("motor",palletMotor);
 for(const x of [-.488,-.063])k.baked("parcel",parcel).position.set(x,.444,0);
 for(const side of [-1,1]){
  k.cyl(.071,.104,-.578,.212,side*.267,"graphite").rotation.x=Math.PI/2;
  k.cyl(.13,.129,.482,.269,side*.299,"graphite").rotation.x=Math.PI/2;
  k.cyl(.065,.14,.482,.269,side*.299,"steel").rotation.x=Math.PI/2;
 }
 k.dockSignals("transpallet",.49,.484,.369);
}
function receiving(k:ProductionKit){
 k.base();
 k.baked("check-in",checkIn);
 k.baked("parcel",parcel).position.set(-.35,.807,.132);
 k.box(.422,.272,.02,.416,.976,.008,"screen");
 k.dockSignals("accettazione",0,.367,.494);
}
function temperatureAlarm(k:ProductionKit){
 k.base();
 k.baked("cold-alarm",coldAlarm).name="cold-monitor";
 k.inset(.858,.418,.012,-.205,1.015,-.032,"screen");
 k.cyl(.112,.168,.535,1.252,-.242,"lamp");
 k.status(.147,.748,.016);
 for(let row=0;row<2;row++)for(let col=0;col<6;col++){
  const highlight=col===5;
  k.inset(.108,.047,.096,-.565+.144*col,.734,.162+row*.138,
   highlight?(row===0?"teal":"gold"):"graphite");
 }
}
function analyticalBench(k:ProductionKit){
 k.baked("study-base",studyBase);
 k.baked("canopy",chemCanopy);
 k.box(.35,.222,.019,-.442,.881,-.037,"screen");
 k.studyTrim("banco");
}
function gowningBench(k:ProductionKit){
 k.base();k.box(1.48,.08,.42,0,.49,.10,"steel");
 for(const x of [-.59,.59])k.box(.09,.35,.37,x,.28,.10,"graphite");
 k.box(1.44,.97,.30,0,.68,-.35,"ivory");k.box(1.45,.07,.33,0,1.19,-.35,"teal");
 for(const x of [-.52,-.17,.17,.52]){
  k.box(.25,.33,.23,x,.99,-.34,"teal");k.box(.20,.045,.02,x,1.04,-.205,"ivory");
  k.box(.27,.13,.25,x,.68,-.30,"bag");k.box(.27,.035,.23,x,.76,-.28,"ivory");
 }
 for(const x of [-.55,0,.55])k.box(.25,.10,.28,x,.23,.10,"graphite");
 k.status(.65,1.15,-.16);
}
function sampleArchive(k:ProductionKit,kind:"stability"|"imp"|"tmf"){
 k.base();const paper=kind==="tmf";
 for(const x of [-.49,0,.49]){
  k.box(.45,1.36,.71,x,.82,-.10,paper?"wood":"ivory");
  for(const y of [.30,.65,1.0,1.45])k.box(.42,.045,.72,x,y,-.09,"steel");
  for(const y of [.39,.74,1.09])for(const dx of [-.11,.11]){
   if(kind==="stability")sampleVial(k,x+dx,y-.03,.23);
   else{k.box(.18,.22,.34,x+dx,y+.035,.18,paper?"teal":"gold");k.box(.11,.06,.018,x+dx,y+.07,.362,"ivory");}
  }
 }
 if(kind==="imp"){k.box(1.44,.95,.03,0,.85,.39,"glass");for(const x of [-.68,.68])k.box(.045,1.16,.045,x,.87,.41,"teal");}
 k.status(.63,1.42,.39);
}
function dispensing(k:ProductionKit,automated:boolean){
 labBench(k);
 for(const x of [-.52,-.13,.26]){
  k.box(.32,.65,.43,x,1.04,-.22,"ivory");
  for(const y of [.86,1.09,1.31]){
   k.box(.27,.16,.03,x,y,.012,"teal");k.box(.15,.03,.02,x,y+.015,.036,"steel");
  }
 }
 if(automated){
  k.box(.56,.14,.41,-.14,.80,.22,"graphite");
  for(const x of [-.32,-.13,.06]){k.box(.15,.05,.22,x,.89,.23,"ivory");k.box(.11,.015,.12,x,.925,.23,"gold");}
  k.box(.45,.065,.30,-.14,1.07,.21,"glass");
 }else for(const x of [-.49,-.25,-.01,.23])sampleVial(k,x,.70,.27);
 k.box(.29,.25,.13,.56,1.30,-.16,"graphite");k.box(.24,.18,.02,.56,1.30,-.085,"screen");
 k.box(.09,.39,.09,.56,.96,-.16,"steel");k.status(.66,1.18,-.07);
}
function clinicalOffice(k:ProductionKit,stats:boolean){
 desk(k,false);
 k.box(.09,.19,.09,-.25,.84,-.24,"steel");k.box(.42,.30,.085,-.25,1.08,-.24,"graphite");k.box(.36,.24,.02,-.25,1.08,-.185,"screen");
 if(stats){for(let i=0;i<5;i++){const h=.035+(i%3)*.035;k.box(.04,h,.018,-.38+i*.065,1.0+h/2,-.169,"teal");}}
 else{for(let i=0;i<3;i++){k.box(.10,.19,.23,-.59+i*.105,.82,.04,"teal");k.box(.065,.055,.015,-.59+i*.105,.86,.163,"gold");}}
}
function welfareArmchair(k:ProductionKit){
 // Curved wing chair with a channelled back, brass piping and tapered stance.
 for(const x of [-.38,.38])for(const z of [-.28,.28]){
   const leg=k.box(.075,.20,.075,x,.105,z,"wood");
   leg.rotation.z=Math.sign(x)*.13;
   k.cyl(.044,.045,x*1.03,.024,z,"gold");
 }
 k.box(.99,.10,.80,0,.175,0,"wood");
 k.box(.78,.12,.67,0,WELFARE_SEAT_TOP-.06,.055,"gold");
 k.box(.88,.81,.14,0,.63,-.344,"velvet").rotation.x=-.11;
 for(let i=-2;i<=2;i++){
   const x=i*.15;
   k.box(.146,.64-.024*Math.abs(i),.13,x,.68,-.26,"velvet").rotation.x=-.11;
   k.dome(.024,.024,x,.68,-.192,"gold");
 }
 for(const side of [-1,1]){
   k.box(.15,.43,.84,.447*side,.415,0,"velvet");
   k.box(.16,.065,.75,.447*side,.64,.04,"wood");
   k.box(.14,.57,.29,.41*side,.73,-.235,"velvet").rotation.z=side*.09;
   k.box(.016,.32,.018,.446*side,.413,.425,"gold");
 }
}
function readingCorner(k:ProductionKit){
 welfareArmchair(k);
 k.cyl(.16,.055,-.72,.03,-.21,"wood");
 k.cyl(.021,1.22,-.72,.65,-.21,"gold");
 k.cyl(.18,.22,-.72,1.24,-.21,"ivory");
 k.cyl(.185,.022,-.72,1.14,-.21,"gold");
 k.box(.37,.59,.56,.72,.30,0,"wood");
 for(let i=0;i<5;i++)k.box(.051,.28+i%3*.04,.07,.58+.068*i,.22,.29,i%2?"teal":"gold");
 k.box(.40,.05,.60,.72,.61,0,"gold");
 for(const side of [-1,1]){
   const x=.72+.095*side;
   k.box(.19,.035,.32,x,.666,.085,"teal").rotation.z=.22*side;
   k.box(.18,.04,.30,x,.702,.085,"ivory").rotation.z=.22*side;
   for(let j=0;j<4;j++)k.box(.12,.006,.009,x,.724,j*.045,"graphite").rotation.z=.22*side;
 }
 k.box(.03,.012,.20,.72,.716,.17,"velvet");
}
function welfareSofa(k:ProductionKit){
 k.box(1.70,.10,.80,0,.14,0,"wood");k.box(1.70,.44,.17,0,.59,-.34,"teal");
 for(const x of [-.77,.77]){k.box(.16,.33,.79,x,.43,0,"teal");for(const z of [-.28,.28])k.box(.09,.17,.09,x,.085,z,"graphite");}
 for(const x of [-.37,.37]){k.box(.67,.12,.60,x,WELFARE_SEAT_TOP-.06,.025,"bag");k.box(.60,.28,.16,x,.58,-.26,"teal");}
}
function welfareCoffee(k:ProductionKit){
 k.box(.80,.89,.62,0,.445,0,"graphite");k.box(.74,.26,.055,0,.73,.33,"teal");k.box(.39,.17,.04,0,.74,.37,"screen");
 for(const x of [-.16,0,.16])k.box(.065,.045,.02,x,.60,.37,"ivory");
 k.box(.58,.30,.055,0,.36,.33,"steel");k.box(.51,.035,.28,0,.22,.41,"graphite");k.cyl(.055,.11,0,.31,.43,"ivory");k.status(.28,.78,.37);
}
function lectern(k:ProductionKit){
 k.base();
 k.box(1.48,.10,.72,0,.73,-.12,"wood");
 for(const x of [-.61,.61])k.box(.12,.55,.62,x,.41,-.12,"teal");
 k.box(1.25,.36,.04,0,.49,-.41,"ivory");
 k.box(.1,.45,.12,0,.95,-.31,"steel");
 k.box(1.12,.64,.10,0,1.22,-.31,"graphite");
 k.box(1.01,.53,.025,0,1.22,-.25,"screen");
 for(let i=0;i<4;i++)k.box(.09,.08+.08*i,.016,-.38+i*.14,1.05+i*.04,-.23,i===3?"gold":"bag");
 for(let i=0;i<3;i++)k.box(.29-i*.04,.025,.02,.26,1.35-i*.09,-.23,"ivory");
 k.box(.49,.04,.18,0,.80,.07,"graphite");
 for(let i=0;i<3;i++)k.box(.3,.055,.22,-.51,.807+i*.055,.07,i===1?"gold":"bag");
 officeChair(k,0,.36,true);
 k.status(.45,.74,.25);
}
function chalkboard(k:ProductionKit){
 for(const x of [-.64,.64]){
  k.box(.12,.08,1.03,x,.14,0,"steel");
  for(const z of [-.4,.4])k.cyl(.078,.08,x,.078,z,"graphite").rotation.x=Math.PI/2;
  k.box(.07,1.6,.07,x,.9,0,"steel");
 }
 k.box(1.73,1.02,.105,0,1.18,0,"wood");
 for(const side of [-1,1]){
  k.box(1.62,.92,.026,0,1.18,side*.063,"teal");
  for(let i=0;i<4;i++){
   k.box(.07,.07,.012,-.64,1.46-.18*i,side*.083,i===1?"gold":"bag");
   k.box(.49-.06*i,.024,.012,-.29,1.46-.18*i,side*.083,"ivory");
   k.box(.08,.14+i*.11,.015,.15+i*.14,1.0+i*.055,side*.083,"bag");
  }
 }
 k.box(1.56,.055,.22,0,.69,.08,"wood");
 k.box(.24,.065,.09,.43,.75,.115,"graphite");
 k.status(-.55,.69,.2);
}
function arrivalPlanner(k:ProductionKit){
 k.base();
 k.baked("dispatch",dispatch);
 k.box(.309,.019,.265,.423,.822,.196,"screen");
 k.dockSignals("pianificatore",.366,.285,.484);
}
function renewalDesk(k:ProductionKit){
 k.base();
 for(const x of [-.61,.61]){
   k.box(.093,1.43,.094,x,.83,-.31,"graphite");
   k.box(.15,.55,.65,x,.39,.015,"wood");
 }
 k.box(1.54,.073,.82,0,.7,0,"wood");
 k.box(1.46,.795,.12,0,1.223,-.32,"teal");
 k.box(1.36,.62,.034,0,1.177,-.24,"ivory");
 for(let i=0;i<7;i++){
   const x=(i-3)*.182;
   k.box(.151,.049,.045,x,1.537,-.23,"gold");
   for(let j=0;j<3;j++){
     const y=1.37-j*.19;
     k.box(.15,.154,.032,x,y,-.197,(i+j*2)%5===0?"gold":"bag");
     k.box(.095,.023,.022,x,y,-.174,"teal");
   }
 }
 for(const x of [-.17,.17]){
   k.box(.32,.048,.419,x,.762,.113,"teal");
   k.box(.286,.045,.388,x,.793,.113,"ivory");
   for(let i=0;i<4;i++)k.box(.21,.009,.017,x,.821,i*.067,"steel");
 }
 k.cyl(.104,.178,.561,.825,.171,"gold");k.status(-.59,1.54,-.185);
}
function serviceCounter(k:ProductionKit,espresso:boolean){
 k.base();
 k.box(1.48,.63,.77,0,.427,0,"wood");
 for(let i=0;i<9;i++)k.box(.132,.53,.035,(i-4)*.154,.426,.398,i%2?"wood":"gold");
 k.box(1.59,.094,.92,0,.784,0,"ivory");
 if(espresso){
  k.box(1.16,.11,.68,-.08,.88,-.04,"graphite");
  k.box(1.10,.57,.23,-.08,1.15,-.27,"steel");
  k.box(1.24,.235,.59,-.08,1.37,-.07,"teal");
  for(const x of [-.36,.18]){
   k.cyl(.084,.105,x,1.212,.09,"graphite");
   k.box(.217,.04,.05,x+.097,1.18,.1,"wood");
   k.cyl(.082,.122,x,1,.09,"ivory");
   k.cyl(.065,.01,x,1.061,.09,"wood");
   for(const off of [-.085,0,.085])k.box(.048,.049,.027,x+off,1.38,.235,off?"ivory":"gold");
   k.cyl(.10,.12,x,1.55,-.03,"ivory");
  }
  k.status(.44,1.37,.23);
 }else{
  k.box(.74,.04,.44,-.28,.862,.046,"teal");
  for(const x of [-.486,-.28,-.074]){
   k.cyl(.096,.03,x,.903,.08,"ivory");
   k.cyl(.07,.119,x,.977,.08,"gold");
   k.cyl(.054,.01,x,1.038,.08,"wood");
  }
  k.box(.106,.29,.12,.43,.965,-.12,"steel");
  k.box(.394,.29,.057,.43,1.17,-.1,"graphite");
  k.box(.336,.22,.025,.43,1.17,-.06,"screen");
  k.status(.43,1.025,-.03);
 }
}
function recruitment(k:ProductionKit,screen:boolean){
 if(screen){
  desk(k);
  k.box(.543,.475,.075,-.413,1.085,-.285,"teal");
  for(const x of [-.536,-.29]){
   k.box(.208,.365,.035,x,1.09,-.231,"ivory");
   k.box(.122,.129,.034,x,1.157,-.206,"gold");
   for(const y of [.975,1.028])k.box(.137,.023,.024,x,y,-.206,"graphite");
  }
 }else{
  k.base();
  k.box(1.39,.078,.52,0,.7,0,"wood");
  for(const x of [-.59,.59])k.box(.069,.57,.43,x,.39,0,"teal");
  officeChair(k,.17,.437,true);officeChair(k,-.17,-.437,false);
  for(const x of [-.18,.18]){
   k.box(.262,.038,.34,x,.762,0,x<0?"gold":"teal");
   k.box(.213,.012,.29,x,.79,0,"ivory");
   for(const z of [-.075,-.02,.04])k.box(.15,.009,.021,x,.802,z,"steel");
  }
  k.cyl(.092,.18,-.529,.83,0,"ivory");k.cyl(.022,.36,-.529,1.08,0,"teal");k.box(.26,.196,.05,-.529,1.275,0,"gold");k.box(.2,.133,.026,-.529,1.275,.033,"ivory");k.status(.53,.755,0);
 }
}

function shiftBoard(k:ProductionKit){
 for(const x of [-.68,.68]){
   k.box(.14,.08,1.04,x,.055,0,"graphite");
   k.box(.072,1.6,.074,x,.83,0,"steel");
   for(const z of [-.39,.39])k.box(.16,.045,.095,x,.103,z,"gold");
 }
 k.box(1.63,1.10,.14,0,1.14,0,"graphite");
 k.box(1.52,.95,.032,0,1.145,.08,"ivory");
 for(let i=0;i<5;i++){
   const x=(i-2)*.29;
   k.box(.258,.12,.033,x,1.51,.115,i===1?"gold":"teal");
   for(let j=0;j<3;j++){
     const y=1.30-j*.235;
     k.box(.246,.19,.04,x,y,.113,(i+2*j)%3===0?"gold":"bag");
     k.box(.16,.027,.02,x,y+.035,.145,"graphite");
     k.box(.106,.021,.02,x-.026,y-.032,.145,"teal");
   }
 }
 k.box(1.63,.045,.27,0,.60,.085,"steel");k.status(.65,.60,.23);
}
function certificateDesk(k:ProductionKit){
 k.base();k.box(1.55,.09,.92,0,.79,0,"wood");
 for(const x of [-.55,.55]){
   k.box(.34,.61,.77,x,.44,0,"teal");
   for(let i=0;i<3;i++){
     k.box(.31,.17,.04,x,.257+i*.18,.403,"wood");
     k.box(.16,.029,.035,x,.26+i*.18,.438,"gold");
   }
 }
 k.box(1.48,.67,.085,0,1.17,-.41,"teal");
 for(const x of [-.48,0,.48]){
   k.box(.396,.48,.045,x,1.18,-.34,"gold");
   k.box(.34,.425,.025,x,1.18,-.294,"ivory");
   for(let j=0;j<3;j++)k.box(.22-j*.03,.019,.016,x,1.30-j*.056,-.27,"teal");
   k.cyl(.052,.026,x,1.069,-.261,"gold").rotation.x=Math.PI/2;
 }
 k.box(.5,.022,.34,-.16,.85,.18,"ivory");
 k.cyl(.077,.058,.24,.87,.19,"graphite");k.cyl(.032,.16,.24,.966,.19,"wood");
 k.dome(.064,.046,.24,1.06,.19,"gold");
 k.console(.54,1.0,.03,.35);
}
function sharedDesk(k:ProductionKit,tutor:boolean){
 const finish=tutor?"wood":"teal";
 for(const x of [-.7,.7]){
   k.box(.068,.68,.60,x,.35,-.28,"graphite");
   k.box(.14,.055,.69,x,.03,-.28,"steel");
 }
 k.box(1.63,.085,.73,0,.70,-.27,finish);
 k.box(1.59,.05,.058,0,.65,.075,"gold");
 for(const x of [-.4,.4]){
   k.box(.46,.095,.38,x,WELFARE_SEAT_TOP-.0475,.48,tutor&&x>0?"gold":"teal");
   k.box(.46,.30,.065,x,.50,.65,finish);
   for(const dx of [-.16,.16])for(const dz of [-.13,.13])k.box(.048,.25,.048,x+dx,.13,.48+dz,"graphite");
   k.box(.43,.025,.32,x,.76,-.132,"ivory");
   for(let j=0;j<4;j++)k.box(.18+.023*j,.008,.013,x,.775,-.212+.047*j,"teal");
 }
 if(tutor){
   k.box(1.44,.69,.08,0,1.15,-.55,"wood");
   k.box(1.37,.62,.03,0,1.15,-.49,"teal");
   for(let j=0;j<3;j++){
     k.box(.48-j*.07,.026,.018,-.27,1.32-j*.12,-.454,"ivory");
     k.box(.09,.15+j*.1,.024,.15+j*.145,1.03+j*.05,-.454,"gold");
   }
   k.box(.38,.09,.16,.45,.805,-.395,"gold");
 }else{
   for(const x of [-.4,.4]){
     k.box(.075,.4,.06,x,.95,-.5,"steel");
     k.box(.65,.39,.09,x,1.17,-.46,"graphite");
     k.box(.58,.316,.025,x,1.17,-.397,"screen");
     for(let j=0;j<5;j++)k.box(.073,.055,.016,x-.196+j*.098,1.17+.085*Math.cos(j+3*x),-.37,j%2?"teal":"gold");
     k.cyl(.065,.067,x+.24,.775,-.24,"gold");
   }
 }
 k.status(0,.70,.108);
}
function simulator(k:ProductionKit){
 k.base();
 k.box(1.48,.58,.84,0,.44,0,"teal");
 k.box(1.58,.12,.96,0,.78,0,"ivory");
 k.box(1.38,.73,.18,0,1.17,-.28,"graphite");
 for(const x of [-.33,.33]){
  k.box(.58,.47,.045,x,1.22,-.18,"screen");
  for(let i=0;i<5;i++)k.box(.073,.045,.02,x-.2+i*.1,1.21+.1*Math.sin(i+x*5),-.145,"gold");
  k.cyl(.095,.065,x,.87,.27,"graphite");
  k.cyl(.025,.18,x,.98,.27,"steel");
  k.cyl(.065,.08,x,1.08,.27,"gold");
  for(let i=0;i<3;i++)k.box(.06,.03,.075,x-.09+.09*i,.86,.06,"teal");
  k.box(.42,.36,.035,x,.45,.43,"graphite");
  for(let i=0;i<3;i++)k.box(.32,.021,.025,x,.36+i*.08,.46,"steel");
 }
 k.status(0,.78,.49);
}
function welfareTable(k:ProductionKit){
 k.box(1.40,.08,.66,0,.78,0,"wood");for(const x of [-.54,.54])for(const z of [-.23,.23])k.box(.075,.73,.075,x,.365,z,"graphite");
 for(const x of [-.36,.36])for(const z of [-.64,.64]){
  k.box(.43,.09,.38,x,WELFARE_SEAT_TOP-.045,z,"teal");k.box(.43,.33,.065,x,.48,z+Math.sign(z)*.18,"teal");
  for(const dx of [-.14,.14])for(const dz of [-.12,.12])k.box(.05,WELFARE_SEAT_TOP-.09,.05,x+dx,(WELFARE_SEAT_TOP-.09)/2,z+dz,"graphite");
  k.box(.24,.025,.18,x,.835,Math.sign(z)*.18,"ivory");k.cyl(.04,.10,x+.12,.90,Math.sign(z)*.11,"bag");
 }
}
function welfareCounter(k:ProductionKit){
 k.box(1.65,.78,.67,0,.39,0,"teal");k.box(1.71,.075,.73,0,.82,0,"ivory");
 for(const x of [-.5,0,.5]){k.box(.45,.44,.035,x,.43,.35,"wood");k.box(.16,.026,.025,x,.60,.38,"steel");k.box(.37,.07,.39,x,.91,0,"steel");k.box(.28,.04,.30,x,.96,0,"gold");}
 k.box(1.58,.26,.045,0,1.08,-.30,"glass");k.status(.67,.94,.33);
}
function rapidAnalyzer(k:ProductionKit){
 k.base(1.62,1.12);
 k.box(1.50,.56,.86,0,.42,0,"ivory");
 for(const x of [-.36,.36]){
   k.box(.64,.30,.045,x,.42,.44,"teal");
   k.box(.20,.032,.038,x,.46,.475,"steel");
 }
 k.box(1.58,.08,.94,0,.74,0,"steel");
 // Left optical hood with translucent viewing pane and top spinning rotor.
 k.box(.66,.54,.08,-.36,1.05,-.32,"ivory");
 for(const x of [-.65,-.07])k.box(.08,.54,.62,x,1.05,-.05,"ivory");
 k.box(.68,.12,.68,-.36,1.35,-.05,"teal");
 k.box(.52,.44,.035,-.36,1.05,.25,"glass");
 k.drive(-0.36,1.49,-0.06);
 // Right express sample lane ("corsia corta") with golden rails and 4 vials.
 k.box(.68,.06,.30,.36,.81,.12,"graphite");
 for(const z of [-.02,.26])k.box(.70,.05,.035,.36,.85,z,"gold");
 for(let i=0;i<4;i++){
   const x=.14+i*.145;
   k.cyl(.042,.16,x,.92,.12,"ivory");
   k.cyl(.046,.045,x,1.02,.12,"gold");
 }
 // Upright telemetry gantry with progress bars and status lamp.
 for(const x of [.14,.58])k.box(.055,.46,.06,x,1.01,-.26,"steel");
 k.box(.62,.38,.09,.36,1.28,-.26,"graphite");
 k.box(.52,.28,.025,.36,1.28,-.205,"screen");
 for(let i=0;i<3;i++){
   k.box(.10,.055+i*.05,.02,.20+i*.14,1.22+i*.025,-.185,i===2?"gold":"teal");
 }
 k.status(.58,1.34,-.19);
}
function selfCheckUnit(k:ProductionKit){
 k.base(1.56,1.08);
 k.box(1.46,.58,.82,0,.43,0,"graphite");
 for(const x of [-.34,.34]){
   k.box(.58,.44,.04,x,.43,.42,"ivory");
   k.box(.18,.03,.035,x,.50,.45,"gold");
 }
 k.box(1.54,.08,.90,0,.76,0,"ivory");
 // Left glass-enclosed calibration chamber with stepped reference standards.
 for(const x of [-.64,-.12])for(const z of [-.24,.24])k.box(.05,.72,.05,x,1.16,z,"steel");
 k.box(.58,.06,.54,-.38,.83,0,"teal");
 k.box(.58,.12,.54,-.38,1.52,0,"teal");
 k.box(.50,.60,.04,-.38,1.16,-.22,"ivory");
 k.box(.50,.60,.03,-.38,1.16,.24,"glass");
 for(let i=0;i<3;i++){
   const x=-.54+i*.16,h=.16+i*.09;
   k.cyl(.052,h,x,.86+h/2,0,"steel");
   k.cyl(.056,.035,x,.86+h+.018,0,"gold");
 }
 k.drive(-.38,1.66,0);
 // Right countdown tower displaying active coverage bars.
 k.box(.62,.82,.56,.36,1.21,-.08,"teal");
 k.box(.52,.42,.08,.36,1.34,.21,"graphite");
 k.box(.44,.32,.024,.36,1.34,.26,"screen");
 for(let i=0;i<4;i++){
   k.box(.075,.06+.045*i,.02,.21+i*.10,1.26+.022*i,.28,i<3?"ivory":"gold");
 }
 k.box(.44,.05,.18,.36,.84,.28,"graphite");
 for(let i=0;i<3;i++)k.box(.075,.025,.05,.24+i*.12,.875,.28,"steel");
 k.status(.36,1.64,.16);
}
function recoveryPod(k:ProductionKit){
 k.base(1.62,1.12);
 // Sculpted ivory lounger frame with teal padded cushions and leg rest.
 k.box(1.48,.22,.78,0,.25,-.02,"wood");
 k.box(1.36,.16,.66,0,.40,-.02,"ivory");
 // Reclined backrest & contoured headrest on the left.
 k.box(.46,.32,.66,-.46,.56,-.02,"teal");
 k.box(.18,.12,.42,-.58,.75,-.02,"ivory");
 // Leg bolster & soft blanket accent on the right.
 k.box(.44,.14,.62,.40,.52,-.02,"teal");
 k.box(.26,.06,.56,.12,.51,-.02,"gold");
 // Curved canopy arch + acoustic privacy side fin at the back.
 for(const x of [-.66,.66])k.box(.08,1.12,.08,x,.78,-.36,"steel");
 k.box(1.42,.12,.14,0,1.38,-.36,"teal");
 for(let i=0;i<5;i++)k.box(.06,.05,.52,-.50+i*.25,1.40,-.10,"wood");
 k.box(.94,.62,.04,-.12,.92,-.40,"glass");
 // Overhead relaxation ring rotor.
 k.drive(-.42,1.52,-.08);
 // Side table with towel roll and status beacon.
 k.box(.30,.46,.30,.64,.40,.30,"ivory");
 k.cyl(.055,.16,.64,.71,.30,"bag");
 k.status(.64,1.38,-.26);
}
function appointmentConsole(k:ProductionKit){
 k.base(1.56,1.08);
 k.box(1.46,.62,.76,0,.45,-.04,"wood");
 for(const x of [-.34,.34]){
  k.box(.62,.46,.045,x,.44,.36,"ivory");
  k.box(.20,.03,.035,x,.50,.40,"gold");
 }
 k.box(1.54,.08,.86,0,.78,-.04,"ivory");
 // Wide glass reception divider and twin scheduling screen.
 k.box(1.42,.48,.04,0,1.06,-.32,"glass");
 for(const x of [-.36,.36])k.box(.055,.52,.06,x,1.08,-.32,"steel");
 k.box(.74,.48,.09,-.16,1.12,-.08,"graphite");
 k.box(.64,.38,.025,-.16,1.12,-.02,"screen");
 for(let i=0;i<4;i++){
  k.box(.11,.055+.045*i,.02,-.36+i*.13,1.02+.02*i,.005,i===2?"gold":"teal");
 }
 // Right brass check-in tray & stacked appointment cards.
 k.box(.34,.04,.24,.46,.84,.08,"gold");
 for(let i=0;i<3;i++)k.box(.24,.025,.16,.46,.875+i*.028,.08,"ivory");
 k.drive(.46,1.16,-.18);
 k.status(.46,1.34,-.24);
}
function gameTable(k:ProductionKit){
 // Warm wooden cooperative board-game table with two opposite grounded chairs (z = ±0.58).
 k.box(1.38,.08,.68,0,.74,0,"wood");
 for(const x of [-.52,.52])for(const z of [-.24,.24])k.box(.07,.70,.07,x,.35,z,"graphite");
 // Inlaid game board, colored quadrants, and pawns.
 k.box(.76,.025,.48,0,.795,0,"ivory");
 for(const [dx,dz,mat] of [[-.18,-.10,"teal"],[.18,-.10,"gold"],[-.18,.10,"gold"],[.18,.10,"teal"]] as const){
  k.box(.30,.02,.18,dx,.81,dz,mat);
 }
 for(const [px,pz,mat] of [[-.22,-.08,"graphite"],[.22,.08,"graphite"],[-.06,.06,"bag"],[.06,-.06,"bag"]] as const){
  k.cyl(.03,.08,px,.86,pz,mat);
 }
 // Side card trays.
 for(const x of [-.52,.52])k.box(.14,.03,.24,x,.795,0,"gold");
 // Two opposite chairs matching welfareSeat("tavolo-gioco", 0|1).
 for(const z of [-.58,.58]){
  k.box(.44,.09,.36,0,WELFARE_SEAT_TOP-.045,z,"teal");
  k.box(.44,.32,.055,0,.48,z+Math.sign(z)*.16,"teal");
  for(const dx of [-.15,.15])for(const dz of [-.12,.12]){
   k.box(.05,WELFARE_SEAT_TOP-.09,.05,dx,(WELFARE_SEAT_TOP-.09)/2,z+dz,"graphite");
  }
 }
}
function arcadeCabinet(k:ProductionKit){
 k.base(1.56,1.08);
 // Lower cabinet base with coin doors.
 k.box(1.42,.82,.74,0,.55,-.10,"teal");
 for(const x of [-.34,.34]){
  k.box(.48,.42,.045,x,.46,.28,"graphite");
  k.box(.12,.06,.03,x-.10,.52,.31,"gold");
  k.box(.12,.06,.03,x+.10,.52,.31,"gold");
 }
 // Control deck protruding forward for twin players.
 k.box(1.46,.12,.40,0,.98,.16,"ivory");
 for(const x of [-.36,.36]){
  k.cyl(.05,.04,x-.14,1.06,.20,"graphite");
  k.cyl(.02,.10,x-.14,1.11,.20,"steel");
  k.cyl(.04,.06,x-.14,1.17,.20,"gold");
  for(let b=0;b<3;b++)k.cyl(.032,.03,x+.02+b*.09,1.06,.16+(b%2)*.07,b===1?"gold":"teal");
 }
 // Upper CRT enclosure and side wings.
 k.box(1.42,.72,.60,0,1.38,-.16,"ivory");
 for(const x of [-.68,.68])k.box(.08,.76,.64,x,1.38,-.16,"teal");
 k.box(1.22,.50,.04,0,1.38,.15,"graphite");
 k.box(1.10,.40,.03,0,1.38,.18,"screen");
 for(let i=0;i<5;i++)k.box(.12,.08+(i%2)*.08,.02,-.38+i*.19,1.32+(i%3)*.05,.20,i%2?"gold":"bag");
 // Lit top marquee hood + status lamp.
 k.box(1.46,.20,.64,0,1.80,-.12,"graphite");
 k.box(1.28,.12,.04,0,1.80,.21,"gold");
 k.status(.58,1.80,.24);
}
function negotiationTable(k:ProductionKit){
 k.base(1.72,1.28);
 // Brass trestle legs and crossbar under walnut conference table.
 for(const x of [-.56,.56]){
  k.box(.08,.64,.56,x,.44,0,"gold");
  k.box(.12,.06,.74,x,.15,0,"graphite");
 }
 k.box(1.18,.07,.10,0,.34,0,"graphite");
 // Beveled walnut table top + inlaid brass trim strip.
 k.box(1.56,.09,.96,0,.78,0,"wood");
 k.box(1.40,.018,.045,0,.832,0,"gold");
 // Two facing upholstered teal chairs.
 for(const z of [-.56,.56]){
  const dir=z>0?1:-1;
  k.box(.48,.07,.38,0,.48,z,"teal");
  k.box(.48,.36,.07,0,.67,z+dir*.16,"teal");
  for(const lx of [-.18,.18])k.cyl(.026,.34,lx,.31,z,"graphite");
 }
 // Dossier binders, pens & ceramic coffee cups on the tabletop.
 k.box(.32,.045,.24,-.38,.85,-.18,"ivory");
 k.box(.30,.045,.22,.38,.85,.18,"teal");
 k.box(.18,.012,.22,-.38,.876,-.18,"gold");
 for(const [cx,cz] of [[-.56,.22],[.56,-.22]] as const){
  k.cyl(.05,.075,cx,.865,cz,"ivory");
  k.cyl(.038,.012,cx,.904,cz,"graphite");
 }
 // Central architectural brass lamp bringing silhouette cleanly into [1.3, 1.6].
 k.cyl(.08,.04,0,.845,0,"graphite");
 k.cyl(.024,.56,0,1.14,0,"gold");
 k.cyl(.18,.09,0,1.44,0,"teal");
 k.box(.24,.035,.12,0,1.39,0,"lamp");
 k.status(.66,.86,.36);
}
function agreementsTerminal(k:ProductionKit){
 k.base(1.56,1.14);
 // Dark slate pedestal base + brass accent plinth.
 k.box(1.22,.16,.86,0,.20,0,"graphite");
 k.box(1.16,.05,.80,0,.30,0,"gold");
 // Twin upright teal kiosk body with front document tray.
 k.box(1.06,.86,.58,0,.75,-.06,"teal");
 k.box(.90,.06,.30,0,.76,.32,"ivory");
 k.box(.54,.035,.20,-.12,.80,.32,"wood");
 k.box(.24,.04,.16,.28,.80,.32,"steel");
 // Slanted consultation header + live telemetry screen.
 k.box(1.14,.62,.42,0,1.34,-.10,"graphite");
 k.box(1.00,.48,.04,0,1.36,.12,"screen");
 // Three illuminated clause bars beside screen frame.
 for(let i=0;i<3;i++)k.box(.12,.08,.035,.48,1.22+i*.13,.13,i===0?"gold":i===1?"bag":"teal");
 // Brass crown rail + side badge slots + status lamp.
 k.box(1.20,.08,.46,0,1.68,-.10,"gold");
 for(const x of [-.56,.56])k.box(.08,.56,.36,x,.75,-.06,"steel");
 k.status(-.48,1.68,.16);
}
function batteryReserve(k:ProductionKit){
 k.base(1.64,1.24);
 // Heavy industrial plinth & bolted frame.
 k.box(1.48,.16,1.02,0,.20,0,"graphite");
 k.box(1.36,1.26,.82,0,.90,-.04,"steel");
 // Side cooling fin stacks.
 for(const sx of [-.72,.72]){
  for(let i=0;i<4;i++)k.box(.07,1.06,.12,sx,.90,-.32+i*.20,"graphite");
 }
 // Dual copper/brass vertical busbars flanking the charge bay.
 for(const bx of [-.52,.52])k.box(.08,1.10,.08,bx,.92,.40,"gold");
 // 6 segmented glowing emerald/teal charge cells behind protective window.
 k.box(.90,1.00,.06,0,.92,.38,"graphite");
 for(let i=0;i<6;i++){
  const y=.54+i*.155;
  k.box(.74,.105,.045,0,y,.415,i<4?"bag":"teal");
 }
 // Top crown conduit manifold & safety beacon.
 k.box(1.42,.12,.90,0,1.58,-.04,"graphite");
 k.box(.48,.09,.36,-.34,1.68,-.04,"gold");
 k.cyl(.08,.12,.36,1.70,-.04,"steel");
 k.status(.56,1.68,.38);
}
function prototypeBench(k:ProductionKit){
 k.base(1.66,1.16);
 // Powder-coated frame & stainless lab workdeck.
 k.box(1.52,.14,.98,0,.18,0,"graphite");
 for(const x of [-.66,.66])for(const z of [-.40,.40])k.box(.09,.60,.09,x,.54,z,"steel");
 k.box(1.58,.08,1.04,0,.86,0,"ivory");
 k.box(1.48,.035,.94,0,.91,0,"steel");
 // Two side-by-side miniature prototype rigs (Economico teal vs Rapido gold).
 for(const [px,accent] of [[-.38,"teal"],[.38,"gold"]] as const){
  k.box(.54,.06,.56,px,.95,.04,"graphite");
  k.cyl(.11,.24,px-.11,1.10,.04,accent);
  k.cyl(.09,.18,px+.13,1.07,.04,"glass");
  k.box(.18,.04,.12,px+.13,.99,.22,"screen");
 }
 // Articulated overhead inspection lamp arch & tool caddy.
 k.box(.08,.52,.08,0,1.16,-.38,"steel");
 k.box(.76,.06,.12,0,1.42,-.28,"graphite");
 k.box(.62,.03,.08,0,1.38,-.24,"lamp");
 k.box(.26,.09,.18,0,.96,.34,"bag");
 k.status(.66,1.44,-.28);
}
function projectComparator(k:ProductionKit){
 k.base(1.52,1.10);
 // Four corner leveling feet + slate pedestal + brushed steel body.
 for(const x of [-.56,.56])for(const z of [-.36,.36])k.cyl(.055,.10,x,.11,z,"steel");
 k.box(1.24,.16,.84,0,.20,0,"graphite");
 k.box(1.12,.72,.62,0,.62,-.04,"steel");
 for(const x of [-.59,.59])k.box(.06,.64,.52,x,.62,-.04,"teal");
 k.box(.98,.08,.34,0,.82,.26,"ivory");
 // Angled dual comparison display hood with two live screens.
 k.box(1.22,.58,.44,0,1.26,-.08,"graphite");
 k.box(.48,.42,.04,-.27,1.28,.15,"screen");
 k.box(.48,.42,.04,.27,1.28,.15,"screen");
 // Four tactile gauge bars beneath screens.
 for(let i=0;i<4;i++)k.box(.12,.035,.04,-.36+i*.24,.99,.15,i<2?"teal":"gold");
 // Side-by-side physical cost/time bar indicators on top bridge.
 k.box(.10,.22,.06,-.27,1.62,-.08,"teal");
 k.box(.10,.30,.06,.27,1.66,-.08,"gold");
 k.box(.86,.06,.20,0,1.56,-.08,"graphite");
 // Printed quote tray, rotary selection dial & receipt slot.
 k.box(.36,.03,.18,.30,.87,.26,"ivory");
 k.box(.26,.02,.12,.30,.89,.26,"bag");
 k.cyl(.07,.045,0,.88,.26,"gold");
 k.box(.32,.04,.14,-.32,.87,.26,"graphite");
 k.status(-.52,1.56,.10);
}
function testBench(k:ProductionKit){
 k.base(1.64,1.14);
 k.box(1.50,.14,.96,0,.18,0,"graphite");
 for(const x of [-.64,.64])for(const z of [-.38,.38])k.box(.09,.60,.09,x,.54,z,"steel");
 k.box(1.56,.08,1.02,0,.86,0,"steel");
 // Validation assay deck with cartridge rack and articulated probe head.
 k.box(.62,.36,.52,-.36,1.08,-.04,"teal");
 k.box(.48,.22,.04,-.36,1.10,.23,"screen");
 k.box(.48,.10,.40,.38,.95,.04,"graphite");
 for(let i=0;i<3;i++)k.cyl(.05,.18,.24+i*.14,1.08,.04,i===1?"gold":"glass");
 // Overhead sensor gantry.
 k.box(.07,.48,.07,.62,1.16,-.32,"steel");
 k.box(.44,.06,.12,.42,1.40,-.14,"graphite");
 k.cyl(.045,.18,.38,1.28,.04,"gold");
 k.status(-.62,1.26,.22);
}
function marketSimulator(k:ProductionKit){
 k.base(1.58,1.12);
 // Corner leveling feet + curved corporate console base.
 for(const x of [-.58,.58])for(const z of [-.36,.36])k.cyl(.055,.10,x,.11,z,"steel");
 k.box(1.30,.16,.88,0,.20,0,"graphite");
 k.box(1.16,.76,.60,0,.64,-.06,"teal");
 for(const x of [-.60,.60])k.box(.06,.50,.18,x,1.02,-.06,"steel");
 k.box(1.06,.07,.36,0,.86,.26,"ivory");
 // Panoramic tri-panel scenario display.
 k.box(.54,.54,.08,-.38,1.28,-.06,"graphite");
 k.box(.60,.58,.08,0,1.30,-.12,"graphite");
 k.box(.54,.54,.08,.38,1.28,-.06,"graphite");
 k.box(.44,.42,.03,-.38,1.29,-.01,"screen");
 k.box(.50,.46,.03,0,1.31,-.07,"screen");
 k.box(.44,.42,.03,.38,1.29,-.01,"screen");
 // Tactile chart-column controls & Broad vs Niche scenario keys on desk lip.
 for(let i=0;i<4;i++)k.box(.06,.07+i*.025,.06,-.46+i*.09,.93+i*.012,.30,i%2===0?"teal":"gold");
 k.box(.26,.045,.16,-.06,.91,.28,"bag");
 k.box(.26,.045,.16,.28,.91,.28,"gold");
 k.box(.82,.07,.24,0,1.62,-.12,"gold");
 k.status(.48,1.62,-.04);
}
function sampleCabinet(k:ProductionKit){
 k.base(1.52,1.04);
 // Four leveling feet + tall glazed laboratory specimen & dossier cabinet.
 for(const x of [-.56,.56])for(const z of [-.32,.32])k.cyl(.05,.09,x,.10,z,"steel");
 k.box(1.26,.14,.76,0,.18,0,"graphite");
 k.box(1.22,1.46,.66,0,.98,-.04,"steel");
 for(const x of [-.63,.63])k.box(.05,1.46,.68,x,.98,-.04,"graphite");
 // Three color-coded sample drawers with brass handles and index plates.
 for(let r=0;r<3;r++){
  const y=.48+r*.34;
  k.box(1.04,.26,.06,0,y,.30,r===2?"glass":r===1?"ivory":"teal");
  k.box(.34,.035,.035,0,y,.34,"gold");
  k.box(.22,.08,.02,-.32,y,.34,"ivory");
 }
 // Top indexed dossier cap and sample vials.
 k.box(1.28,.12,.72,0,1.74,-.04,"teal");
 k.box(.74,.06,.12,0,1.75,.34,"ivory");
 for(let i=0;i<3;i++)k.cyl(.045,.16,-.32+i*.16,1.88,-.06,i===1?"gold":"glass");
 k.box(.28,.14,.22,.34,1.87,-.06,"bag");
 k.status(.50,1.74,.34);
}
export function createProductionAsset(id:ProductionAssetId,level=1,matKey?:MatKey,fill?:number,cold?:ColdStorageStatus):StarterAsset{
 const k=new ProductionKit(),n=Number.isFinite(level)?Math.max(1,Math.min(PRODUCTION_ASSETS[id].maxLevel,Math.floor(level))):1;
 switch(id){
 case "banco-riparazioni":repairBench(k);break;
 case "armadio-ricambi":spares(k);break;
 case "carrello-diagnostico":diagnosticCart(k);break;
 case "quadro-consumi":switchboard(k);break;
 case "accumulatore":batteryReserve(k);break;
 case "banco-prototipi":prototypeBench(k);break;
 case "comparatore":projectComparator(k);break;
 case "banco-prove":testBench(k);break;
 case "simulatore-mercato":marketSimulator(k);break;
 case "armadio-campioni":sampleCabinet(k);break;
 case "angolo-lettura":readingCorner(k);break;case "lavagna-idee":ideaBoard(k);break;case "smistatore":sorter(k);break;case "analizzatore-rapido":rapidAnalyzer(k);break;case "autoverifica":selfCheckUnit(k);break;case "carrello-compatto":compactCart(k);break;case "carrello-modulare":modularCart(k);break;case "archivio-ricerca":researchArchive(k);break;case "pianificatore":arrivalPlanner(k);break;
 case "postazione-recupero":recoveryPod(k);break;
 case "console-appuntamenti":appointmentConsole(k);break;
 case "tavolo-gioco":gameTable(k);break;
 case "cabinato":arcadeCabinet(k);break;
 case "tavolo-negoziale":negotiationTable(k);break;
 case "terminale-accordi":agreementsTerminal(k);break;
 case "agenda":renewalDesk(k);break;
 case "colloqui":recruitment(k,false);break;
 case "candidature":recruitment(k,true);break;
 case "espresso":serviceCounter(k,true);break;
 case "banco-rapido":serviceCounter(k,false);break;
 case "tabellone-turni":shiftBoard(k);break;case "banco-qualifiche":certificateDesk(k);break;case "postazione-tutor":sharedDesk(k,true);break;case "banco-coppie":sharedDesk(k,false);break;case "docente":lectern(k);break;case "lavagna-aula":chalkboard(k);break;case "simulatore":simulator(k);break;case "poltrona":welfareArmchair(k);break;case "divano":welfareSofa(k);break;case "caffe":welfareCoffee(k);break;case "tavolo-mensa":welfareTable(k);break;case "bancone-mensa":welfareCounter(k);break;case "reattore-gmp":gmp(k,n);break;case "bioreattore":singleUse(k,n);break;case "isolatore":isolator(k);break;case "filtro":filterPress(k);break;case "cip":cipSkid(k);break;case "riempimento":plantLine(k);break;case "fill-sterile":sterileLine(k);break;case "lcms":lcms(k,n);break;case "micro":microbiology(k,n);break;case "climatica":climatic(k);break;case "saggi":assay(k,n);break;case "scaffale":warehouseRack(k,n,matKey,fill);break;case "freezer":freezer(k,n,cold);break;case "trasformatore":transformer(k,n);break;case "generatore":generator(k,n);break;case "pw":waterLoop(k,false);break;case "wfi":waterLoop(k,true);break;case "blister":blisterLine(k,n);break;case "astuccio":cartoner(k);break;case "serial":serialization(k);break;case "hvac":plantAir(k);break;case "hvacb":sterileAir(k);break;case "sintetizzatore":synthesizer(k);break;case "toss":toxicology(k);break;case "freezer-campioni":sampleFreezer(k);break;case "monitor-1":patientMonitor(k,n);break;case "letti":patientBed(k,false);break;case "monitor-2":centralMonitor(k,n);break;case "scrivania":k.executive();break;case "sala":meeting(k);break;case "armadietti":lockers(k);break;case "badge":accessStation(k);break;case "gabbia":quarantineCage(k);break;case "registro":lotRegistry(k);break;case "baia":loadingDock(k);break;case "gdp":logger(k);break;case "dossier":dossierArchive(k,n);break;case "brevetti-desk":desk(k,true);break;case "transpallet":palletJack(k);break;case "accettazione":receiving(k);break;case "allarme":temperatureAlarm(k);break;case "ipc":plantBench(k);break;case "vestizione":gowningBench(k);break;case "archivio-stab":sampleArchive(k,"stability");break;case "banco":analyticalBench(k);break;case "pharmacy":dispensing(k,false);break;case "unitdose":dispensing(k,true);break;case "biostat":clinicalOffice(k,true);break;case "pv":clinicalOffice(k,false);break;case "imp":sampleArchive(k,"imp");break;case "tmf":sampleArchive(k,"tmf");break;}
 // The executive desk receives its inlay before fitting to its floor envelope.
 const key=id==="micro" ? (["micro1","micro2","micro3"] as const)[n-1]! : id;
 if(key!=="scrivania" && Object.hasOwn(officeInlays,key)){
  k.baked("atelier",officeInlays[key as keyof typeof officeInlays]).name="atelier-"+id;
 }
 return k.finish(id);
}
