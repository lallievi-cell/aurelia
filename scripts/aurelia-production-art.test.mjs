import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS,createProductionAsset,hasProductionAsset } from "../src/tycoon/art/productionAssets.ts";
for(const [id,meta] of Object.entries(PRODUCTION_ASSETS)){
 test(id+" — geometry, operating state and ownership at all levels",()=>{
  for(let level=1;level<=meta.maxLevel;level++){
   const a=createProductionAsset(id,level);
   try{
    a.root.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(a.root),size=b.getSize(new THREE.Vector3());
    const furniture={"angolo-lettura":{min:[1.78,.8,1.3],max:[1.86,.95,1.4]},poltrona:{min:[1,.8,1],max:[1.1,.95,1.1]},divano:{min:[1.65,.78,.70],max:[1.85,1.05,1]},caffe:{min:[.75,.65,.85],max:[1,1,1.2]},"tavolo-mensa":{min:[1.35,1.45,.90],max:[1.6,1.72,1.1]},"tavolo-gioco":{min:[1.32,1.45,.88],max:[1.65,1.65,1.15]},"bancone-mensa":{min:[1.6,.70,1.1],max:[1.85,.95,1.4]}}[id];
    const passive=id==="angolo-lettura"||id==="poltrona"||id==="divano"||id==="tavolo-mensa"||id==="tavolo-gioco";
    assert.ok(size.x>=(furniture?.min[0]??1.5)&&size.x<=(furniture?.max[0]??1.85),id+" width "+size.x);
    assert.ok(size.z>=(furniture?.min[1]??1)&&size.z<=(furniture?.max[1]??1.55),id+" depth "+size.z);
    const minHeight=furniture?furniture.min[2]:id==="sala"?.78:["scrivania","brevetti-desk","registro","transpallet","vestizione","biostat","pv"].includes(id)?1.1:1.3;
    assert.ok(size.y>=minHeight&&size.y<=(furniture?.max[2]??2.15),id+" height "+size.y);
    assert.ok(Math.abs(b.min.y)<.06);
    assert.ok(b.min.x>=-.94&&b.max.x<=.94&&b.min.z>=-(id==="tavolo-mensa"||id==="tavolo-gioco"?.86:.8)&&b.max.z<=(id==="tavolo-mensa"||id==="tavolo-gioco"?.86:.8));
    const gs=new Set(),ms=new Set();let meshes=0,tris=0,painted=0;
    a.root.traverse(m=>{
      if(!m.isMesh)return;
      gs.add(m.geometry);ms.add(m.material);meshes++;
      const faces=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
      tris+=faces;
      if(m.geometry.getAttribute("color"))painted+=faces;
    });
    // The archive and the patent press each bake their stationary detail
    // into one coloured mesh. Check its actual content instead of adding parts.
    if(id==="dossier"||id==="brevetti-desk"){
      const body=a.root.getObjectByName(id==="dossier"?"dossier-body":"patent-body");
      assert.ok(body.geometry.getAttribute("color").count>=2000);
      assert.equal(meshes,19+(id==="dossier"?level-1:0));
      assert.ok(tris>=4000&&tris<6000);
    }else if(["classroom","canteen","lounge","cafe","wellness","arcade","hq","pilot","qc"].includes(meta.room)){
      // B9, B10 and B12 bake stationary detail into vertex-coloured geometry.
      assert.ok(painted>=2400&&tris<=7000,id+" painted triangles "+painted+" of "+tris);
      assert.ok(meshes<=16&&ms.size<=5,id+" meshes "+meshes+" materials "+ms.size);
    }else assert.ok(meshes>=(furniture?8:20)&&meshes<=95);
    assert.ok(tris<=85000);assert.ok(ms.size<=9&&gs.size<meshes);
    a.pose("working",1.25);assert.equal([...ms].some(m=>m.emissiveIntensity>=.5),!passive);
    const rotor=a.root.children.find(x=>x.isGroup),angle=rotor?.rotation.y;
    a.pose("idle",3);assert.equal(rotor?.rotation.y,angle);
    a.pose("offline",5);assert.equal([...ms].some(m=>m.color.getHexString()==="b34b43"),!passive);assert.ok(![...ms].some(m=>m.emissiveIntensity>=.5));
    let g=0,m=0;gs.forEach(x=>x.addEventListener("dispose",()=>g++));ms.forEach(x=>x.addEventListener("dispose",()=>m++));
    a.dispose();a.dispose();assert.equal(g,gs.size);assert.equal(m,ms.size);assert.equal(a.root.children.length,0);
   }finally{a.dispose();}
  }
 });
}
test("new GMP assets do not collide with starter IDs; levels clamp safely",()=>{
 assert.ok(!hasProductionAsset("reattore")&&!hasProductionAsset("toString")&&!hasProductionAsset("unknown"));
 for(const id of ["reattore-gmp","bioreattore","lcms","micro","saggi","scaffale","freezer","trasformatore","generatore","blister","monitor-1","monitor-2","dossier"]){
  const a=createProductionAsset(id,1),b=createProductionAsset(id,99),c=createProductionAsset(id,NaN);
  try{
   assert.ok(new THREE.Box3().setFromObject(b.root).max.y>new THREE.Box3().setFromObject(a.root).max.y);
   assert.equal(new THREE.Box3().setFromObject(c.root).max.y,new THREE.Box3().setFromObject(a.root).max.y);
   assert.notEqual(a.root.children[0].geometry,b.root.children[0].geometry);
  }finally{a.dispose();b.dispose();c.dispose();}
 }
});

