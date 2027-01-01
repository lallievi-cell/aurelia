import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createStarterAsset, STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset, PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {atelierGeometry} from "../src/tycoon/art/atelierGeometry.ts";
import * as benches from "../src/tycoon/art/firstBenches.generated.ts";
import * as desks from "../src/tycoon/art/frontDesks.generated.ts";
import {campusFittings} from "../src/tycoon/art/campusFittings.generated.ts";

const starter={
  reattore:["mixerStand","impeller"],
  "filtro-pilota":["filterStand","manifold"],
  cappa:["hoodBody","sash"],
  bilancia:["balanceStand","probe"],
  portacampioni:["trolley","bin"],
  hplc:["analyzer","sampler"],
};
const desksAndCarts={
  scrivania:["executive","drawer"],
  agenda:["agenda","marker"],
  sala:["contracts","pad"],
  "tabellone-turni":["shift","marker"],
  "carrello-modulare":["modular","reader"],
  smistatore:["sorter","probe"],
  "analizzatore-rapido":["rapid","wheel"],
  autoverifica:["selfcheck","wheel"],
  micro:["micro","focus"],
};
const fitted=["reattore-gmp","filtro","cip","riempimento","hvac","ipc","lavagna-idee","archivio-ricerca",
  "banco","lcms","sintetizzatore","scaffale","accettazione","carrello-compatto","transpallet","pianificatore"];

// Compare installed triangles, not just model names. The HVAC grille shares
// its geometry with the cabinet, with the grille appended at the end.
function painted(node,model,appended=false){
  assert.ok(node?.isMesh&&node.material.vertexColors&&node.visible,node?.name);
  const expected=atelierGeometry(model);
  for(const key of ["position","color"]){
    const src=expected.attributes[key].array;
    const dest=node.geometry.attributes[key].array;
    if(appended)assert.ok(dest.length>src.length);
    assert.deepEqual(appended?dest.subarray(-src.length):dest,src,node.name+" "+key);
  }
  expected.dispose();
}

function checkDrive(asset,name){
  const drive=asset.root.getObjectByName(name);
  assert.ok(drive?.isGroup&&drive.children.some(n=>n.isMesh&&n.material.vertexColors),name);
  const slide=drive.userData.slide;
  const stepped=[];
  if(slide){
    const start=new T.Vector3(...slide.origin),delta=new T.Vector3(...slide.delta);
    assert.ok(delta.length()>.03,name);
    for(let i=0;i<=180;i++){
      asset.pose("working",i/30);
      const u=drive.position.clone().sub(start).dot(delta)/delta.lengthSq();
      assert.ok(u>=-1e-6&&u<=1.000001,name+" beyond rail");
      assert.ok(start.clone().addScaledVector(delta,u).distanceTo(drive.position)<1e-6,name+" off axis");
      stepped.push(u);
    }
    const peak=stepped.findIndex(u=>u>.99);
    assert.ok(stepped[0]<.01&&peak>0&&stepped.slice(peak).some(u=>u<.01),name+" return stroke");
  }else{
    asset.pose("working",0);
    const origin=drive.quaternion.clone();
    asset.pose("working",.7);
    assert.ok(origin.angleTo(drive.quaternion)>.5,name+" rotation");
  }
  asset.pose("working",.51);
  drive.updateMatrix();
  const stopped=drive.matrix.clone();
  for(const state of ["idle","offline","idle"]){
    asset.pose(state,8);
    drive.updateMatrix();
    assert.ok(drive.matrix.equals(stopped),name+" moved while "+state);
  }
  asset.pose("working",1.24);
  drive.updateMatrix();
  assert.ok(!drive.matrix.equals(stopped),name+" did not restart");
}

