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

import { finishDetail, floorMarks, roomFloorFinish } from "../src/tycoon/art/floorCharacter.ts";
test("functional floor finish families cover existing rooms and future lounge",()=>{
  const families={timber:["hq","regulatory","lounge","classroom"],industrial:["warehouse","shipping","pack","quarantine"],resin:["pilot","plant","sterile","cold"],terrazzo:["verification","qc","discovery","preclinical","stability"],vinyl:["phase1","phase23","gown"],rubber:["power","water","energycenter","automation"]};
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
  assert.equal(Object.keys(ROOM_SIGN_CODES).length,33);
  assert.equal(new Set(Object.values(ROOM_SIGN_CODES).map(x=>x[0])).size,33);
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

import { DECOR_CATALOG } from "../src/tycoon/engine/roomComfort.ts";
test("all 59 catalog decor items fit room bounds, have real 3D relief, and never fall back to the generic poster",()=>{
  assert.equal(DECOR_CATALOG.length,59);
  const roomFor=zone=>zone==="verification"?"verification":zone==="plant"?"plant":zone==="automation"?"automation":zone==="energycenter"?"energycenter":zone==="proto"?"proto":zone==="devstudio"?"devstudio":zone==="meeting"?"meeting":zone==="wellness"?"wellness":zone==="arcade"?"arcade":zone==="qc"?"qc":zone==="warehouse"?"warehouse":zone==="hq"?"hq":zone==="hr"||zone==="cafe"?zone:zone==="pilot"?"pilot":zone==="classroom"?"classroom":zone==="power"?"power":["workshop","utility"].includes(zone)?"workshop":zone==="lounge"?"lounge":zone==="discovery"?"discovery":"hq";
  const sig=obj=>{
    let count=0;
    obj.traverse(m=>{if(m.isInstancedMesh)count+=m.count;else if(m.isMesh)count+=1;});
    const sz=new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    return `${count}:${sz.x.toFixed(3)}x${sz.y.toFixed(3)}x${sz.z.toFixed(3)}`;
  };
  const posterShell=new THREE.Group();
  for(const edge of ["N","E","S","W"]){
    const wall=new THREE.Group(),upper=new THREE.Group();
    wall.name="envelope-"+edge;upper.name="upper";posterShell.add(wall);wall.add(upper);
  }
  attachWallDecor(posterShell,{roomType:"arcade",width:9.6,depth:9.6,height:2,windows:false,occupied:[]});
  const posterObj=posterShell.getObjectByName("aurelia-wall-poster");
  assert.ok(posterObj,"expected baseline arcade poster");
  const fallbackSig=sig(posterObj);
  for(const item of DECOR_CATALOG){
    const o={roomType:roomFor(item.zone),width:9.6,depth:9.6,height:2,windows:false,occupied:[],
      ideaStatus:"ready",protoState:"ready",devProfile:"niche",partnershipActive:true,reserveRatio:.8,recoveryReturnWeek:4,arcadePairs:3,rapidOrders:3,selfCheckWeeks:4,
      receiptSlots:[true,false],renewalDue:9,recruiting:true,missedCoffee:1,booked:true,extraDecor:[item.id]};
    if(item.placement==="floor"){
      const p=planRoomDecor(o).find(x=>x.ownedIndex===0);
      assert.ok(p,item.id+" floor placement missing");
      const obj=createRoomDecor(o).floorProps.find(x=>x.userData.ownedIndex===0);
      assert.ok(obj,item.id+" floor object missing");
      const b=new THREE.Box3().setFromObject(obj);
      // 0.01m covers the axis-aligned corner of round rims rotated 45° (e.g. plant pot 0.175*sqrt(2)=0.2475 vs 0.24).
      assert.ok(b.min.x>=p.bounds.x-p.bounds.width/2-0.01&&b.max.x<=p.bounds.x+p.bounds.width/2+0.01,item.id+" x bounds");
      assert.ok(b.min.z>=p.bounds.z-p.bounds.depth/2-0.01&&b.max.z<=p.bounds.z+p.bounds.depth/2+0.01,item.id+" z bounds");
      assert.ok(b.min.y>=.16-1e-5&&b.max.y<1.6,item.id+" y bounds");
    }else{
      const shell=new THREE.Group();
      for(const edge of ["N","E","S","W"]){
        const wall=new THREE.Group(),upper=new THREE.Group();
        wall.name="envelope-"+edge;upper.name="upper";shell.add(wall);wall.add(upper);
      }
      const placed=planWallDecor(o).find(x=>x.ownedIndex===0);
      assert.ok(placed,item.id+" wall placement missing");
      attachWallDecor(shell,o);
      const obj=shell.getObjectsByProperty("type","Group").find(x=>x.userData.ownedIndex===0);
      assert.ok(obj,item.id+" wall object missing");
      assert.notEqual(obj.name,"aurelia-wall-poster",item.id+" must not map to fallback poster");
      assert.notEqual(sig(obj),fallbackSig,item.id+" must not render fallback poster geometry");
      const sz=new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
      assert.ok(sz.z>0.025,item.id+" must have 3D relief depth (got "+sz.z.toFixed(4)+")");
      assert.ok(sz.x<=Math.max(placed.width,0.58)+1e-5,item.id+" wall width "+sz.x.toFixed(4));
      assert.ok(sz.y<=Math.max(placed.height,0.46)+1e-5,item.id+" wall height "+sz.y.toFixed(4));
      assert.ok(sz.z<=0.24,item.id+" wall depth "+sz.z.toFixed(4));
    }
  }
});

import { decorZoneBlock } from "../src/tycoon/engine/roomComfort.ts";
import { STARTER_ASSETS, createStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS, createProductionAsset } from "../src/tycoon/art/productionAssets.ts";

function checkAtelier(root,id) {
  const mesh=root.getObjectByName("atelier-"+id);
  assert.ok(mesh?.isMesh,id+" missing Blender detail");
  assert.ok(mesh.material.vertexColors);
  const {color,position}=mesh.geometry.attributes;
  assert.equal(color.count,position.count);
  assert.ok(position.count>0 && position.count<=1500*3,id+" triangle budget");
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(color.array.every(Number.isFinite));
}

test("G4b · all levels of the 15 opening instruments have authored inlays",()=>{
  for (const [room,total] of [["hq",3],["pilot",5],["qc",7]]) {
    const models=Object.entries({...STARTER_ASSETS,...PRODUCTION_ASSETS}).filter(([,v])=>v.room===room);
    assert.equal(models.length,total);
    for(const [id,meta] of models)for(let level=1;level<=meta.maxLevel;level++){
      const asset=(Object.hasOwn(STARTER_ASSETS,id)?createStarterAsset:createProductionAsset)(id,level);
      try { checkAtelier(asset.root,id); } finally { asset.dispose(); }
    }
  }
});

test("G4b/G5b/G6a · buy, restore, render and sell every compatible decoration independently",()=>{
  const m=load("src/tycoon/model.ts"),ids=new Set();
  for(const [type,total] of [["hq",30],["pilot",11],["qc",12],["discovery",11],["warehouse",11]]) {
    const seed=m.newGame("Atelier","sintesi",2);
    const small=type==="discovery"||type==="warehouse";
    if(type==="discovery")seed.tech.push("scoperta");
    const game=type==="hq"?seed:small?m.placeRoom(seed,type,5,2):m.placeRoom(seed,type,4,3,{w:4,h:3});
    assert.notEqual(typeof game,"string",String(game));
    const room=game.rooms.find(r=>r.type===type);
    const items=DECOR_CATALOG.filter(d=>!decorZoneBlock(type,d));
    assert.equal(items.length,total);
    for(const d of items) {
      ids.add(d.id);
      const base=structuredClone(game);
      if(d.tech&&!base.tech.includes(d.tech))base.tech.push(d.tech);
      const next=m.buyRoomDecor(base,room.id,d.id);
      assert.notEqual(typeof next,"string",type+" "+d.id+" "+String(next));
      assert.equal(next.cash,base.cash-d.cost);
      const restored=JSON.parse(JSON.stringify(next));
      const current=restored.rooms.find(r=>r.id===room.id);
      assert.deepEqual(m.roomDecorState(restored,current).decor,[d.id]);
      const {options}=m.roomDecorLayout(restored,current);
      let obj,slot;
      if(d.placement==="wall"){
        const shell=new THREE.Group();
        for(const edge of ["N","E","S","W"]){
          const wall=new THREE.Group(),upper=new THREE.Group();
          wall.name="envelope-"+edge;upper.name="upper";shell.add(wall);wall.add(upper);
        }
        attachWallDecor(shell,options);
        obj=shell.getObjectsByProperty("type","Group").find(g=>g.userData.ownedIndex===0);
        slot=planWallDecor(options).find(p=>p.ownedIndex===0);
        const box=new THREE.Box3().setFromObject(obj,true);
        for(const [axis,extent] of [["x",slot.width],["y",slot.height]]) {
          assert.ok(box.min[axis]>=slot[axis]-extent/2-1e-5 && box.max[axis]<=slot[axis]+extent/2+1e-5,d.id);
        }
      } else {
        obj=createRoomDecor(options).floorProps.find(g=>g.userData.ownedIndex===0);
        slot=planRoomDecor(options).find(p=>p.ownedIndex===0);
      }
      checkAtelier(obj,slot.kind);
      const sold=m.sellRoomDecor(restored,room.id,0);
      assert.notEqual(typeof sold,"string");
      assert.deepEqual(sold.rooms.find(r=>r.id===room.id).decor??[],[]);
    }
  }
  assert.equal(ids.size,35);
});

import { createRoomEnvelope, DOOR_WIDTH } from "../src/tycoon/art/roomEnvelope.ts";
import { addInteriorDaylight } from "../src/tycoon/art/interiorDaylight.ts";

test("G4b.1 · integrated cabinets use one finish and keep the break station",()=>{
  for(const kind of ["hq","pilot","qc"]){
    const root=createStarterInterior({kind,width:4.8,depth:4.8,occupied:[]});
    const meshes=[];
    root.traverse(n=>{if(n.isMesh)meshes.push(n);});
    assert.equal(meshes.length,kind==="hq"?2:1);
    assert.equal(new Set(meshes.map(m=>m.material)).size,1);
    assert.ok(root.getObjectByName("fitted-"+kind));
    assert.equal(Boolean(root.getObjectByName("aurelia-hq-refreshments")),kind==="hq");
    let triangles=0;
    for(const mesh of meshes){
      const {color,position,normal}=mesh.geometry.attributes;
      assert.equal(position.count,color.count);
      assert.ok(normal.array.every(Number.isFinite));
      assert.ok(mesh.castShadow&&mesh.receiveShadow);
      triangles+=position.count/3;
      mesh.geometry.dispose();
    }
    assert.ok(triangles>0&&triangles<=2400,kind+" cabinet budget");
    meshes[0].material.dispose();
  }
});

test("G4b.1 · daylight follows the real glazed bays, with no light through the HQ emblem or doors",()=>{
  for(const roomType of ["pilot","hq","qc"]){
    const opts={roomType,width:7.2,depth:4.8,height:1.65,windows:true,online:true,accent:"#778899"};
    for(const side of ["N","E","S","W"]){
      const shell=createRoomEnvelope({...opts,door:{side,offset:0}});
      const panes=shell.glazing;
      assert.ok(panes.length);
      for(const p of panes.filter(p=>p.side===side)){
        assert.ok(Math.abs(p.center)-p.width/2>=DOOR_WIDTH/2-1e-6);
      }
      if(side!=="N"&&roomType==="hq")assert.ok(!panes.some(p=>p.side==="N"&&p.center< -1.2));
      const snapshot=structuredClone(panes);
      for(let i=0;i<4;i++)shell.setViewAngle(Math.PI/4+i*Math.PI/2);
      assert.deepEqual(panes,snapshot);
    }
    assert.deepEqual(createRoomEnvelope({...opts,windows:false}).glazing,[]);
  }
});

test("G4b.1 · projected light is bounded, secondary UVs leave the floor finish intact, texture is released",()=>{
  const geometry=new THREE.BoxGeometry(4.704,.16,4.704);
  const original=geometry.attributes.uv.array.slice();
  const pane={side:"N",center:1.2,width:1.5,sill:.65,head:1.25,mullion:0};
  const mat=new THREE.MeshStandardMaterial();
  addInteriorDaylight(mat,geometry,"qc",4.8,4.8,[],null);
  assert.equal(mat.lightMap,null);
  addInteriorDaylight(mat,geometry,"qc",4.8,4.8,[pane],null);
  assert.equal(mat.lightMap.channel,1);
  assert.deepEqual(geometry.attributes.uv.array,original);
  const {data,width,height}=mat.lightMap.image;
  const sample=(x,z)=>data[(Math.floor((.5-z/4.704)*height)*width+Math.floor((.5+x/4.704)*width))*4+2];
  assert.ok(sample(.4,-1.2)>sample(-.2,-1.2),"centre bar casts a shadow");
  assert.ok(sample(.4,-1.2)>130);
  assert.equal(sample(.4,1.2),0);
  const large=new THREE.MeshStandardMaterial();
  const slab=new THREE.BoxGeometry(23.52,.16,23.52);
  addInteriorDaylight(large,slab,"pilot",24,24,[pane],null);
  assert.ok(large.lightMap.image.data.length<=192*192*4);
  let disposed=0;
  mat.lightMap.addEventListener("dispose",()=>disposed++);
  mat.dispose();
  assert.equal(disposed,1);
  large.dispose();slab.dispose();geometry.dispose();
});

import { roomLabelAnchors, placeRoomLabels } from "../src/tycoon/art/roomReadability.ts";
import { wallSpans, glazedWidth } from "../src/tycoon/engine/wallPlan.ts";

test("G4f · plant activity finds space clear of equipment, staff, HUD and higher-priority labels",()=>{
 const badge={id:"plant",priority:1,x:195,y:275,width:124,height:31};
 const safe={x:195,y:335,width:350,height:530};
 const room={x:195,y:318,width:530,height:428};
 const blocked=[{x:224,y:250,width:85,height:100},{x:171,y:259,width:50,height:80}];
 const anchors=roomLabelAnchors(badge,room,safe,blocked);
 assert.ok(anchors.length>1);
 assert.deepEqual(anchors[0],{x:195,y:90.5});
 for(const p of anchors){
  assert.ok(p.x-62>=20&&p.x+62<=370&&p.y-15.5>=70&&p.y+15.5<=600);
  for(const b of blocked)assert.ok(Math.abs(p.x-b.x)>=67+b.width/2||Math.abs(p.y-b.y)>=20.5+b.height/2);
 }
 const issue={...badge,...anchors[0],id:"issue",priority:3};
 const placed=placeRoomLabels([{...badge,anchors},issue],390,700);
 assert.deepEqual(placed.map(p=>p.id),["issue","plant"]);
 assert.notEqual(placed[1].y,issue.y);
 assert.deepEqual(roomLabelAnchors(badge,room,safe,[safe]),[]);
 assert.deepEqual(roomLabelAnchors(badge,{...room,x:-700},safe,[]),[]);
 assert.deepEqual(roomLabelAnchors(badge,room,{...safe,width:80},[]),[]);
});

for(const [roomType,sizes] of [["plant",[[3,4],[4,3],[5,4],[6,6]]],["discovery",[[3,2],[2,3]]]])
test("G4f/G5a · double-sided "+roomType+" glazing preserves piers, sign band, door clearance and cutaways",()=>{
 for(const [w,d] of sizes){
  for(const side of ["N","E","S","W"]){
   const width=w*2.4,depth=d*2.4,length=side==="N"||side==="S"?width:depth;
   const offset=length/2-1.2;
   for(const level of [1,2,3]){
    const height=1.65+(level-1)*.32;
    const shell=createRoomEnvelope({roomType,width,depth,level,height,online:true,
      door:{side,offset},windows:true,accent:"#2683a0"});
    const gs=new Set(),ms=new Set();
    try{
     const panes=shell.glazing;
     assert.ok(panes.length);
     for(const p of panes){
      const size=p.side==="N"||p.side==="S"?width:depth;
      const span=wallSpans(size,p.side===side?offset:undefined).find(s=>s.start<=p.center&&p.center<=s.end);
      const bay=(span.end-span.start)/Math.ceil((span.end-span.start)/2.4);
      assert.ok(Math.abs(p.width-glazedWidth(bay)*.92)<1e-6);
      if(p.side===side)assert.ok(Math.abs(p.center-offset)>DOOR_WIDTH/2+p.width/2);
      assert.ok(p.sill>.6&&p.head<1.23&&p.mullion===0);
     }
     for(const sign of roomSignPlan(width,depth,height,side))assert.ok(sign.y-.09>.936+.344);
     shell.root.traverse(m=>{
      if(!m.isMesh)return;
      gs.add(m.geometry);ms.add(m.material);
      const box=m.geometry.boundingBox;
      assert.ok(box.min.z>=-.151&&box.max.z<=.151);
      assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
     });
     const wall=shell.root.getObjectByName("envelope-"+side);
     for(let i=0;i<4;i++){
      shell.setViewAngle(Math.PI/4+i*Math.PI/2);
      assert.equal(shell.root.userData.cutaways.length,2);
      assert.equal(wall.getObjectByName("upper").visible,!shell.root.userData.cutaways.includes(side));
      assert.ok(wall.getObjectByName("cutaway").visible);
     }
     shell.root.updateMatrixWorld(true);
     for(const dx of [-.61,0,.61]){
      const ray=new THREE.Raycaster(wall.localToWorld(new THREE.Vector3(offset+dx,.83,-.4)),
        new THREE.Vector3(0,0,1).transformDirection(wall.matrixWorld),0,.8);
      assert.equal(ray.intersectObject(wall,true).length,0,"open door");
     }
    }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose())}
   }
  }
 }
});