test("warehouse rack preserves material-specific container silhouettes and finishes",()=>{
 const assets=["api","solvent","eccipient"].map(mat=>createProductionAsset("scaffale",3,mat));
 try{
  const signatures=assets.map(a=>{
   const rows=[];a.root.traverse(m=>{if(m.isMesh)rows.push(m.geometry.type+":"+m.material.color.getHexString());});
   return rows.sort().join(",");
  });
  assert.equal(new Set(signatures).size,3);
  assert.ok(signatures[1].includes("CylinderGeometry"));
  for(const a of assets){
   const b=new THREE.Box3().setFromObject(a.root);assert.ok(b.min.x>=-.94&&b.max.x<=.94&&b.min.z>=-.8&&b.max.z<=.8);
  }
 }finally{assets.forEach(a=>a.dispose());}
});

test("every authoritative catalog gear has one dedicated asset with matching room and upgrade levels",()=>{
 const source=readFileSync(new URL("../src/tycoon/model.ts",import.meta.url),"utf8");
 const catalog=[...source.matchAll(/\{ id: "([^"]+)", name: "([^"]+)", kind: "[^"]+", room: "([^"]+)".*?maxLevel: (\d+)/g)];
 assert.ok(catalog.length>=56,"catalog extraction must not be empty");
 assert.equal(new Set(catalog.map(x=>x[1])).size,catalog.length);
 for(const [,id,,room,levels] of catalog){
  assert.notEqual(Object.hasOwn(STARTER_ASSETS,id),Object.hasOwn(PRODUCTION_ASSETS,id),id+" must have exactly one dedicated model");
  const asset=STARTER_ASSETS[id]??PRODUCTION_ASSETS[id];
  assert.equal(asset.room,room,id);assert.equal(asset.maxLevel,Number(levels),id);
 }
});

import {createStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
test("all dedicated equipment variants retain triangles, bounds, materials and animation after local instancing",()=>{
 let sourceParts=0,drawParts=0,variants=0,instanced=0;
 const catalog=[...Object.entries(STARTER_ASSETS),...Object.entries(PRODUCTION_ASSETS)];
 const inspect=root=>{
  root.updateMatrixWorld(true);
  let triangles=0,meshes=0;
  const materials=new Set();
  root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);materials.add(o.material);}});
  return {triangles,meshes,materials,bounds:new THREE.Box3().setFromObject(root)};
 };
 for(const [id,meta] of catalog)for(let level=1;level<=meta.maxLevel;level++){
  const raw=Object.hasOwn(STARTER_ASSETS,id)?createStarterAsset(id,level):createProductionAsset(id,level);
  const before=inspect(raw.root);
  const rotors=raw.root.children.filter(x=>x.isGroup);
  const {asset,stats}=batchEquipment(raw);
  try{
   const after=inspect(asset.root);
   assert.equal(after.triangles,before.triangles,id+" triangle count");
   assert.equal(after.meshes,stats.drawParts,id+" draw count");
   assert.equal(before.meshes,stats.sourceParts);
   assert.deepEqual(after.materials,before.materials);
   assert.ok(after.bounds.min.distanceTo(before.bounds.min)<1e-5,id+" min bounds");
   assert.ok(after.bounds.max.distanceTo(before.bounds.max)<1e-5,id+" max bounds");
   for(const node of asset.root.children.filter(x=>x.isInstancedMesh)){
    assert.equal(node.material.transparent,false);
    assert.ok(node.count>=2);
   }
   for(const rotor of rotors)assert.equal(rotor.parent,asset.root);
   asset.pose("working",1.3);
   assert.equal([...after.materials].some(m=>m.emissiveIntensity>=.5),!["angolo-lettura","poltrona","divano","tavolo-mensa","tavolo-gioco"].includes(id),id+" working lamp only on powered objects");
   const angles=rotors.map(r=>r.rotation.y);
   asset.pose("idle",3);assert.deepEqual(rotors.map(r=>r.rotation.y),angles);
   asset.pose("offline",4);
   assert.ok(![...after.materials].some(m=>m.emissiveIntensity>=.5),id+" offline lamp");
   const gs=new Set();asset.root.traverse(o=>{if(o.isMesh)gs.add(o.geometry);});
   const batches=asset.root.children.filter(x=>x.isInstancedMesh);
   let freed=0,batchFreed=0;
   gs.forEach(g=>g.addEventListener("dispose",()=>freed++));
   batches.forEach(b=>b.addEventListener("dispose",()=>batchFreed++));
   asset.dispose();asset.dispose();
   assert.equal(freed,gs.size);assert.equal(batchFreed,batches.length);
   sourceParts+=stats.sourceParts;drawParts+=stats.drawParts;instanced+=stats.instances;variants++;
  }finally{asset.dispose();}
 }
 assert.ok(variants>=87&&instanced>0&&drawParts<sourceParts*.82,JSON.stringify({variants,sourceParts,drawParts,instanced}));
 console.log("equipment-batch-audit",JSON.stringify({variants,sourceParts,drawParts,instanced,reduction:1-drawParts/sourceParts}));
});