function checkSigns(asset,id){
  const states=["idle","working","offline"];
  const marks=states.map(state=>asset.root.getObjectByName(id+"-"+state));
  for(const [i,state] of states.entries()){
    asset.pose(state,.7);
    asset.root.updateMatrixWorld(true);
    assert.deepEqual(marks.map(g=>g.visible),states.map(s=>s===state));
    assert.equal(marks[i].children.length,2);
    for(const [j,face] of marks[i].children.entries()){
      // Aim through a triangle of the actual glyph. A pause sign has a gap at the centre.
      const g=face.geometry,point=new T.Vector3();
      for(let v=0;v<3;v++)point.add(new T.Vector3().fromBufferAttribute(g.attributes.position,g.index?.getX(v)??v));
      face.localToWorld(point.multiplyScalar(1/3));
      const side=j===0?1:-1;
      point.z+=2*side;
      const ray=new T.Raycaster(point,new T.Vector3(0,0,-side));
      const hit=ray.intersectObject(asset.root,true).find(h=>h.object.parent.visible);
      assert.equal(hit?.object.uuid,face.uuid,id+" "+state+" blocked on side "+side);
    }
  }
}

function variants(ids,check){
  for(const id of ids){
    const isStarter=Object.hasOwn(STARTER_ASSETS,id);
    const catalog=isStarter?STARTER_ASSETS:PRODUCTION_ASSETS;
    for(let level=1;level<=catalog[id].maxLevel;level++){
      const {asset}=batchEquipment((isStarter?createStarterAsset:createProductionAsset)(id,level));
      try{check(asset,id,level)}finally{asset.dispose()}
    }
  }
}

test("B12 · six starter benches retain their moving parts, upgrades and rear lamps after batching",()=>{
  variants(Object.keys(starter),(asset,id,level)=>{
    const [body,drive]=starter[id];
    const part=key=>asset.root.getObjectByName("starter-"+key);
    painted(part(body),benches[body]);
    if(id==="bilancia")assert.equal(!!part("calibrator"),level===2);
    if(id==="hplc"){
      assert.equal(!!part("consoleCase"),level>=2);
      assert.equal(!!part("analyzerTower"),level===3);
    }
    checkDrive(asset,"starter-"+drive);
    const lamp=part("rear-signal");
    assert.ok(lamp.position.z<0);
    for(const [state,tint] of [["working","3be8a8"],["idle","8da49b"],["offline","b34b43"]]){
      asset.pose(state,.4);
      assert.equal(lamp.material.color.getHexString(),tint,id);
    }
  });
});

test("B12 · nine office, pilot and QC models respect manual and motorised parts with both signals in view",()=>{
  variants(Object.keys(desksAndCarts),(asset,id,level)=>{
    const [body,drive]=desksAndCarts[id];
    painted(asset.root.getObjectByName(body+"-body"),desks[body==="selfcheck"?"selfCheckBody":body+"Body"]);
    if(id==="micro")painted(asset.root.getObjectByName("micro-incubator"),desks["incubator"+level]);
    if(id==="scrivania"){
      const drawer=asset.root.getObjectByName("executive-drawer");
      const chair=asset.root.getObjectByName("executive-chair");
      painted(drawer.children[0],desks.executiveDrawer);
      painted(chair.getObjectByName("executive-seat"),desks.executiveChair);
      for(const state of ["working","idle","offline","working"])for(let i=0;i<180;i++){
        asset.pose(state,i/24);
        assert.deepEqual(drawer.position.toArray(),[-.572,.559,.164]);
        assert.equal(chair.position.z,.325);
        assert.equal(chair.rotation.y,0);
      }
    }else checkDrive(asset,body+"-"+drive);
    checkSigns(asset,id);
  });
});

test("B12 · sixteen fitted machines keep their new enamel, including each rack and both scanning heads",()=>{
  variants(fitted,(asset,id,level)=>{
    const part=asset.root.getObjectByName("campus-fitting-"+id);
    painted(part,campusFittings[id==="scaffale"?id+level:id],id==="hvac");
    if(id==="scaffale")assert.equal(part.parent.name,"rack-frame");
    if(id==="ipc"||id==="accettazione"){
      checkDrive(asset,id==="ipc"?"ipc-scan":"receiving-reader");
      checkSigns(asset,id);
    }
  });
});