import { serviceCounter } from "../src/tycoon/art/serviceCounter.ts";

test("G4g/G5a · counters yield to stations, purchased decor, door tiles and staff routes",()=>{
 for(const [roomType,w,h,n] of [["plant",4,3,6],["discovery",3,2,3]]){
  const anchors=Array.from({length:n},(_,i)=>({c:i%w,r:Math.floor(i/w)}));
  const width=2.4*w,depth=2.4*h;
  const occupied=interiorReservations(w,h,anchors);
  const stations=[{x:width-1.2,z:depth-1.2,turn:0}];
  const spare={x:width/2-1.2,z:depth/2-1.2,width:2.4,depth:2.4};
  for(const side of ["N","E","S","W"]){
   const horizontal=side==="N"||side==="S",offset=1.2-(horizontal?width:depth)/2;
   const o={roomType,width,depth,door:{side,offset},height:1.65,windows:true,occupied};
   const counter=serviceCounter(roomType,o,true,stations);
   assert.ok(counter,roomType+" "+side);
   const {mesh,placement:{bounds}}=counter;
   try{
    const box=new THREE.Box3().setFromObject(mesh);
    assert.ok(box.min.x>=bounds.x-bounds.width/2-1e-5&&box.max.x<=bounds.x+bounds.width/2+1e-5);
    assert.ok(box.min.z>=bounds.z-bounds.depth/2-1e-5&&box.max.z<=bounds.z+bounds.depth/2+1e-5);
    assert.ok(box.min.y>=.15999&&box.max.y<1.04);
    assert.ok(mesh.material.vertexColors&&mesh.geometry.attributes.position.count<=3300);
    const door={x:horizontal?offset:(side==="W"?-1:1)*(width/2-1.2),
      z:horizontal?(side==="N"?-1:1)*(depth/2-1.2):offset,width:2.4,depth:2.4};
    for(const obstacle of [...occupied,spare,door,...planRoomDecor(o).map(d=>d.bounds)])
      assert.ok(!overlap(bounds,obstacle));
   }finally{mesh.geometry.dispose();mesh.material.dispose()}
   assert.equal(serviceCounter(roomType,{...o,occupied:[{x:0,z:0,width,depth}]},false,stations),null);
  }
 }
});