test("equipment console screens respond across working/idle/offline states within material budgets",()=>{
 const machines=[
  ["reattore",()=>createStarterAsset("reattore",2)],
  ["hplc",()=>createStarterAsset("hplc",2)],
  ...["bioreattore","reattore-gmp"].map(id=>[id,()=>createProductionAsset(id,2)]),
  ...["filtro","cip","riempimento","hvac","ipc"].map(id=>[id,()=>createProductionAsset(id,1)])
 ];
 for(const [id,create] of machines){
  const asset=create();
  try{
   const mats=new Set();
   asset.root.traverse(o=>{if(o.isMesh)mats.add(o.material);});
   assert.ok(mats.size<=13,id+" material budget");
   asset.pose("working",0.35);
   const workingGlow=[...mats].filter(m=>m.emissiveIntensity>0.3&&m.emissiveIntensity<0.5);
   assert.ok(workingGlow.length>=1,id+" screen should glow softly when working");
   assert.ok([...mats].some(m=>m.emissiveIntensity>=0.5),id+" lamp should glow brightly when working");
   asset.pose("idle",1.0);
   assert.ok([...mats].some(m=>m.emissiveIntensity>0.1&&m.emissiveIntensity<0.3),id+" screen should stay softly lit when idle");
   asset.pose("offline",2.0);
   assert.ok(![...mats].some(m=>m.emissiveIntensity>=0.5),id+" no material >= 0.5 when offline");
   assert.ok([...mats].some(m=>m.color.getHexString()==="b34b43"),id+" offline lamp red");
  }finally{asset.dispose();}
 }
});

test("G4a · three bioreactor tiers retain their footprint, two-sided status and motion",()=>{
 for(let level=1;level<=3;level++){
  const {asset,stats}=batchEquipment(createProductionAsset("bioreattore",level));
  try{
   assert.ok(stats.drawParts<[0,27,28,32][level]);
   const box=new THREE.Box3().setFromObject(asset.root);
   assert.ok(box.min.x>=-.82501&&box.max.x<=.82501&&box.min.z>=-.57001&&box.max.z<=.57001);
   assert.ok(Math.abs(box.max.y-(1.4565+.1*level))<.0001);
   const rotor=asset.root.children.find(child=>child.isGroup&&!child.name&&child.children.length===2);
   assert.ok(rotor);
   const states=["idle","working","offline"];
   const marks=states.map(key=>asset.root.getObjectByName("bio-"+key));
   assert.equal(new Set(marks.map(g=>g.children[0].geometry)).size,3);
   for(const state of [...states,"idle"]){
    const previous=rotor.rotation.y;
    asset.pose(state,.87);
    assert.deepEqual(marks.map(g=>g.visible),states.map(key=>key===state));
    const mark=marks[states.indexOf(state)];
    assert.equal(mark.children.length,2);
    assert.equal(mark.children[0].geometry,mark.children[1].geometry);
    assert.equal(rotor.rotation.y!==previous,state==="working");
   }
  }finally{asset.dispose()}
 }
});

