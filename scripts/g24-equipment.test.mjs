import test from "node:test";
import assert from "node:assert/strict";
import {ShaderLib} from "three";
import {createStarterAsset,hasStarterAsset,STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";
import {equipmentStop} from "../src/tycoon/art/equipmentFinish.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {equipmentScreenTexture} from "../src/tycoon/art/screenTexture.ts";

const passive=new Set(["angolo-lettura","poltrona","divano","tavolo-mensa","tavolo-gioco"]);
const definitions={...STARTER_ASSETS,...PRODUCTION_ASSETS};

test("G2.4 · room service, broken equipment and load shedding do not mask one another",()=>{
  for(const running of [true,false]){
    assert.equal(equipmentStop(false,false,false,false,false,running),"unpowered");
    assert.equal(equipmentStop(true,true,true,false,true,running),"unpowered");
    assert.equal(equipmentStop(true,false,true,false,false,running),"blocked");
    assert.equal(equipmentStop(true,false,false,true,false,running),"blocked");
    assert.equal(equipmentStop(true,false,false,false,false,running),undefined);
    assert.equal(equipmentStop(true,false,false,false,true,running),running?undefined:"blocked");
  }
});

test("G2.4 · all installed variants keep their finish through batching, shutdown and restart",t=>{
  let count=0;
  for(const [id,{maxLevel}] of Object.entries(definitions))for(let level=1;level<=maxLevel;level++){
    for(const stock of id==="scaffale"?["api","solvent","eccipient"]:[undefined]){
      const raw=hasStarterAsset(id)?createStarterAsset(id,level):createProductionAsset(id,level,stock);
      const {asset}=batchEquipment(raw);
      const materials=new Set();
      asset.root.traverse(node=>{if(node.isMesh)materials.add(node.material);});
      const paint=[...materials].find(m=>m.customProgramCacheKey()==="aurelia-equipment-enamel-v1");
      assert.ok(paint,id);
      const shader={...ShaderLib.standard,uniforms:{}};
      paint.onBeforeCompile(shader);
      assert.match(shader.vertexShader,/gearPoint=position/);
      assert.match(shader.fragmentShader,/float gearPaint/);
      assert.match(shader.fragmentShader,/float stripe/);
      assert.ok(shader.uniforms.gearMode);
      const powered=!passive.has(id);
      const check=(state,value)=>{
        assert.equal(asset.root.userData.equipmentState,powered?state:undefined,id+" "+state);
        assert.equal(shader.uniforms.gearMode.value,powered?value:0,id+" finish");
      };
      const lit=()=>[...materials].some(m=>m.emissiveIntensity>=.5);
      const red=()=>[...materials].some(m=>m.color.getHexString()==="b34b43");
      try{
        check("ready",0);
        asset.pose("working",.31);check("working",1);
        assert.equal(lit(),powered,id);
        asset.pose("offline",1,"blocked");check("blocked",2);
        assert.equal(red(),powered,id);assert.ok(!lit(),id);
        for(const time of [2,0,0]){
          asset.pose("offline",time,"unpowered");check("unpowered",-1);
          assert.equal(red(),false,id);assert.ok(!lit(),id);
        }
        asset.pose("idle",0);check("ready",0);
        assert.equal(red(),false,id);
        asset.pose("working",0);check("working",1);
        assert.equal(lit(),powered,id);
        asset.pose("offline",5);check("blocked",2);
        assert.equal(red(),powered,id);
      }finally{asset.dispose();asset.dispose();}
      asset.pose("idle",6);
      check("blocked",2);
      assert.equal(asset.root.children.length,0);
      count++;
    }
  }
  t.diagnostic(Object.keys(definitions).length+" models, "+passive.size+" passive, "+count+" configurations");
});

test("G2.4 · screens share a bounded set of readouts, never a texture per frame", t=>{
  const before=globalThis.document;
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document;});
  let drawn=0;
  globalThis.document={createElement:()=>({getContext:()=>({
    beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){drawn++;},
  })})};
  const screens=new Set();
  for(const id of Object.keys(definitions)){
    const variants=new Set();
    for(const state of ["unpowered","blocked","ready","working"]){
      const texture=equipmentScreenTexture(id,state);
      assert.ok(texture);
      assert.equal(texture,equipmentScreenTexture(id,state));
      variants.add(texture);screens.add(texture);
    }
    assert.equal(variants.size,4);
  }
  assert.equal(screens.size,10);
  assert.ok(drawn>50);
  const x=createStarterAsset("reattore"),y=createStarterAsset("reattore");
  let disposed=0;
  screens.forEach(tex=>tex.addEventListener("dispose",()=>disposed++));
  const has=(asset,state)=>{
    let hit=false;
    asset.root.traverse(o=>{if(o.isMesh && o.material.map===equipmentScreenTexture("reattore",state))hit=true;});
    assert.ok(hit,state);
  };
  x.pose("working",1);has(x,"working");has(y,"ready");
  x.pose("offline",0,"unpowered");has(x,"unpowered");
  let panel;
  x.root.traverse(n=>{if(n.isMesh&&n.material.map===equipmentScreenTexture("reattore","unpowered"))panel=n.material;});
  assert.equal(panel.emissiveIntensity,0);
  x.pose("offline",0,"blocked");assert.ok(panel.emissiveIntensity>0);
  x.pose("offline",0);assert.equal(panel.emissiveIntensity,0);
  x.dispose();has(y,"ready");y.dispose();
  assert.equal(disposed,0);
});
