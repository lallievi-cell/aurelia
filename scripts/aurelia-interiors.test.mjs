import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { FURNITURE, planInterior, createStarterInterior, interiorReservations, isInteriorKind } from "../src/tycoon/art/starterInteriors.ts";
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.width+b.width)/2&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2;
for(const kind of Object.keys(FURNITURE)){
  test(kind+" furniture geometry fits conservative reserved footprint",()=>{
    for(const side of ["N","E","S","W"]){
      const o={kind,width:7.2,depth:4.8,door:{side,offset:0},occupied:[]};
      const root=createStarterInterior(o);
      const p=root.userData.placement;assert.ok(p);
      root.updateMatrixWorld(true);
      const b=new THREE.Box3().setFromObject(root);
      assert.ok(b.min.x>=p.x-p.bounds.width/2-1e-5);
      assert.ok(b.max.x<=p.x+p.bounds.width/2+1e-5);
      assert.ok(b.min.z>=p.z-p.bounds.depth/2-1e-5);
      assert.ok(b.max.z<=p.z+p.bounds.depth/2+1e-5);
      assert.ok(b.min.y>=.16-1e-5);
      assert.ok(b.max.y<=.16+FURNITURE[kind].height+1e-5);
      const gs=new Set(),ms=new Set();
      root.traverse(m=>{if(m.isMesh){gs.add(m.geometry);ms.add(m.material);}});
      gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
    }
  });
  test(kind+" interior is optional and cannot occupy reserved station or doorway",()=>{
    const occupied=[{x:0,z:-1.6,width:2.4,depth:1.6}];
    const o={kind,width:7.2,depth:4.8,door:{side:"S",offset:0},occupied};
    const p=planInterior(o);assert.ok(p);assert.ok(!overlap(p.bounds,occupied[0]));
    assert.ok(!overlap(p.bounds,{x:0,z:1.2,width:2.4,depth:2.4}));
    const full={...o,occupied:[{x:0,z:0,width:7.2,depth:4.8}]};
    assert.equal(planInterior(full),null);
    assert.equal(createStarterInterior(full).children.length,0);
  });
}

test("live starter footprints protect empty slots, potential walking paths and doorway",()=>{
  for(const [kind,w,h] of [["hq",2,2],["warehouse",3,2],["pilot",3,2],["qc",2,2]]){
    const width=w*2.4,depth=h*2.4;
    const anchors=Array.from({length:w},(_,i)=>({x:-width/2+1.2+i*2.4,z:-depth/2+1.2}));
    const occupied=interiorReservations(width,depth,anchors);
    const door={side:"S",offset:-width/2+1.2};
    const o={kind,width,depth,door,occupied};
    const placement=planInterior(o);
    assert.ok(placement,kind+" typical starter room has space for distinctive furniture");
    assert.ok(occupied.every(b=>!overlap(b,placement.bounds)));
    assert.ok(!overlap({x:door.offset,z:depth/2-1.2,width:2.4,depth:2.4},placement.bounds));
    assert.equal(isInteriorKind(kind),true);
    for(const side of ["N","E","S","W"]){
      const p=planInterior({...o,door:{side,offset:0}});
      if(p)assert.ok(occupied.every(b=>!overlap(b,p.bounds)));
    }
  }
  assert.equal(isInteriorKind("lounge"),false);
  assert.equal(isInteriorKind("toString"),false);
});