test("G4c · GMP tiers keep placement, two-sided status and motion below the old render cost",()=>{
 for(let level=1;level<=3;level++){
  const raw=createProductionAsset("reattore-gmp",level);
  let triangles=0;
  raw.root.traverse(m=>{
   if(m.isMesh)triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
  });
  const {asset,stats}=batchEquipment(raw);
  try{
   assert.ok(triangles<[0,5076,5652,5868][level]);
   assert.ok(stats.drawParts<[0,24,28,30][level]);
   const root=asset.root;
   assert.equal(!!root.getObjectByName("gmp-frame"),level>=2);
   assert.equal(!!root.getObjectByName("gmp-crown"),level===3);
   const rotor=root.getObjectByName("gmp-wheel");
   const states=["idle","working","offline"];
   const marks=states.map(key=>root.getObjectByName("gmp-"+key));
   assert.equal(new Set(marks.map(g=>g.children[0].geometry)).size,3);
   for(const state of [...states,"idle"]){
    const previous=rotor.rotation.y;
    asset.pose(state,.87);
    assert.equal(rotor.rotation.y!==previous,state==="working");
    assert.deepEqual(marks.map(g=>g.visible),states.map(key=>key===state));
    const [front,rear]=marks[states.indexOf(state)].children;
    assert.equal(front.geometry,rear.geometry);
    assert.ok(front.position.z>0&&rear.position.z<0);
    const box=new THREE.Box3().setFromObject(root);
    assert.ok(box.min.distanceTo(new THREE.Vector3(-.825,0,-.57))<.0001);
    assert.ok(box.max.distanceTo(new THREE.Vector3(.825,1.5265+.1*level,.57))<.0001);
   }
  }finally{asset.dispose()}
 }
});

function inspectPlantProp(id,height,oldTriangles,oldParts){
  const {asset,stats}=batchEquipment(createProductionAsset(id,1));
  try{
   const root=asset.root;
   let triangles=0;
   root.traverse(m=>{
    if(m.isMesh)triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
   });
   assert.ok(triangles<oldTriangles&&stats.drawParts<oldParts,id+" render budget");
   const dial=root.getObjectByName("cip-dial");
   assert.equal(!!dial,id==="cip");
   const states=["idle","working","offline"];
   const marks=states.map(key=>root.getObjectByName(id+"-"+key));
   const width=id==="riempimento"?.85:.825;
   const depth=id==="riempimento"?.56:.57;
   for(const [i,state] of ["idle","offline","working","idle"].entries()){
    const angle=dial?.rotation.y;
    asset.pose(state,i+.4);
    if(dial)assert.equal(angle!==dial.rotation.y,state==="working");
    assert.deepEqual(marks.map(g=>g.visible),states.map(key=>key===state));
    const [front,rear]=marks[states.indexOf(state)].children;
    assert.equal(front.geometry,rear.geometry);
    // The line console sits behind its conveyor. Check the actual sightline
    // to the symbol on either face rather than assuming a central pivot.
    root.updateMatrixWorld(true);
    const panelZ=id==="riempimento"?-.235:0;
    assert.ok(front.position.z>panelZ&&rear.position.z<panelZ);
    for(const [face,side] of [[front,1],[rear,-1]]){
     const geometry=face.geometry;
     const center=new THREE.Vector3();
     for(let v=0;v<3;v++){
      const index=geometry.index?.getX(v)??v;
      center.add(new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,index));
     }
     face.localToWorld(center.multiplyScalar(1/3));
     center.z+=side*2;
     const ray=new THREE.Raycaster(center,new THREE.Vector3(0,0,-side));
     const hit=ray.intersectObject(root,true).find(h=>h.object.parent.visible);
     assert.equal(hit?.object.uuid,face.uuid,id+" "+state+" sign obscured from side "+side);
    }
    const box=new THREE.Box3().setFromObject(root);
    assert.ok(box.min.distanceTo(new THREE.Vector3(-width,0,-depth))<.0001);
    assert.ok(box.max.distanceTo(new THREE.Vector3(width,height,depth))<.0001);
   }
   return [...marks[0].children[0].geometry.attributes.position.array];
  }finally{asset.dispose()}
}