test("G5a · each discovery model has distinct painted geometry and two matching activity marks",()=>{
 const models=Object.entries(PRODUCTION_ASSETS).filter(([,def])=>def.room==="discovery");
 assert.equal(models.length,5);
 const profiles=new Set();
 for(const [id,def] of models)for(let level=1;level<=def.maxLevel;level++){
  const asset=createProductionAsset(id,level);
  try{
   let painted=0;
   asset.root.traverse(m=>{
    if(!m.isMesh||!m.material.vertexColors)return;
    const {position,color}=m.geometry.attributes;
    assert.equal(position.count,color.count);
    assert.ok(position.array.every(Number.isFinite));
    painted+=position.count/3;
   });
   assert.ok(painted>1400&&painted<2800,id+" "+painted);
   profiles.add(painted);
   for(const state of ["working","idle","offline"]){
    asset.pose(state,.3);
    for(const kind of ["working","idle","offline"]){
     const marks=asset.root.getObjectByName(id+"-"+kind);
     assert.equal(marks.visible,kind===state);
     assert.equal(marks.children.length,2);
     assert.ok(marks.children[0].position.z>0&&marks.children[1].position.z<0);
    }
   }
  }finally{asset.dispose()}
 }
 assert.equal(profiles.size,5);
});

test("G5b/G6a · purchased signs precede stock props, yield to saved poses and cut away with their walls",()=>{
 for(const [roomType,indicator] of [["discovery","portaschede"],["warehouse","tabella-finestre"]]){
  const o={roomType,width:7.2,depth:4.8,height:1.65,windows:true,occupied:[],door:{side:"W",offset:-1.2},
    extraDecor:["targa-qualita","poster-intuizioni","orologio-orbite",indicator]};
  const initial=planWallDecor(o);
  assert.deepEqual(initial.filter(p=>p.ownedIndex!==undefined).map(p=>p.ownedIndex).sort(),[0,1,2,3]);
  const first=initial.find(p=>p.ownedIndex===3);
  assert.equal(first.side,"N");
  const saved={...o,manualPoses:{1:{side:first.side,x:first.x}}};
  const moved=planWallDecor(saved);
  assert.equal(moved.find(p=>p.ownedIndex===1).x,first.x);
  assert.equal(moved.find(p=>p.ownedIndex===1).side,first.side);
  assert.equal(new Set(moved.map(p=>p.side+":"+p.x)).size,moved.length);
  assert.equal(moved.filter(p=>p.ownedIndex!==undefined).length,4);
  for(const status of roomType==="discovery"?["empty","pending","ready"]:["00","01","10","11"]){
   const options={...o,ideaStatus:status,receiptSlots:status.split("").map(c=>c==="1")};
   const shell=createRoomEnvelope({...options,online:true,accent:"#ff9933"});
   attachWallDecor(shell.root,options);
   const item=shell.root.getObjectByName("aurelia-wall-"+first.kind);
   assert.equal(item.userData.signal,status);
   checkAtelier(item,first.kind);
   assert.equal(item.parent.visible,true);
   const colors=[];
   item.traverse(m=>{if(m.isMesh&&m.material.emissiveIntensity>.5)colors.push(m.material.color.getHexString())});
   if(status==="pending")assert.ok(colors.includes("ffcb66"));
   if(status==="ready")assert.ok(colors.includes("6ef0ce"));
   if(roomType==="warehouse"){
    assert.equal(colors.includes("ff786b"),status.includes("1"));
    assert.equal(colors.includes("6ef0ce"),status.includes("0"));
   }
   shell.setViewAngle(5*Math.PI/4);
   assert.equal(item.parent.visible,false);
   shell.root.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
  }
 }
});

