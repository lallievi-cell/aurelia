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
  const families={timber:["hq","regulatory","lounge","classroom"],industrial:["warehouse","shipping","pack","quarantine"],resin:["pilot","plant","sterile","cold"],terrazzo:["qc","discovery","preclinical","stability"],vinyl:["phase1","phase23","gown"],rubber:["power","water"]};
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
test("room signage covers all existing types including welfare rooms, with opposite non-door walls",()=>{
  assert.equal(Object.keys(ROOM_SIGN_CODES).length,22);
  assert.equal(new Set(Object.values(ROOM_SIGN_CODES).map(x=>x[0])).size,22);
  for(const type of Object.keys(ROOM_SIGN_CODES))assert.ok(roomSignCode(type).every(Boolean));
  assert.deepEqual(roomSignCode("canteen"),["MEN","MENSA"]);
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

import {planStaffStance,isStaffStanceClear,STAFF_CLEARANCE,STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";
test("staff stance avoids an occupied doorway and actual equipment footprint",()=>{
 const room={minX:0,maxX:4.8,minZ:0,maxZ:4.8};
 const machine={minX:.45,maxX:1.95,minZ:.65,maxZ:1.75};
 const other={minX:2.9,maxX:4.3,minZ:.65,maxZ:1.75};
 const obstacles=[machine,other];
 const waiting=planStaffStance(room,{x:1.2,z:1.2},obstacles);
 assert.ok(waiting&&isStaffStanceClear(waiting,room,obstacles));
 const working=planStaffStance(room,{x:1.2,z:1.2},obstacles,[],machine);
 assert.ok(working&&isStaffStanceClear(working,room,obstacles));
 assert.ok(working.z>=machine.maxZ+STAFF_CLEARANCE);
 const second=planStaffStance(room,{x:1.2,z:1.2},obstacles,[working],machine);
 assert.ok(second&&Math.hypot(second.x-working.x,second.z-working.z)>=STAFF_SEPARATION);
 assert.deepEqual(planStaffStance(room,{x:1.2,z:1.2},obstacles,[],machine),working);
});
test("staff stance handles station near wall, furnishing and fully obstructed space",()=>{
 const room={minX:-4.8,maxX:4.8,minZ:-3.6,maxZ:3.6};
 const station={minX:-.85,maxX:.85,minZ:2.15,maxZ:3.15};
 const furniture={minX:-2.1,maxX:-1.1,minZ:2,maxZ:3.4};
 const point=planStaffStance(room,{x:0,z:2.7},[station,furniture],[],station);
 assert.ok(point&&isStaffStanceClear(point,room,[station,furniture]));
 assert.equal(planStaffStance(room,{x:0,z:0},[room]),null);
});

import { createRoomDecor, planRoomDecor, attachWallDecor, planWallDecor } from "../src/tycoon/art/roomDecor.ts";
test("M3.4a purchased objects fit the reserved floor and wall surfaces at all door orientations",()=>{
  for(const side of ["N","E","S","W"]){
    const o={roomType:"hq",width:7.2,depth:7.2,height:2,door:{side,offset:0},occupied:[],windows:true,
      extraDecor:["jukebox-riviera","colonna-prisma","mappa-campus"]};
    const plan=planRoomDecor(o);
    const {floorProps}=createRoomDecor(o);
    for(const i of [0,1]){
      const object=floorProps.find(m=>m.userData.ownedIndex===i);
      const {bounds:b}=plan.find(p=>p.ownedIndex===i);
      const box=new THREE.Box3().setFromObject(object);
      assert.ok(box.min.x>=b.x-b.width/2-1e-5&&box.max.x<=b.x+b.width/2+1e-5);
      assert.ok(box.min.z>=b.z-b.depth/2-1e-5&&box.max.z<=b.z+b.depth/2+1e-5);
      assert.ok(box.min.y>=.16-1e-5&&box.max.y<1.6);
    }
    const root=new THREE.Group();
    for(const edge of ["N","E","S","W"]){
      const wall=new THREE.Group(),upper=new THREE.Group();
      wall.name="envelope-"+edge;upper.name="upper";root.add(wall);wall.add(upper);
    }
    attachWallDecor(root,o);
    const map=root.getObjectByName("aurelia-wall-map");
    const placed=planWallDecor(o).find(p=>p.ownedIndex===2);
    assert.equal(map.userData.ownedIndex,2);
    assert.notEqual(placed.side,side);
    assert.equal(map.parent.parent.name,"envelope-"+placed.side);
    const size=new THREE.Box3().setFromObject(map).getSize(new THREE.Vector3());
    assert.ok(size.x<=placed.width+1e-5&&size.y<=placed.height+1e-5);
  }
});

import {load} from "./aurelia-test-loader.mjs";
import {roomExampleAsset} from "../src/tycoon/art/roomExampleAsset.ts";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";
import {ART_SCALE} from "../src/tycoon/art/direction.ts";
test("M3.4d catalog vignettes fit the shell with compatible level-one equipment",()=>{
  const {ROOMS,gearDef}=load("src/tycoon/model.ts");
  assert.equal(ROOMS.length,Object.keys(ROOM_EXAMPLES).length);
  for(const def of ROOMS){
    const sample=roomExampleAsset(def),ids=ROOM_EXAMPLES[def.type];
    try{
      assert.ok(ids.length>=2&&ids.length<=def.anchors);
      assert.deepEqual(sample.root.children.map(child=>child.name),ids);
      const boxes=[];
      sample.root.updateMatrixWorld(true);
      for(const child of sample.root.children){
        const gear=gearDef(child.name),box=new THREE.Box3().setFromObject(child,true);
        assert.equal(gear.room,def.type);
        assert.ok(ids.filter(x=>x===gear.id).length<=(gear.limit??Infinity));
        assert.ok(!box.isEmpty());
        const w=def.w*ART_SCALE.tileReference/2-.13,d=def.h*ART_SCALE.tileReference/2-.13;
        assert.ok(box.min.x>=-w&&box.max.x<=w&&box.min.z>=-d&&box.max.z<=d,child.name+" outside "+def.type);
        assert.ok(boxes.every(b=>!b.intersectsBox(box)),child.name+" overlaps in "+def.type);
        boxes.push(box);
      }
    }finally{sample.dispose();}
    assert.equal(sample.root.children.length,0);
  }
});