test("G4d · plant companions preserve placement, paired signals and independent drive",()=>{
 const press=inspectPlantProp("filtro",1.34,5796,22);
 const ready=inspectPlantProp("cip",1.387,6120,25);
 assert.notDeepEqual(press,ready,"available utility must differ from paused press");
});

test("G4e · all three additions retain their envelopes and use the powered support symbol",()=>{
 const ready=inspectPlantProp("cip",1.387,6120,25);
 for(const args of [["riempimento",1.57,4896,23],["hvac",1.535,4500,12],["ipc",1.38,2808,15]]){
  assert.deepEqual(inspectPlantProp(...args),ready,args[0]+" availability signal");
 }
});

test("Cella frigo · cabinet upgrades add storage modules, keeping the same footprint and live signals",()=>{
 for(const level of [1,2,3]){
  const asset=createProductionAsset("freezer",level);
  try{
   const drawers=asset.root.children.filter(o=>o.name.startsWith("cold-upgrade-"));
   assert.equal(drawers.length,level-1);
   const bounds=new THREE.Box3().setFromObject(asset.root),size=bounds.getSize(new THREE.Vector3());
   assert.ok(Math.abs(size.x-1.65)<.001 && Math.abs(size.z-1.14)<.001);
   assert.ok(Math.abs(bounds.max.y-(1.52+.17*(level-1)))<.001);
   for(const [state,tint] of [["working","3be8a8"],["offline","b34b43"],["idle","8da49b"]]){
    asset.pose(state,.35);
    const lights=asset.root.children.filter(o=>o.material?.color.getHexString()===tint);
    assert.equal(lights.length,4,"two forward and two rear signals");
    assert.ok(lights.some(o=>o.position.z<0)&&lights.some(o=>o.position.z>0));
   }
  }finally{asset.dispose();}
 }
});
test("Cella frigo · the alarm beacon follows power on both sides without moving the console",()=>{
 const asset=createProductionAsset("allarme",1);
 try{
  const consoleBody=asset.root.getObjectByName("cold-monitor");
  assert.ok(consoleBody.geometry.hasAttribute("color"));
  const beacon=asset.root.children.find(o=>o.geometry?.type==="CylinderGeometry"&&o.position.y>1.2);
  assert.ok(beacon);
  const position=beacon.position.clone();
  for(const [state,color] of [["offline","b34b43"],["working","3be8a8"],["idle","8da49b"]]){
   asset.pose(state,2);
   assert.equal(beacon.material.color.getHexString(),color);
   assert.deepEqual(beacon.position,position);
  }
 }finally{asset.dispose();}
});

import { networkSignals } from "../src/tycoon/art/networkSignals.ts";
import { maintenanceCampus, networkCampus } from "./aurelia-network-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
import { EQUIPMENT_FOOTPRINTS } from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import { EQUIPMENT_WORLD_SCALE } from "../src/tycoon/engine/interiorGeometry.ts";
const networkModel=load("src/tycoon/model.ts");
const signals=(game,layer,selected=null,trace=null)=>networkSignals(game,networkModel.powerReport(game),layer,selected,trace,
  shop=>networkModel.workshopPlan(game,shop).trip);

test("M5b.1 · paired state marks stay legible and every moving part stays in the measured envelope",()=>{
  for(const [id,pivot] of [["console-rete","network-slider"],["ripartitore","splitter-collars"],["terminale-manutenzioni","dispatch-ticket"]]){
    const {asset}=batchEquipment(createProductionAsset(id,1));
    try{
      const moving=asset.root.getObjectByName(pivot);
      assert.ok(moving?.isGroup && moving.userData.slide);
      const body=asset.root.getObjectByName(id+"-body");
      assert.ok(body.geometry.getAttribute("color").count>1000);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const seen=new Set(),bounds=new THREE.Box3();
      for(let f=0;f<=120;f++){
        asset.pose("working",f/24);
        seen.add(moving.position.toArray().join(","));
        asset.root.updateMatrixWorld(true);
        bounds.expandByObject(asset.root);
      }
      assert.ok(seen.size>12,id);
      const [foot]=EQUIPMENT_FOOTPRINTS[id];
      assert.ok(Math.max(-bounds.min.x,bounds.max.x)*2<=foot.width);
      assert.ok(Math.max(-bounds.min.z,bounds.max.z)*2<=foot.depth);
      assert.ok(bounds.max.y<=foot.height);
      const states=["working","idle","offline"];
      for(const state of states){
        asset.pose(state,.44);
        const fixed=moving.position.clone();
        asset.pose(state,1.52);
        assert.equal(moving.position.equals(fixed),state!=="working",id);
        for(const candidate of states){
          const marks=asset.root.getObjectByName(id+"-"+candidate);
          assert.equal(marks.visible,candidate===state);
          assert.ok(marks.children[0].position.z>0 && marks.children[1].position.z<0);
        }
      }
    }finally{asset.dispose()}
  }
});