test("G6a · warehouse cargo, scanner and trolleys retain paired signals and unique Blender geometry",()=>{
 const models=Object.entries(PRODUCTION_ASSETS).filter(([,def])=>def.room==="warehouse");
 assert.equal(models.length,5);
 for(const [id,def] of models)for(let level=1;level<=def.maxLevel;level++){
  for(const material of id==="scaffale"?["api","solvent","eccipient"]:[undefined]){
   const asset=createProductionAsset(id,level,material);
   try{
    const painted=asset.root.children.filter(c=>c.isMesh&&c.material.vertexColors);
    assert.ok(painted.length);
    assert.ok(painted.every(c=>c.geometry.attributes.position.array.every(Number.isFinite)));
    if(id==="scaffale")assert.equal(painted.length,level+1+3*level);
    for(const state of ["idle","offline","working"]){
      asset.pose(state,.5);
      const mark=asset.root.getObjectByName(id+"-"+state);
      assert.ok(mark.visible&&mark.children[0].position.z>0&&mark.children[1].position.z<0);
    }
   }finally{asset.dispose()}
  }
 }
});

import {rackStock} from "../src/tycoon/art/rackStock.ts";
import {createUnloading} from "../src/tycoon/art/unloading.ts";

test("G6b · active racks share one stock across rooms without duplicating units or changing capacity",()=>{
  const m=load("src/tycoon/model.ts");
  const ok=value=>{assert.equal(typeof value,"object",String(value));return value};
  let g=m.newGame("Portico","sintesi",2);
  g.cash=1e7;
  g.tech.push("acquisti","movimentazione","ricevimento");
  for(const [x,z] of [[5,2],[0,3]]){
    g=ok(m.placeRoom(g,"warehouse",x,z));
    const id=g.rooms.at(-1).id;
    for(const [i,key] of ["api","solvent","eccipient"].entries())g=ok(m.installGear(g,id,i,"scaffale",key));
  }
  const last=g.rooms.at(-1).id;
  const loads=()=>[...rackStock(g,m.activeRacks(g)).values()].map(l=>l.units);
  g.api=5;g.solvent=0;g.eccipient=62;
  assert.deepEqual(loads(),[3,2,0,0,25,25]);
  g=ok(m.upgradeGear(g,last,0));
  assert.equal(m.capOf(g,"api"),87);
  assert.deepEqual(loads(),[2,3,0,0,25,25]);
  g=ok(m.expandRoom(g,last));
  g=ok(m.installGear(g,last,3,"transpallet"));
  assert.equal(m.capOf(g,"api"),12+25+55);
  const snapshot=structuredClone(g);
  assert.deepEqual(loads(),[2,3,0,0,25,28]);
  assert.deepEqual(g,snapshot);
  g.rooms.at(-1).halt=1;
  assert.deepEqual(loads(),[5,0,25]);
  assert.equal(m.capOf(g,"api"),37);
});

