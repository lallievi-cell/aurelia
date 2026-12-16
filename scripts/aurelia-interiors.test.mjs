import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { FURNITURE, planInterior, createStarterInterior, interiorReservations } from "../src/tycoon/art/starterInteriors.ts";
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

test("live starter footprints reserve all allocated stations and cardinal walking lanes",()=>{
  for(const [kind,cols,rows,slots] of [["hq",2,2,2],["warehouse",3,2,3],["pilot",3,2,3],["qc",2,2,2]]){
    const anchors=Array.from({length:slots},(_,i)=>({c:i%cols,r:Math.floor(i/cols)}));
    const occupied=interiorReservations(cols,rows,anchors);
    const o={kind,width:cols*2.4,depth:rows*2.4,door:{side:"S",offset:-(cols-1)*1.2},occupied};
    const p=planInterior(o);assert.ok(p,kind+" starter room should have a safe furniture location");
    assert.ok(occupied.every(b=>!overlap(p.bounds,b)),kind+" protected footprints");
    assert.deepEqual(planInterior(o),p,"stable placement");
  }
  assert.equal(planInterior({kind:"qc",width:2.4,depth:2.4,occupied:interiorReservations(1,1,[{c:0,r:0}])}),null);
});

import { floorMarks, roomFloorFinish } from "../src/tycoon/art/floorCharacter.ts";
test("functional floor finish families cover existing rooms and future lounge",()=>{
  const families={timber:["hq","regulatory","lounge"],industrial:["warehouse","shipping","pack","quarantine"],resin:["pilot","plant","sterile","cold"],terrazzo:["qc","discovery","preclinical","stability"],vinyl:["phase1","phase23","gown"],rubber:["power","water"]};
  for(const [finish,types] of Object.entries(families))for(const type of types){
    const p=roomFloorFinish(type,true);
    assert.equal(p.finish,finish);assert.ok(p.roughness>=.6&&p.roughness<=1);
    assert.equal(p.metalness,0);
    assert.equal(roomFloorFinish(type,false).finish,"resin");
  }
  assert.equal(roomFloorFinish("unknown",true).finish,"resin");
});
test("floor patterns are deterministic, bounded and never use world geometry",()=>{
  for(const finish of ["timber","industrial","resin","terrazzo","rubber","vinyl"]){
    const marks=floorMarks(finish);
    assert.deepEqual(marks,floorMarks(finish));
    assert.ok(marks.length<=300);
    for(const m of marks){
      assert.ok(m.x>=0&&m.y>=0&&m.w>0&&m.h>0);
      assert.ok(m.x+m.w<=1+1e-8&&m.y+m.h<=1+1e-8);
      assert.ok(m.gray>=200&&m.gray<=255);
    }
    if(finish==="resin"||finish==="terrazzo")assert.equal(marks.length,0);
    else assert.ok(marks.length>0);
  }
  assert.notDeepEqual(floorMarks("vinyl"),floorMarks("industrial"));
});

import { ROOM_SIGN_CODES,roomSignPlan,roomSignCode } from "../src/tycoon/art/roomSignage.ts";
test("room signage covers all existing types and lounge, with opposite non-door walls",()=>{
  assert.equal(Object.keys(ROOM_SIGN_CODES).length,20);
  assert.equal(new Set(Object.values(ROOM_SIGN_CODES).map(x=>x[0])).size,20);
  for(const type of Object.keys(ROOM_SIGN_CODES))assert.ok(roomSignCode(type).every(Boolean));
  assert.deepEqual(roomSignCode("unknown"),["",""]);
  for(const width of [2.4,4.8,7.2])for(const depth of [2.4,4.8,7.2])for(const height of [1.65,1.97,2.29])for(const door of [undefined,"N","E","S","W"]){
    const p=roomSignPlan(width,depth,height,door);
    assert.equal(p.length,2);
    assert.ok(p.every(x=>x.side!==door&&x.y-.09>=1.30&&x.y+.09<height-.12));
    assert.ok(p.every(x=>x.width<=1.58&&x.width<=(["N","S"].includes(x.side)?width:depth)-.30+1e-8));
    assert.ok(["NS","EW"].includes(p.map(x=>x.side).join("")));
    assert.equal(p[0].inside,-p[1].inside);
  }
  assert.deepEqual(roomSignPlan(1,2.4,1.65),[]);
});