test("M5b.2b · the selected link reports only work delivered this week and still connected",()=>{
  const {game,center,pilot,plant}=networkCampus();
  const room=game.rooms.find(r=>r.id===center);
  room.type="automation";
  room.automationTarget=pilot;
  const entry={centerId:center,lineId:pilot,time:1,bonus:.12};
  game.productionReport={week:game.week,supervision:entry};
  let active=true;
  const view=(id,layer="normal")=>networkSignals(game,{},layer,id,null,()=>null,()=>active);
  const blank={paths:[],badges:[]};
  const link=view(center);
  assert.deepEqual(link,view(pilot));
  assert.equal(link.paths.length,1);
  const [{kind,cells}]=link.paths;
  assert.equal(kind,"automation");
  assert.equal(game.tiles[cells[0].r][cells[0].c].roomId,center);
  assert.equal(game.tiles[cells.at(-1).r][cells.at(-1).c].roomId,pilot);
  assert.ok(cells.slice(1,-1).every(p=>game.tiles[p.r][p.c].corridor));
  assert.deepEqual(link.badges.map(s=>s.label),["Ritmo +12%"]);
  assert.deepEqual(view(plant),blank);
  assert.deepEqual(view(null),blank);
  assert.deepEqual(view(center,"quality"),blank);
  active=false;
  assert.deepEqual(view(center),blank);
  active=true;
  room.automationTarget=plant;
  assert.deepEqual(view(pilot),blank);
  room.automationTarget=pilot;
  entry.time=0;
  assert.deepEqual(view(center),blank);
  entry.time=1;
  game.week++;
  assert.deepEqual(view(center),blank);
});

test("I4 · energy layer follows the bank's real connected doors and distinguishes forecast from settlement",()=>{
  const {game,bank,center,shop,qc}=networkCampus();
  const local=networkModel.removeGear(game,bank,0);
  assert.deepEqual(signals(local,"power"),{paths:[],badges:[]});
  const shared=networkModel.toggleNetwork(local,center);
  const initial=structuredClone(shared);
  const preview=signals(shared,"power");
  assert.deepEqual(preview.badges.map(b=>[b.room.id,b.label]),[[qc,"+2 kW previsti"],[shop,"+1 kW previsto"]]);
  assert.equal(preview.paths.length,2);
  for(const [i,{kind,cells}] of preview.paths.entries()){
    assert.equal(kind,"power");
    assert.equal(shared.tiles[cells[0].r][cells[0].c].roomId,bank);
    assert.equal(shared.tiles[cells.at(-1).r][cells.at(-1).c].roomId,preview.badges[i].room.id);
    assert.ok(cells.slice(1,-1).every(p=>shared.tiles[p.r][p.c].corridor));
  }
  assert.deepEqual(shared,initial);
  const after=networkModel.tick(shared);
  assert.deepEqual(signals(after,"normal",center).badges.map(s=>s.label),["+2 kW erogati","+1 kW erogato"]);
  assert.deepEqual(signals(after,"normal"),{paths:[],badges:[]});
});

test("I5 · only feasible double stops are numbered and the technician's trace never gets a second line",()=>{
  const fixture=networkCampus(),{shop,pilot,plant,mechanic}=fixture;
  const game=maintenanceCampus(fixture);
  assert.deepEqual(signals(networkModel.toggleCoordination(game,shop),"staff"),{paths:[],badges:[]});
  const before=structuredClone(game);
  const plan=signals(game,"normal",shop);
  assert.deepEqual(plan.badges.map(b=>[b.room.id,b.label]),[[pilot,"1 · In programma"],[plant,"2 · In programma"]]);
  assert.equal(plan.paths.length,1);
  assert.deepEqual(game,before);
  const done=networkModel.tick(game);
  const completed=signals(done,"staff");
  assert.deepEqual(completed.paths,plan.paths);
  assert.deepEqual(completed.badges.map(b=>b.label),["1 · Riparata","2 · Riparata"]);
  const trace={kind:"trip",id:mechanic,cells:done.staffMotion[mechanic].traversed};
  assert.deepEqual(signals(done,"normal",null,trace),{badges:completed.badges,paths:[]});
  for(const other of [{...trace,id:"other"},{...trace,cells:trace.cells.slice(0,2)}]){
    assert.deepEqual(signals(done,"normal",null,other),{badges:[],paths:[]});
  }
  assert.deepEqual(signals({...done,week:done.week+1},"staff"),{badges:[],paths:[]});
});