test("G6b · changing fill preserves the catalogue envelope for every rack level and material",()=>{
  for(const key of ["api","solvent","eccipient"])for(const level of [1,2,3]){
    const sample=createProductionAsset("scaffale",level,key);
    const ref=new THREE.Box3().setFromObject(sample.root);
    sample.dispose();
    for(const fill of [0,.001,1/3,.5,1,1.2]){
      const asset=createProductionAsset("scaffale",level,key,fill);
      const n=Math.ceil(Math.min(fill,1)*3*level);
      assert.equal(asset.root.userData.filledBays,n);
      assert.equal(asset.root.children.filter(c=>c.isMesh&&c.material.vertexColors).length,level+1+n);
      const box=new THREE.Box3().setFromObject(asset.root);
      assert.ok(ref.min.distanceTo(box.min)<1e-5&&ref.max.distanceTo(box.max)<1e-5);
      asset.dispose();
    }
  }
});

test("G6b · carrier sets down its load inside the entrance and withdraws with empty forks",()=>{
  for(const key of ["api","solvent","eccipient"])for(const units of [1,4]){
    const {root,pose}=createUnloading(key,units);
    const pallet=root.getObjectByName("loaded-pallet");
    const carrier=root.getObjectByName("carrier");
    assert.equal(pallet.children.length,Math.min(units,2));
    assert.ok(pallet.children.every(c=>c.name===key));
    for(let i=0;i<=100;i++){
      pose(i/100);
      // Measure vertices, not the rotated bounding cube of each wheel.
      const b=new THREE.Box3().setFromObject(root,true);
      assert.ok(b.min.x>-.65&&b.max.x<.65&&b.max.z<1.2+1.48&&b.min.y>=-1e-6&&b.max.y<1.44);
      if(i>=66){
        assert.equal(pallet.position.y,0);
        assert.equal(pallet.position.z,1.9+.47);
        assert.equal(carrier.getObjectByName("fork").position.y,0);
      }
    }
    assert.equal(carrier.position.z,0);
    assert.equal(pallet.material.opacity,0);
  }
});

