import test from "node:test";
import assert from "node:assert/strict";
import { ShaderLib } from "three";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { createStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { equipmentScreenTexture } from "../src/tycoon/art/screenTexture.ts";

function control(raw){
  const {asset}=batchEquipment(raw);
  let paint;
  asset.root.traverse(n=>{
    if(n.isMesh&&n.material.customProgramCacheKey()==="aurelia-equipment-enamel-v1")paint=n.material;
  });
  const shader={...ShaderLib.standard,uniforms:{}};
  paint.onBeforeCompile(shader);
  const {gearMode,gearPhase}=shader.uniforms;
  return {asset,paint,sample:(...args)=>{
    asset.pose(...args);
    return [gearMode.value,gearPhase.value];
  }};
}

test("G2.9 · the plinth follows each instrument clock, including repeated frames and the reduced pose",()=>{
  const units=[control(createStarterAsset("reattore")),control(createProductionAsset("console-rete")),control(createProductionAsset("selettore-linea")),
    control(createProductionAsset("isolatore")),control(createProductionAsset("divano"))];
  try{
    const passive=units.at(-1);
    for(const {asset,paint,sample} of units.slice(0,-1)){
      const version=paint.version;
      const active=sample("working",.75);
      assert.equal(active[0],1);
      assert.ok(active[1]>0);
      assert.deepEqual(sample("working",.75),active);
      assert.deepEqual(sample("working",2.75),active);
      assert.deepEqual(sample("working",0),[1,0]);
      assert.deepEqual(sample("working",Number.NaN),[1,0]);
      assert.deepEqual(sample("offline",2.2,"blocked"),[2,0]);
      assert.deepEqual(sample("offline",2.2,"unpowered"),[-1,0]);
      assert.deepEqual(sample("idle",.75),[0,0]);
      assert.equal(paint.version,version,"no recompilation at a state change");
      assert.deepEqual(sample("working",.75),active);
      assert.deepEqual(passive.sample("working",.75),[0,0]);
      assert.equal(asset.root.userData.equipmentState,"working");
      assert.equal(passive.asset.root.userData.equipmentState,undefined);
    }
  }finally{for(const {asset} of units)asset.dispose()}
});

test("G2.9 · operating symbols remain distinct without colour, alerts replace the chart and shutdown is dark",t=>{
  const original=globalThis.document;
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
  globalThis.document={createElement:()=>{
    const marks=[];
    const context={
      beginPath(){},stroke(){},moveTo(x,y){marks.push(["M",x,y])},
      lineTo(x,y){marks.push(["L",x,y])},fillRect(x,y,w,h){marks.push(["R",x,y,w,h])},
    };
    return {getContext:()=>context,marks};
  }};
  const icons=[];
  for(const id of ["reattore","hplc","console-rete","gdp"]){
    const gestures=["unpowered","ready","working","blocked"].map(state=>
      equipmentScreenTexture(id,state).image.marks.filter(m=>m[1]<39&&m[2]>0));
    assert.deepEqual(gestures[0],[]);
    assert.equal(new Set(gestures.map(g=>JSON.stringify(g))).size,4);
    icons.push(gestures);
  }
  for(const icon of icons)assert.deepEqual(icon,icons[0]);
});

test("G2.9 · physical QC bars keep a clear backlight in all states, even after losing power",()=>{
  for(const id of ["autoverifica","analizzatore-rapido"]){
    const asset=createProductionAsset(id);
    try{
      asset.pose("working",0);
      let screen;
      asset.root.traverse(n=>{if(n.isMesh&&n.material.emissiveIntensity===.38)screen=n.material});
      assert.ok(screen,id);
      const backlights=new Set();
      for(const [activity,reason] of [["working"],["idle"],["offline","blocked"],["offline","unpowered"]]){
        asset.pose(activity,0,reason);
        assert.equal(screen.map,null);
        assert.equal(screen.emissiveMap,null);
        assert.equal(screen.emissiveIntensity===0,reason==="unpowered");
        backlights.add(screen.color.getHex());
      }
      assert.equal(backlights.size,4);
    }finally{asset.dispose()}
  }
});
