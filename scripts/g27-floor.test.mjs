import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "./aurelia-test-loader.mjs";
import { applyRoomInlay } from "../src/tycoon/art/roomInlay.ts";
import { roomFinishLevel, floorBorder } from "../src/tycoon/art/floorProgression.ts";
import { DOOR_WIDTH } from "../src/tycoon/engine/wallPlan.ts";

const {ROOMS,roomSizeAllowed}=load("src/tycoon/model.ts");

test("G2.7 · installed levels are independent of size and the control room stays at its only level",()=>{
  assert.equal(ROOMS.filter(r=>roomFinishLevel(r.type,3)===3).length,30);
  for(const n of [undefined,0,1.8,NaN,Infinity,-2])assert.equal(roomFinishLevel("pilot",n),1);
  assert.equal(roomFinishLevel("energycenter",3),1);
  assert.equal(roomFinishLevel("automation",3),1);
  assert.equal(roomFinishLevel("verification",3),1);
  assert.equal(roomFinishLevel("pilot",7),3);
  assert.equal(roomFinishLevel("pilot",2),2);
});

test("G2.7 · floor trim follows all legal footprints and leaves every real door clear",t=>{
  let count=0;
  for(const {type} of ROOMS){
    if(type==="verification"||type==="energycenter"||type==="automation")continue;
    for(let w=1;w<=10;w++)for(let h=1;h<=10;h++){
      if(!roomSizeAllowed(type,{w,h}))continue;
      for(const level of [2,3]){
        const {floorEdges,floorPassage}=floorBorder(type,level,w*2.4,h*2.4);
        assert.equal(floorEdges.value.x,w*1.2);
        assert.equal(floorEdges.value.y,h*1.2);
        assert.equal(floorEdges.value.z,level-2);
        assert.ok(floorPassage.value.w<0);
        for(const [side,x,z] of [["N",0,-1],["W",-1,0],["E",1,0],["S",0,1]]){
          const n=x?h:w;
          for(let index=0;index<n;index++){
            const offset=(index+.5-n/2)*2.4;
            const door={side,offset};
            const {value}=floorBorder(type,level,2.4*w,2.4*h,door).floorPassage;
            assert.deepEqual(value.toArray().slice(0,3),[x,z,offset]);
            assert.ok(value.w>DOOR_WIDTH/2&&value.w<1.2);
            count++;
          }
        }
      }
    }
  }
  t.diagnostic(count+" level and entrance combinations");
});

test("G2.7 · inlays share by type and level. The shader keeps every Three chunk and texture lifetime",t=>{
  const original=Object.getOwnPropertyDescriptors(globalThis);
  globalThis.Path2D=class {};
  globalThis.document={createElement:()=>({getContext:()=>({
    save(){}, restore(){}, translate(){}, scale(){}, stroke(){}, fill(){}, rotate(){}
  })})};
  t.after(()=>{
    for(const key of ["document","Path2D"]){
      if(original[key])Object.defineProperty(globalThis,key,original[key]);
      else delete globalThis[key];
    }
  });
  const create=(level,w=7.2)=>{
    const mat=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(w*.98,.16,4.8*.98);
    const original=geometry.attributes.position.array.slice();
    applyRoomInlay(mat,geometry,"pilot",w,4.8,level,{side:"E",offset:1.2});
    const program={...THREE.ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(program);
    assert.deepEqual(geometry.attributes.position.array,original);
    assert.ok(program.vertexShader.includes("#include <begin_vertex>"));
    assert.ok(program.fragmentShader.includes("#include <color_fragment>"));
    assert.ok(program.fragmentShader.includes("#include <map_fragment>"));
    assert.ok(!program.vertexShader.includes("shader.uniforms"));
    assert.equal(program.fragmentShader.includes("floorPassage"),level>1);
    if(level>1)assert.equal(program.uniforms.floorEdges.value.x,w*.5);
    return {map:program.uniforms.inlayMap.value,key:mat.customProgramCacheKey(),dispose(){mat.dispose();geometry.dispose();}};
  };
  const base=create(1),slate=create(2),gold=create(3),expanded=create(3,9.6);
  assert.equal(new Set([base.map,slate.map,gold.map]).size,3);
  assert.equal(gold.map,expanded.map);
  assert.equal(slate.key,gold.key);
  assert.notEqual(slate.key,base.key);
  let released=0;
  for(const layer of [base,slate,gold])layer.map.addEventListener("dispose",()=>released++);
  base.dispose();slate.dispose();gold.dispose();gold.dispose();
  assert.equal(released,2);
  expanded.dispose();
  assert.equal(released,3);
});