test("G6c · choose a reachable local rack of the right material and allow room to turn",()=>{
  const {planRackDelivery}=load("src/tycoon/engine/rackDelivery.ts");
  const room={minX:0,maxX:12,minZ:0,maxZ:9};
  const entry={x:1.2,z:4};
  const left={minX:3,maxX:4,minZ:1,maxZ:2};
  const right={minX:9,maxX:10,minZ:4,maxZ:5};
  const barrier={minX:5,maxX:6,minZ:0,maxZ:9};
  const racks=[{slot:0,key:"api",bounds:right},{slot:1,key:"solvent",bounds:left}];
  const plan=(extra=[],people=[],key="api",active=racks)=>planRackDelivery(room,entry,[left,right,...extra],active,key,people);
  assert.equal(plan().slot,0);
  assert.equal(plan([barrier]),null);
  assert.equal(plan([barrier],[],"solvent").slot,1);
  assert.equal(plan([],[],"api",[]),null);
  assert.equal(plan([],[],"eccipient"),null);
  assert.equal(plan([], [entry]),null);
  const two=[racks[0],{...racks[1],key:"api"}];
  assert.equal(plan([],[],"api",two).slot,1);
  const wall=gap=>[{...barrier,maxZ:4-gap/2},{...barrier,minZ:4+gap/2}];
  assert.equal(plan(wall(1.2)),null);
  assert.equal(plan(wall(1.6)).slot,0);
  assert.equal(plan(wall(1.6),[{x:5.5,z:4}]),null);
});