test("M5b.1 · each purchased station keeps the aisle open in four orientations at every purchasable room level",()=>{
  const {game,shop,center}=networkCampus();
  const placement=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  let moves=0;
  for(const id of [shop,center]){
    let current=game;
    for(const level of id===center ? [1] : [1,2,3]){
      if(level>1)current=networkModel.upgradeRoom(current,id);
      assert.equal(typeof current,"object",String(current));
      const room=current.rooms.find(r=>r.id===id);
      const door=campusNavigation(current).doors.get(id);
      assert.ok(door);
      for(const [index,slot] of room.slots.entries()){
        if(!slot.item)continue;
        const pose=placement.equipmentPose(room,index,door);
        for(let turn=0;turn<4;turn++){
          const moved=networkModel.moveEquipment(current,id,index,{...pose,turn});
          assert.equal(typeof moved,"object",slot.item.defId+" "+turn+" · "+String(moved));
          assert.equal(placement.manualLayoutBlock(moved,id),null);
          assert.equal(placement.equipmentCirculationQuote(moved,id)?.clear,true);
          moves++;
        }
      }
    }
  }
  assert.equal(moves,44); // 3 workshop stations × 3 levels × 4 turns, plus 2 control stations × 4 turns.
});

test("M5b.2c · a full plant keeps the selector accessible at all six slots in every rotation", t=>{
  const {game,plant}=networkCampus();
  const placement=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  function applied(g){
    assert.equal(typeof g,"object",String(g));
    return g;
  }
  let unlocked=game;
  for(const key of ["modulare","formazione","turni","scaleup","flessibili"])
    unlocked=applied(networkModel.buyTech(unlocked,key));
  let checked=0;
  for(let slot=0;slot<6;slot++){
    const gear=["reattore-gmp","cip","hvac","filtro","ipc"];
    gear.splice(slot,0,"selettore-linea");
    let current=unlocked;
    for(const [i,id] of gear.entries())current=applied(networkModel.installGear(current,plant,i,id));
    for(let level=1;level<=3;level++){
      if(level>1)current=applied(networkModel.upgradeRoom(current,plant));
      const room=current.rooms.find(r=>r.id===plant);
      const door=campusNavigation(current).doors.get(plant);
      const pose=placement.equipmentPose(room,slot,door);
      for(let turn=0;turn<4;turn++){
        const moved=applied(networkModel.moveEquipment(current,plant,slot,{...pose,turn}));
        assert.equal(placement.manualLayoutBlock(moved,plant),null);
        assert.equal(placement.equipmentCirculationQuote(moved,plant)?.clear,true);
        checked++;
      }
    }
  }
  assert.equal(checked,72);
  t.diagnostic(checked+" selector layouts with all stations installed");
});

test("M5b.3a · the two desks, tray and free slot keep an accessible aisle in every order and rotation", t=>{
  const {game}=networkCampus();
  const {equipmentPose,manualLayoutBlock,equipmentCirculationQuote}=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  function applied(g){
    assert.equal(typeof g,"object",String(g));
    return g;
  }
  let built=game;
  for(const key of ["campioni","stabilita","specialistiche"])
    built=applied(networkModel.buyTech(built,key));
  built=applied(networkModel.placeRoom(built,"verification",1,9));
  const id=built.rooms.at(-1).id;
  const door=campusNavigation(built).doors.get(id);
  assert.ok(door);
  built=applied(networkModel.buyRoomDecor(built,id,"vassoio-documenti"));
  let checked=0;
  for(let stamp=0;stamp<3;stamp++)for(let desk=0;desk<3;desk++){
    if(stamp===desk)continue;
    const first=applied(networkModel.installGear(built,id,stamp,"stazione-specialistica"));
    const full=applied(networkModel.installGear(first,id,desk,"banco-esiti"));
    const lab=full.rooms.find(r=>r.id===id);
    const a=equipmentPose(lab,stamp,door),b=equipmentPose(lab,desk,door);
    for(let i=0;i<4;i++){
      const rotated=applied(networkModel.moveEquipment(full,id,stamp,{...a,turn:i}));
      for(let j=0;j<4;j++){
        const moved=applied(networkModel.moveEquipment(rotated,id,desk,{...b,turn:j}));
        assert.equal(manualLayoutBlock(moved,id),null);
        assert.equal(equipmentCirculationQuote(moved,id)?.clear,true);
        const room=moved.rooms.find(r=>r.id===id);
        assert.equal(room.slots.filter(s=>!s.item).length,1);
        assert.deepEqual(networkModel.roomDecorState(moved,room).decor,["vassoio-documenti"]);
        checked++;
      }
    }
  }
  assert.equal(checked,96);
  t.diagnostic(checked+" verification layouts with one free station");
});