test("G6c · loaded truck detours around furniture, drops short of the rack and reverses clear",()=>{
  const {planRackDelivery}=load("src/tycoon/engine/rackDelivery.ts");
  const room={minX:-2.4,maxX:2.4,minZ:1.2,maxZ:8.4};
  const entry={x:0,z:2.4};
  const rack={minX:-.47,maxX:.47,minZ:6.7,maxZ:7.8};
  const counter={minX:-.51,maxX:.51,minZ:3.55,maxZ:4.7};
  const plan=()=>planRackDelivery(room,entry,[rack,counter],[{slot:3,key:"api",bounds:rack}],"api",[]);
  assert.equal(plan(),null,"too little room to withdraw the forks");
  counter.maxZ=4.4;
  const route=plan();
  assert.equal(route.slot,3);
  assert.ok(route.points.some(p=>Math.abs(p.x)>1));
  const {root,pose,nearPerson}=createUnloading("api",3,route.points);
  const pallet=root.getObjectByName("loaded-pallet");
  const carrier=root.getObjectByName("carrier");
  const fork=root.getObjectByName("fork");
  let drop;
  for(let i=0;i<=200;i++){
    pose(i/200);
    // The parked pallet and moving carrier occupy separate rectangles.
    for(const part of [carrier,pallet]){
      const b=new THREE.Box3().setFromObject(part,true);
      for(const o of [counter,rack]){
        assert.ok(b.max.x<o.minX||b.min.x>o.maxX||b.max.z<o.minZ||b.min.z>o.maxZ,part.name+" obstacle at "+i);
      }
    }
    if(i===125){
      drop=pallet.position.clone();
      assert.equal(drop.y,0);
      assert.ok(Math.abs(Math.hypot(Math.max(0,rack.minX-drop.x,drop.x-rack.maxX),Math.max(0,rack.minZ-drop.z,drop.z-rack.maxZ))-.446)<1e-5);
    }
    if(drop)assert.ok(drop.distanceTo(pallet.position)<1e-6);
    if(i>=132){
      // The upright is taller than the runners. Only the tines may
      // overlap the pallet footprint as the truck backs out.
      const toPallet=pallet.matrixWorld.clone().invert().multiply(fork.matrixWorld);
      const vertices=fork.geometry.attributes.position;
      for(let j=0;j<vertices.count;j++){
        const point=new THREE.Vector3().fromBufferAttribute(vertices,j).applyMatrix4(toPallet);
        if(Math.abs(point.x)<.332&&Math.abs(point.z)<.295){
          assert.ok(point.y<.098&&Math.abs(point.x)>.031&&Math.abs(point.x)<.251);
        }
      }
    }
  }
  assert.ok(carrier.position.length()<1e-6);
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    root.position.set(-15,.16,7);root.rotation.y=angle;
    pose(.31);
    assert.ok(nearPerson([carrier.getWorldPosition(new THREE.Vector3())]));
    pose(.94);
    assert.ok(nearPerson([pallet.getWorldPosition(new THREE.Vector3())]));
    assert.ok(!nearPerson([{x:0,z:0}]));
  }
});

import {baseShadowPixels,createCampusLighting,floorContact} from "../src/tycoon/art/campusLighting.ts";

test("G-Luce · grounded fringe follows the sun, respects room edges and rotates with the footprint",()=>{
  const data=baseShadowPixels(64);
  const a=(x,y)=>data[4*(64*y+x)+3];
  assert.equal(a(32,32),255);
  assert.ok(a(10,32)>a(53,32)&&a(32,10)>a(32,53));
  for(let i=0;i<64;i++)assert.equal(a(i,0)+a(i,63)+a(0,i)+a(63,i),0);
  const room={minX:-3,maxX:3,minZ:-3,maxZ:3};
  const b={minX:-1,maxX:1,minZ:-.5,maxZ:.5};
  const normal=floorContact(room,b,true);
  const turned=floorContact(room,{minX:-.5,maxX:.5,minZ:-1,maxZ:1},true);
  assert.equal(normal.width,turned.depth);
  assert.equal(normal.depth,turned.width);
  for(const station of [true,false]){
    const shadow=floorContact(room,{minX:-2.89,maxX:-2.51,minZ:2.61,maxZ:2.92},station);
    assert.ok(shadow.x-shadow.width/2>=-2.94-1e-6&&shadow.z+shadow.depth/2<=2.94+1e-6);
  }
});

test("G-Luce · single finish panorama for polished equipment, fallbacks and release",()=>{
  const scene=new THREE.Scene(),rig=createCampusLighting(scene);
  let floating=false;
  const renderer={shadowMap:{},extensions:{has:name=>name==="EXT_color_buffer_float"&&floating}};
  const root=new THREE.Group(),box=new THREE.BoxGeometry();
  const metal=new THREE.MeshStandardMaterial({metalness:.62,roughness:.30});
  const glass=new THREE.MeshStandardMaterial({transparent:true,roughness:.12});
  const panel=new THREE.MeshStandardMaterial({roughness:.56});
  for(const m of [metal,glass,panel])root.add(new THREE.Mesh(box,m));
  rig.configure(renderer,"balanced");
  rig.setEquipment([root]);
  assert.equal(metal.envMap,null);
  floating=true;
  rig.configure(renderer,"balanced",true);
  const shared=metal.envMap;
  assert.ok(shared?.isDataTexture);
  assert.equal(shared.image.data.length,128*64*4);
  assert.equal(shared.mapping,THREE.EquirectangularReflectionMapping);
  assert.equal(glass.envMap,shared);
  assert.equal(panel.envMap,null);
  let released=0;
  shared.addEventListener("dispose",()=>released++);
  rig.configure(renderer,"low");
  assert.equal(metal.envMap,null);
  assert.equal(glass.envMap,null);
  rig.configure(renderer,"high");
  assert.equal(metal.envMap,shared);
  rig.setEquipment([root]);
  assert.equal(glass.envMap,shared);
  rig.dispose();
  assert.equal(released,1);
  assert.equal(scene.children.length,0);
  box.dispose();
  for(const m of [metal,glass,panel])m.dispose();
});

test("G-Luce · changing shadow resolution preserves world-space softness within the tier limits",()=>{
  const scene=new THREE.Scene(),rig=createCampusLighting(scene);
  const renderer={shadowMap:{}};
  const sun=scene.children.find(o=>o.isDirectionalLight&&o.position.y===42);
  rig.setRegion({minX:-17,maxX:17,minZ:-18,maxZ:18});
  function measure(tier){
    rig.configure(renderer,tier);
    return sun.shadow.radius*2*rig.getFrame().radius/sun.shadow.mapSize.x;
  }
  assert.ok(Math.abs(measure("balanced")-measure("high"))<1e-6);
  assert.ok(sun.shadow.normalBias>=.012&&sun.shadow.normalBias<=.042);
  rig.dispose();
});

import {campusAntialias} from "../src/tycoon/art/renderBudget.ts";
test("mobile multisampling respects the peak buffer and memory budget",()=>{
  assert.equal(campusAntialias(390,844,3,true,8),true);
  assert.equal(campusAntialias(390,844,2,true,2),false);
  assert.equal(campusAntialias(400,1000,2,true),true);
  assert.equal(campusAntialias(401,1000,2,true),false);
  assert.equal(campusAntialias(0,800,2,true),false);
  assert.equal(campusAntialias(1920,1080,2,false),true);
});
test("only detailed floors use larger maps and polished finishes stay smooth",()=>{
  const keys=["timber","industrial","terrazzo","resin","vinyl","rubber"];
  assert.deepEqual(keys.map(k=>finishDetail(k).size),[512,512,512,256,256,256]);
  assert.deepEqual(keys.filter(k=>finishDetail(k).relief>0),["timber","industrial","vinyl","rubber"]);
  for(const key of keys){
    assert.ok(finishDetail(key).relief<=.015);
    assert.equal(finishDetail(roomFloorFinish(key,false).finish).relief,0);
  }
  const joints=floorMarks("timber").filter(m=>m.gray===205);
  assert.equal(new Set(joints.map(m=>m.x)).size,8);
});

test("M5b · waiting files, order changes, supervision, reserve flows and visits drive the wall indicators",()=>{
 for(const [roomType,id,kind,field,states] of [
  ["verification","vassoio-documenti","documentTray","verificationWaiting",[0,1,2,3]],
  ["plant","portaordini","orderBoard","lineSelector",[0,1,2]],
  ["automation","mappa-segnali","signalMap","automationSignal",[0,1,2]],
  ["energycenter","planimetria-elettrica","networkMap","networkKw",[0,3,5,9]],
  ["workshop","portachiavi-interventi","serviceKeys","serviceStops",[0,1,2]],
 ]){
  for(const count of states){
   const options={roomType,width:7.2,depth:4.8,height:1.65,windows:false,occupied:[],door:{side:"S",offset:0},
    extraDecor:[id],[field]:count};
   const shell=createRoomEnvelope({...options,online:true,accent:"#ff9933"});
   attachWallDecor(shell.root,options);
   const item=shell.root.getObjectByName("aurelia-wall-"+kind);
   assert.equal(item.userData.signal,count);
   checkAtelier(item,kind);
   let lit=0;
   item.traverse(m=>{
    if(m.isMesh && m.material.color.getHexString()==="6ef0ce" && m.material.emissiveIntensity>.5)
     lit+=m.isInstancedMesh?m.count:1;
   });
   assert.equal(lit,count,id);
   shell.root.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
  }
 }
});