test("R7 · the fourth Studio pad preserves the other three, including a displaced door pad", t=>{
  const {equipmentPose,manualLayoutBlock,equipmentCirculationQuote}=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  const apply=g=>{assert.equal(typeof g,"object",String(g));return g;};
  const {game}=networkCampus();
  // Only prereqs are seeded. Buy the studio, instruments, extension and wall file normally.
  game.tech.push("scoperta","ideazione","prototipi","preclinica");
  let built=apply(networkModel.buyTech(game,"sviluppo-prodotto"));
  built=apply(networkModel.buyParcel(built,"logistica"));
  built=apply(networkModel.placeRoom(built,"devstudio",1,9));
  const room=built.rooms.at(-1),id=room.id;
  assert.deepEqual([room.w,room.h,room.slots.length],[3,2,3]);
  const gear=["banco-prove","simulatore-mercato","armadio-campioni","proiettore-comparativo"];
  const unlocked=apply(networkModel.buyTech(built,"scenari-mercato"));
  const ready=apply(networkModel.buyRoomDecor(unlocked,id,"archivio-ipotesi"));
  const door=campusNavigation(ready).doors.get(id);
  assert.ok(door);
  const pads=(r,entry)=>r.slots.map((_,i)=>equipmentPose(r,i,entry));
  const extended=ready.rooms.at(-1);
  for(let tile=0;tile<6;tile++){
    const entry={...door,side:tile<3?"N":"S",inside:{c:room.c+tile%3,r:room.r+Math.floor(tile/3)}};
    const assigned=pads(extended,entry);
    assert.deepEqual(assigned.slice(0,3),pads(room,entry));
    assert.equal(new Set(assigned.map(p=>JSON.stringify(p))).size,4);
    assert.ok(assigned.every(p=>p&&Math.floor(p.z/2.4)*3+Math.floor(p.x/2.4)!==tile));
  }
  let legacy=built;
  for(let i=0;i<3;i++)legacy=apply(networkModel.installGear(legacy,id,i,gear[i]));
  legacy=apply(networkModel.moveEquipment(legacy,id,0,equipmentPose(extended,3,door)));
  const migrated=apply(networkModel.buyTech(legacy,"scenari-mercato"));
  const complete=apply(networkModel.installGear(migrated,id,3,gear[3]));
  assert.deepEqual(pads(complete.rooms.at(-1),door).slice(0,3),pads(legacy.rooms.at(-1),door));
  assert.equal(manualLayoutBlock(complete,id),null);
  const permutations=ids=>ids.length?ids.flatMap(x=>permutations(ids.filter(i=>i!==x)).map(p=>[x,...p])):[[]];
  let checked=0;
  for(const order of permutations(gear)){
    let current=ready;
    for(const [index,defId] of order.entries())
      current=apply(networkModel.installGear(current,id,index,defId));
    const project=order.indexOf(gear[3]);
    const pose=equipmentPose(current.rooms.at(-1),project,door);
    for(let turn=0;turn<4;turn++){
      const moved=apply(networkModel.moveEquipment(current,id,project,{...pose,turn}));
      assert.equal(manualLayoutBlock(moved,id),null);
      assert.equal(equipmentCirculationQuote(moved,id)?.clear,true);
      assert.deepEqual(networkModel.roomDecorState(moved,moved.rooms.at(-1)).decor,["archivio-ipotesi"]);
      checked++;
    }
  }
  assert.equal(checked,96);
  t.diagnostic(checked+" full studios across all equipment orders and projector rotations");
});
