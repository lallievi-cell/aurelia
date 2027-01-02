import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { STARTER_ASSETS, createStarterAsset, hasStarterAsset, auditStarterCoverage } from "../src/tycoon/art/starterAssets.ts";

for(const [id,meta] of Object.entries(STARTER_ASSETS)){
  test(id+" — bounds, owned resources and state across all levels",()=>{
    for(let n=1;n<=meta.maxLevel;n++){
      const asset=createStarterAsset(id,n);
      try{
        asset.root.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(asset.root);
        const size=box.getSize(new THREE.Vector3());
        assert.ok(size.x>0.6&&size.x<=1.85,id+" width "+size.x);
        assert.ok(size.z>0.5&&size.z<=1.55,id+" depth "+size.z);
        assert.ok(size.y>0.8&&size.y<=2.15,id+" height "+size.y);
        assert.ok(Math.abs(box.min.y)<.06,id+" floor pivot");
        assert.ok(box.min.x>=-.94&&box.max.x<=.94&&box.min.z>=-.8&&box.max.z<=.8);
        const materials=new Set(),geometries=new Set();let meshes=0,triangles=0;
        asset.root.traverse(m=>{if(m.isMesh){
          meshes++;geometries.add(m.geometry);materials.add(m.material);
          triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
        }});
        assert.ok(meshes>=15&&meshes<=95,id+" mesh count "+meshes);
        assert.ok(triangles<=85000,id+" triangle budget "+triangles);
        assert.ok(materials.size<=13,id+" material budget");
        assert.ok(geometries.size<meshes,id+" repeated components should reuse geometry");
        asset.pose("working",1.25);
        assert.ok([...materials].some(m=>m.emissiveIntensity>=.5),"active lamp");
        asset.pose("offline",2);
        assert.ok([...materials].some(m=>m.color.getHexString()==="b34b43"),"offline lamp");
        assert.ok(![...materials].some(m=>m.emissiveIntensity>=.5),"offline cannot glow as working");
        let gDisposals=0,mDisposals=0;
        for(const g of geometries)g.addEventListener("dispose",()=>gDisposals++);
        for(const m of materials)m.addEventListener("dispose",()=>mDisposals++);
        asset.dispose();asset.dispose();
        assert.equal(gDisposals,geometries.size);assert.equal(mDisposals,materials.size);
        assert.equal(asset.root.children.length,0);
      }finally{asset.dispose();}
    }
  });
}
test("asset lookup and honest coverage audit",()=>{
  assert.equal(hasStarterAsset("reattore"),true);
  assert.equal(hasStarterAsset("toString"),false);
  assert.equal(hasStarterAsset("unknown"),false);
  const c=auditStarterCoverage([...Object.entries(STARTER_ASSETS).map(([id,m])=>({id,room:m.room})),{id:"legacy",room:"warehouse"}]);
  assert.equal(c.prototypeIds.length,6);assert.deepEqual(c.remainingIds,["legacy"]);
  assert.deepEqual(c.orphanIds,[]);assert.deepEqual(c.wrongRoomIds,[]);
});
test("reactor motion respects supplied work state; instances do not share owned resources",()=>{
  const a=createStarterAsset("reattore",1),b=createStarterAsset("reattore",99);
  try{
    const rotor=a.root.children.find(x=>x.isGroup);
    assert.ok(rotor);
    a.pose("working",2);const angle=rotor.rotation.y;
    assert.ok(angle>0);
    a.pose("idle",20);assert.equal(rotor.rotation.y,angle);
    a.pose("offline",30);assert.equal(rotor.rotation.y,angle);
    const ma=a.root.children.find(x=>x.isMesh),mb=b.root.children.find(x=>x.isMesh);
    assert.notEqual(ma.geometry,mb.geometry);assert.notEqual(ma.material,mb.material);
    assert.ok(new THREE.Box3().setFromObject(b.root).max.y>new THREE.Box3().setFromObject(a.root).max.y);
  }finally{a.dispose();b.dispose();}
});

import { SAMPLE_LAYOUT, createSampleRoom } from "../src/tycoon/art/sampleRooms.ts";
for(const kind of ["pilot","qc"]){
  test(kind+" room — nonoverlapping stations, cutaway and owned resources",()=>{
    const room=createSampleRoom(kind);
    try{
      const layout=SAMPLE_LAYOUT[kind],shell=room.root.children[0];
      const stations=room.root.children.slice(1);
      assert.equal(stations.length,layout.stations.length);
      room.root.updateMatrixWorld(true);
      const bounds=stations.map(station=>new THREE.Box3().setFromObject(station));
      for(let i=0;i<bounds.length;i++){
        const a=bounds[i];
        assert.ok(a.min.x>=-layout.w*1.2+.18&&a.max.x<=layout.w*1.2-.18);
        assert.ok(a.min.z>=-layout.h*1.2+.18&&a.max.z<0,"front aisle stays unobstructed");
        for(let j=i+1;j<bounds.length;j++)assert.equal(a.intersectsBox(bounds[j]),false,"stations overlap");
      }
      const walls=shell.children.filter(o=>o.isGroup);
      assert.equal(walls.length,4);
      room.setViewAngle(Math.PI/4);const first=walls.map(w=>w.visible);
      assert.equal(first.filter(Boolean).length,2);
      room.setViewAngle(Math.PI*1.25);
      assert.deepEqual(walls.map(w=>w.visible),first.map(v=>!v));
      room.pose("working",1.25);room.pose("offline",2);
      const geometries=new Set(),materials=new Set();
      room.root.traverse(m=>{if(m.isMesh){geometries.add(m.geometry);materials.add(m.material);}});
      let gc=0,mc=0;
      geometries.forEach(g=>g.addEventListener("dispose",()=>gc++));
      materials.forEach(m=>m.addEventListener("dispose",()=>mc++));
      room.dispose();room.dispose();
      assert.equal(gc,geometries.size);assert.equal(mc,materials.size);
    }finally{room.dispose();}
  });
}

import { terrainSignature, renderPixelRatio, RenderBudget } from "../src/tycoon/art/renderBudget.ts";
test("terrain signature ignores simulation-only mutations but invalidates geometry and ownership",()=>{
  const base={owned:["fondazione"],rooms:[{id:"r1",type:"pilot",c:0,r:0,w:1,h:1,level:1}],tiles:[[{roomId:"r1",corridor:false,ground:"lot"},{roomId:null,corridor:true,ground:"lot"}]]};
  const key=terrainSignature(base);
  const state=structuredClone(base);state.rooms[0].level=2;state.rooms[0].halt=5;state.cash=100;state.week=6;
  assert.equal(terrainSignature(state),key);
  for(const mutate of [s=>s.owned.push("scienza"),s=>s.tiles[0][1].corridor=false,s=>s.tiles[0][1].ground="garden",s=>s.rooms[0].c=1,s=>s.rooms[0].w=2,s=>s.rooms[0].type="qc"]){
    const changed=structuredClone(base);mutate(changed);assert.notEqual(terrainSignature(changed),key);
  }
});
test("resolution budget avoids blanket phone downgrade and adapts with hysteresis",()=>{
  assert.equal(renderPixelRatio(390,635,2,"balanced"),1.5);
  assert.equal(renderPixelRatio(390,635,3,"high"),2);
  assert.equal(renderPixelRatio(390,635,3,"low"),1);
  assert.ok(renderPixelRatio(1920,1080,2,"high")<=Math.sqrt(3200000/(1920*1080)));
  const budget=new RenderBudget();
  for(let i=0;i<40;i++)budget.observe(40);assert.equal(budget.tier,"balanced");
  for(let i=0;i<40;i++)budget.observe(40);assert.equal(budget.tier,"low");
  for(let i=0;i<80;i++)budget.observe(16.7);assert.equal(budget.tier,"low");
  for(let i=0;i<40;i++)budget.observe(16.7);assert.equal(budget.tier,"balanced");
  for(let i=0;i<120;i++)budget.observe(16.7);assert.equal(budget.tier,"high");
  for(let i=0;i<40;i++)budget.observe(40);budget.resetSamples();
  for(let i=0;i<40;i++)budget.observe(40);assert.equal(budget.tier,"high","interrupted measurement cannot accumulate slow windows");
});

import { ContactShadows, contactShadowPixels, createCampusLighting, LIGHT_RIG, SHADOW_BUDGET, campusShadowFrame } from "../src/tycoon/art/campusLighting.ts";
test("contact shadow batch uses actual footprints, reuses capacity and disposes resources",()=>{
  const pixels=contactShadowPixels(32);
  assert.equal(pixels.length,32*32*4);
  assert.equal(pixels[3],0);
  assert.ok(pixels[(16*32+16)*4+3]>200);
  const scene=new THREE.Scene(),batch=new ContactShadows(scene);
  const point={x:2,z:3,y:.164,width:1.75,depth:1.35};
  try{
    batch.update([point,{...point,x:5},{...point,width:0},{...point,z:NaN}]);
    assert.equal(batch.count,2);assert.equal(scene.children.length,1);
    const mesh=scene.children[0],m=new THREE.Matrix4();
    assert.equal(mesh.count,2);assert.equal(mesh.castShadow,false);
    mesh.getMatrixAt(0,m);
    const pos=new THREE.Vector3().setFromMatrixPosition(m);
    assert.ok(pos.distanceTo(new THREE.Vector3(2,.164,3))<1e-6);
    batch.update([point]);assert.equal(scene.children[0],mesh);
    assert.equal(mesh.count,1);
    batch.update(Array.from({length:25},(_,i)=>({...point,x:i})));
    assert.equal(scene.children.length,1);assert.notEqual(scene.children[0],mesh);
    assert.equal(scene.children[0].count,25);
    batch.update([]);assert.equal(scene.children[0].visible,false);
    batch.dispose();assert.equal(scene.children.length,0);
  }finally{if(scene.children.length)batch.dispose();}
});
test("light tier switches and shadow updates obey the presentation budget",()=>{
  assert.ok(LIGHT_RIG.rimIntensity>0);
  const scene=new THREE.Scene(),rig=createCampusLighting(scene);
  const renderer={shadowMap:{enabled:false,autoUpdate:true,needsUpdate:false},toneMappingExposure:1};
  const sun=scene.children.find(x=>x.isDirectionalLight&&x.shadow&&x.position.y>40);
  try{
    rig.configure(renderer,"balanced");
    assert.equal(sun.shadow.mapSize.x,SHADOW_BUDGET.balanced.mapSize);
    assert.equal(renderer.shadowMap.enabled,true);
    assert.equal(renderer.shadowMap.autoUpdate,false);
    rig.beforeRender(renderer,0,false);assert.equal(renderer.shadowMap.needsUpdate,true);
    renderer.shadowMap.needsUpdate=false;
    rig.beforeRender(renderer,60,true);assert.equal(renderer.shadowMap.needsUpdate,false);
    rig.beforeRender(renderer,120,true);assert.equal(renderer.shadowMap.needsUpdate,true);
    renderer.shadowMap.needsUpdate=false;
    rig.invalidate();rig.beforeRender(renderer,121,false);assert.equal(renderer.shadowMap.needsUpdate,true);
    rig.configure(renderer,"low");assert.equal(sun.castShadow,false);assert.equal(renderer.shadowMap.enabled,false);
    rig.configure(renderer,"high");assert.equal(sun.shadow.mapSize.x,2048);
    renderer.shadowMap.enabled=false;rig.configure(renderer,"high",true);assert.equal(renderer.shadowMap.enabled,true);
  }finally{rig.dispose();}
  assert.equal(scene.children.length,0);
});

import { cameraOffset, easeCamera, fitCameraSpan, anchoredPan, decayPan, frameRoom, roomSafeRect, CAMERA_RADIUS, CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM } from "../src/tycoon/art/cameraMath.ts";
test("camera orbit preserves radius and easing endpoints",()=>{
  for(let i=0;i<16;i++){
    const o=cameraOffset(i*Math.PI/8);
    assert.ok(Math.abs(Math.hypot(o.x,o.z)-CAMERA_RADIUS)<1e-8);
    assert.equal(o.y,32);
  }
  assert.equal(easeCamera(-1),0);assert.equal(easeCamera(1),1);assert.equal(easeCamera(.5),.5);
  assert.ok(easeCamera(.25)<.25);
});
test("camera framing fits projected room bounds across all cardinal views",()=>{
  for(const a of [Math.PI/4,Math.PI*3/4,Math.PI*5/4,Math.PI*7/4]){
    for(const aspect of [.6,1,2.1]){
      const w=7.2,d=4.8,h=2.4;
      const span=fitCameraSpan(w,d,h,aspect,a);
      assert.ok(span>=CAMERA_MIN_ZOOM&&span<=CAMERA_MAX_ZOOM);
      assert.ok(span*aspect>Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*d);
      assert.ok(span>(Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*d)*32/Math.hypot(32,CAMERA_RADIUS));
    }
  }
  assert.deepEqual(anchoredPan({x:4,z:6},{x:1,z:7}),{x:3,z:-1});
  assert.ok(Math.abs(decayPan(1/30)-decayPan(1/60)**2)<1e-9);
});

import { gardenLayout, perimeterLayout, createLandscape } from "../src/tycoon/art/landscape.ts";
test("deterministic garden variants stay on their own tile",()=>{
  for(let x=-20;x<=20;x+=2.4)for(let z=-20;z<=20;z+=2.4){
    const p={x,z},parts=gardenLayout([p]);
    assert.deepEqual(parts,gardenLayout([p]));
    for(const t of parts){
      const rx=(Math.abs(Math.cos(t.angle))*t.sx+Math.abs(Math.sin(t.angle))*t.sz)/2;
      const rz=(Math.abs(Math.sin(t.angle))*t.sx+Math.abs(Math.cos(t.angle))*t.sz)/2;
      assert.ok(Math.abs(t.x-x)+rx<=1.2+1e-8,"garden width");
      assert.ok(Math.abs(t.z-z)+rz<=1.2+1e-8,"garden depth");
    }
  }
});
test("perimeter furniture never occupies playable grid, roads, parking or utility yard; instanced batch has bounded draws",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const parts=perimeterLayout(w,d);
    const plan=exteriorSitePlan(w,d);
    assert.deepEqual(parts,perimeterLayout(w,d));
    const net=roadLayout(w,d);
    const blocks=[
      {name:"grid",x0:-w/2,x1:w/2,z0:-d/2,z1:d/2},
      {name:"southRoad",x0:net.southDeck.x0,x1:net.southDeck.x1,z0:plan.roadZ-2.7,z1:plan.roadZ+2.7},
      {name:"eastRoad",x0:w/2+1.5,x1:w/2+6.9,z0:net.eastDeck.z0,z1:net.eastDeck.z1},
      {name:"parking",x0:plan.parking.x-plan.parking.width/2,x1:plan.parking.x+plan.parking.width/2,z0:plan.parking.z-plan.parking.depth/2,z1:plan.parking.z+plan.parking.depth/2},
      {name:"driveway",x0:plan.driveway.x-plan.driveway.width/2,x1:plan.driveway.x+plan.driveway.width/2,z0:plan.driveway.z-plan.driveway.depth/2,z1:plan.driveway.z+plan.driveway.depth/2},
      {name:"utilities",x0:plan.utilities.x-plan.utilities.width/2,x1:plan.utilities.x+plan.utilities.width/2,z0:plan.utilities.z-plan.utilities.depth/2,z1:plan.utilities.z+plan.utilities.depth/2},
    ];
    for(const p of parts){
      const rx=(Math.abs(Math.cos(p.angle))*p.sx+Math.abs(Math.sin(p.angle))*p.sz)/2;
      const rz=(Math.abs(Math.sin(p.angle))*p.sx+Math.abs(Math.cos(p.angle))*p.sz)/2;
      for(const b of blocks){
        const hitX=p.x+rx>b.x0+.01&&p.x-rx<b.x1-.01;
        const hitZ=p.z+rz>b.z0+.01&&p.z-rz<b.z1-.01;
        assert.ok(!(hitX&&hitZ),`(${w}x${d}) ${p.part} at (${p.x.toFixed(2)},${p.z.toFixed(2)}) overlaps ${b.name}`);
      }
      if(!p.part.includes("shade"))assert.ok(clearsRoundabouts(w,d,p.x,p.z,0),`(${w}x${d}) ${p.part} inside roundabout`);
    }
    const root=createLandscape(parts,"test-landscape");
    try{
      assert.ok(parts.length>150);
      assert.ok(root.children.length<=12);
      assert.equal(root.children.reduce((sum,m)=>sum+m.count,0),parts.length);
      assert.ok(root.children.every(m=>m.isInstancedMesh&&m.instanceColor&&m.boundingSphere));
      assert.deepEqual(createLandscape([],"empty").children,[]);
    }finally{root.children.forEach(m=>{m.dispose();m.geometry.dispose();m.material.dispose();});}
  }
});

import { exteriorSitePlan, createEntrance, createParking, createUtilityYard } from "../src/tycoon/art/exteriorArchitecture.ts";
import { roadLayout, isOnPavedRoad, clearsRoundabouts } from "../src/tycoon/art/roadNetwork.ts";
test("exterior plan leaves playable grid and road lanes clear",()=>{
  const plan=exteriorSitePlan(48,38.4),south=19.2,roadInner=plan.roadZ-2.7,roadOuter=plan.roadZ+2.7;
  assert.ok(plan.entrance.z-plan.entrance.depth/2>south);
  assert.ok(plan.entrance.z+plan.entrance.depth/2<roadInner);
  assert.ok(plan.parking.z-plan.parking.depth/2>roadOuter);
  assert.ok(Math.abs(plan.driveway.z-plan.driveway.depth/2-roadOuter)<1e-8);
  assert.ok(Math.abs(plan.driveway.z+plan.driveway.depth/2-(plan.parking.z-plan.parking.depth/2))<1e-8);
  assert.ok(plan.utilities.x+plan.utilities.width/2<-24);
});
test("actual exterior models retain intended world bounds and geometry budgets",()=>{
  const plan=exteriorSitePlan(48,38.4);
  const roots=[createEntrance(plan.entrance),createParking(plan.parking,plan.driveway),createUtilityYard(plan.utilities)];
  try{
    const boxes=roots.map(r=>{r.updateMatrixWorld(true);return new THREE.Box3().setFromObject(r);});
    assert.ok(boxes[0].min.z>19.2&&boxes[0].max.z<plan.roadZ-2.7,"entrance outside grid and lane");
    assert.ok(boxes[1].min.z>=plan.roadZ+2.7-.25,"parking and access outside road");
    assert.ok(boxes[2].max.x<-24,"utility yard outside grid");
    for(let i=0;i<roots.length;i++){
      const r=roots[i],geos=new Set(),mats=new Set();
      let meshes=0,parts=0,triangles=0;
      r.traverse(o=>{
        if(!o.isMesh)return;
        const copies=o.isInstancedMesh?o.count:1;
        if(o.isInstancedMesh)assert.ok(o.instanceColor&&o.boundingSphere&&copies>=2);
        meshes++;parts+=copies;geos.add(o.geometry);mats.add(o.material);
        triangles+=copies*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      });
      // G3.2 batches the new parking trim/laurels and utility hedges into one Masonry mesh each.
      assert.equal(parts,[22,103,104][i],r.name+" physical parts");
      assert.equal(triangles,[3198,9696,10908][i],r.name+" full detail");
      assert.ok(meshes<=[8,22,23][i],r.name+" mesh budget "+meshes);
      assert.ok(geos.size<parts&&mats.size<meshes,"local resource reuse");
    }
  }finally{for(const r of roots){const gs=new Set(),ms=new Set();r.traverse(o=>{if(o.isMesh){if(o.isInstancedMesh)o.dispose();gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
});

import { CORRIDOR_SIDES,corridorModules,corridorKind,corridorPieces,createCorridorArchitecture } from "../src/tycoon/art/corridorArchitecture.ts";
test("all sixteen corridor masks: aligned open edges, clear passage and closed-side architecture",()=>{
  const counts={};
  for(let mask=0;mask<16;mask++){
    const m={c:2,r:3,open:mask,doors:0,reachable:true};
    const pieces=corridorPieces(m);
    counts[corridorKind(mask)]=(counts[corridorKind(mask)]??0)+1;
    for(const p of pieces){
      assert.ok(Math.abs(p.x)+p.w/2<=1.2+1e-8,"width");
      assert.ok(Math.abs(p.z)+p.d/2<=1.2+1e-8,"depth");
      assert.ok(p.y+p.h/2<=.28,"cutaway height");
    }
    for(const s of CORRIDOR_SIDES){
      const onSide=p=>p.x*s.dc+p.z*s.dr>.8;
      const inlays=pieces.filter(p=>p.kind==="inlay"&&onSide(p));
      const curbs=pieces.filter(p=>p.kind==="curb"&&onSide(p));
      assert.equal(inlays.length,mask&s.bit?1:0);
      assert.equal(curbs.length,mask&s.bit?0:1);
      if(inlays.length){
        const p=inlays[0];assert.ok(Math.abs(p.x*s.dc+p.z*s.dr+(s.dc?p.w:p.d)/2-1.2)<1e-8,"inlay ends at tile boundary");
        assert.ok((s.dc?p.d:p.w)>=1.48-1e-8,"walkable band");
      }
    }
    const doors=corridorPieces({...m,doors:mask});
    assert.equal(doors.filter(p=>p.kind==="threshold").length,CORRIDOR_SIDES.filter(s=>mask&s.bit).length);
    assert.ok(doors.filter(p=>p.kind==="threshold").every(p=>p.y+p.h/2<=.17));
  }
  assert.deepEqual(counts,{isolated:1,end:4,corner:4,straight:2,tee:4,cross:1});
});
test("corridor presentation derives reciprocal adjacency and only selected room door apertures",()=>{
  const nav={corridors:new Set(["2,2","3,2","3,3","8,8"]),reachable:new Set(["2,2","3,2","3,3"]),doors:new Map([
    ["hq",{inside:{c:2,r:1},outside:{c:2,r:2}}],
    ["pilot",{inside:{c:4,r:3},outside:{c:3,r:3}}],
  ])};
  const modules=corridorModules(nav);
  assert.deepEqual(modules,[{c:2,r:2,open:3,doors:1,reachable:true},{c:3,r:2,open:12,doors:0,reachable:true},{c:3,r:3,open:3,doors:2,reachable:true},{c:8,r:8,open:0,doors:0,reachable:false}]);
  const root=createCorridorArchitecture(modules,20,16);
  try{
    assert.equal(root.userData.modules,4);assert.equal(root.userData.thresholds,2);
    assert.equal(root.userData.masks.reduce((a,b)=>a+b,0),4);
    assert.ok(root.children.length<=7);
    assert.ok(root.children.every(m=>m.isInstancedMesh&&m.instanceColor&&m.boundingSphere));
    assert.equal(root.children.reduce((sum,m)=>sum+m.count,0),root.userData.pieces);
  }finally{root.children.forEach(m=>{m.dispose();m.geometry.dispose();m.material.dispose();});}
  const empty=createCorridorArchitecture([],20,16);
  assert.equal(empty.children.length,0);assert.equal(empty.userData.modules,0);
});

import { SHELL_SIDES, DOOR_WIDTH, wallSpans, cutawaySide, createRoomEnvelope } from "../src/tycoon/art/roomEnvelope.ts";
test("room envelope side spans exactly partition wall minus real doorway",()=>{
  for(const length of [2.4,4.8,7.2,9.6]){
    assert.deepEqual(wallSpans(length),[{start:-length/2,end:length/2}]);
    for(let offset=-length/2+1.2;offset<length/2;offset+=2.4){
      const spans=wallSpans(length,offset);
      assert.equal(spans[0].start,-length/2);assert.equal(spans.at(-1).end,length/2);
      assert.ok(Math.abs(spans[1].start-spans[0].end-DOOR_WIDTH)<1e-8);
      assert.ok(spans.every(s=>s.end>s.start));
      assert.ok(Math.abs(spans.reduce((sum,s)=>sum+s.end-s.start,0)+DOOR_WIDTH-length)<1e-8);
    }
  }
  assert.throws(()=>wallSpans(2.4,1.1));assert.throws(()=>wallSpans(0));
});
test("four room sides follow camera with stable cardinal deadband and no new resources",()=>{
  for(const side of [...SHELL_SIDES,undefined]){
    const e=createRoomEnvelope({width:7.2,depth:4.8,height:1.65,door:side?{side,offset:1.2}:undefined,accent:"#537C75",online:true,windows:true});
    const gs=new Set(),ms=new Set();
    try{
      assert.equal(e.root.children.length,4);
      assert.deepEqual(e.root.userData.door,side?{side,offset:1.2}:null);
      e.root.traverse(m=>{if(m.isMesh){gs.add(m.geometry);ms.add(m.material);}});
      const children=e.root.children.slice();
      for(let i=0;i<4;i++){
        const angle=Math.PI/4+i*Math.PI/2;e.setViewAngle(angle);
        const cut=SHELL_SIDES.filter(s=>cutawaySide(s,angle));
        assert.deepEqual(e.root.userData.cutaways,cut);
        assert.equal(cut.length,2);
        for(const wall of children){
          const k=wall.name.slice(-1);
          assert.equal(wall.getObjectByName("upper").visible,!cut.includes(k));
          assert.equal(wall.getObjectByName("cutaway").visible,true);
        }
        assert.equal(e.setViewAngle(angle),false);
      }
      assert.deepEqual(e.root.children,children);
      if(side){
        const g=e.root.getObjectByName("envelope-"+side).getObjectByName("cutaway");
        for(const mesh of g.children){
          // A single mesh may span both jambs. Check each triangle, including
          // those of the flush sill, instead of testing a combined bounding box.
          const g=mesh.geometry, pos=g.getAttribute("position");
          assert.ok(g.index);
          for(let t=0;t<g.index.count;t+=3){
            const ids=[0,1,2].map(n=>g.index.getX(t+n));
            if(ids.every(i=>pos.getY(i)<=.01))continue;
            assert.ok(ids.every(i=>pos.getX(i)<=1.2-DOOR_WIDTH/2+1e-6)||
              ids.every(i=>pos.getX(i)>=1.2+DOOR_WIDTH/2-1e-6),"clear door aperture");
          }
        }
      }
      assert.ok(ms.size<=4);
    }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
  }
  assert.equal(cutawaySide("E",.001,true),true);
  assert.equal(cutawaySide("E",-.001,false),false);
});

import { roomCharacter,characterDetails } from "../src/tycoon/art/roomCharacter.ts";
test("M7.4b pilot preserves rounded wall detail and room identity through camera rotations",()=>{
  const shell=createRoomEnvelope({width:7.2,depth:4.8,height:1.65,door:{side:"N",offset:1.2},accent:"#527D76",online:true,windows:true,roomType:"pilot"});
  const data=shell.root.userData;
  data.roomId="pilot-12";data.entranceClearance={clear:true};
  const materials=new Set(),geometries=new Set(),meshes=[],colors=new Set();
  let triangles=0,bytes=0;
  try{
    shell.root.traverse(m=>{
      if(!m.isMesh)return;
      meshes.push(m);materials.add(m.material);
      const g=m.geometry;
      if(!geometries.has(g)){
        geometries.add(g);
        for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
        bytes+=g.index?.array.byteLength??0;
      }
      triangles+=(g.index?.count??g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
      if(m.isInstancedMesh){
        bytes+=m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength;
        return;
      }
      assert.ok(m.castShadow&&m.receiveShadow&&m.material.vertexColors);
      const {color,normal,position}=g.attributes;
      assert.equal(color.count,position.count);
      for(let i=0;i<position.count;i++){
        assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5);
        colors.add(new THREE.Color().fromBufferAttribute(color,i).getHexString());
      }
    });
    // WG7 shell plus B12 enamel and rail, still below the original 5,436 faces.
    assert.equal(triangles,5308);
    assert.ok(meshes.length<=25&&materials.size<=5&&bytes<310000);
    assert.ok(colors.has("527d76")&&colors.has("399278")&&colors.has("e4ede9"));
    for(let i=0;i<8;i++){
      shell.setViewAngle(i*Math.PI/4);
      assert.equal(shell.root.userData,data);
      assert.equal(data.roomId,"pilot-12");assert.ok(data.entranceClearance.clear);
      assert.deepEqual(shell.root.getObjectsByProperty("isMesh",true),meshes);
    }
  }finally{
    meshes.forEach(m=>{if(m.isInstancedMesh)m.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  }
});
test("character profiles cover every existing room; detailing remains within solid wall bays",()=>{
  const types=["hq","gown","warehouse","quarantine","cold","shipping","pilot","plant","pack","sterile","qc","stability","discovery","preclinical","phase1","phase23","regulatory","power","water"];
  assert.equal(new Set(types.map(t=>roomCharacter(t).family)).size,6);
  assert.equal(roomCharacter("unknown"),undefined);
  for(const type of types)for(const w of [.71,1.15,1.8,2.4])for(const H of [1.65,1.97,2.29])for(const window of [false,true]){
    const p=roomCharacter(type);
    const parts=characterDetails(p,w,H,window,"#527D76");
    assert.ok(parts.length>0&&parts.length<=12);
    for(const d of parts){
      assert.ok(Math.abs(d.x)+d.w/2<=w/2-.055+1e-8);
      assert.ok(d.y-d.h/2>=.30&&d.y+d.h/2<=H-.045+1e-8);
      assert.ok(d.d>0&&d.d<=.045);
      if(window&&p.windows)assert.ok(d.y+d.h/2<=.65||d.y-d.h/2>=1.30,"no detail covers glazing");
    }
  }
});
test("character batch follows cutaway, stays outside doorway, and costs at most one draw per side",()=>{
  for(const type of ["hq","warehouse","pilot","qc","power","gown"]){
    const e=createRoomEnvelope({width:7.2,depth:4.8,height:1.65,door:{side:"N",offset:1.2},accent:"#527D76",online:true,windows:true,roomType:type});
    const gs=new Set(),ms=new Set(),batches=[];
    try{
      e.root.traverse(m=>{if(m.isMesh){gs.add(m.geometry);ms.add(m.material);if(m.isInstancedMesh)batches.push(m);}});
      assert.ok(batches.length>0&&batches.length<=4);
      assert.equal(e.root.userData.character,roomCharacter(type).family);
      assert.equal(e.root.userData.detailCount,batches.reduce((n,m)=>n+m.count,0));
      for(const m of batches){
        assert.equal(m.parent.name,"upper");
        assert.ok(m.instanceColor&&m.boundingSphere);
        const matrix=new THREE.Matrix4(),b=new THREE.Box3();
        m.geometry.computeBoundingBox();
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix);b.copy(m.geometry.boundingBox).applyMatrix4(matrix);
          assert.ok(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<=.128+1e-6);
          assert.ok(b.min.y>=.30-1e-6);
          if(m.parent.parent.name==="envelope-N")assert.ok(b.max.x<=1.2-DOOR_WIDTH/2+1e-6||b.min.x>=1.2+DOOR_WIDTH/2-1e-6);
        }
      }
      for(let i=0;i<4;i++){
        e.setViewAngle(Math.PI/4+i*Math.PI/2);
        assert.equal(batches.filter(m=>m.parent.visible).length,2);
      }
    }finally{batches.forEach(m=>m.dispose());gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
  }
});

test("fitted production and discovery windows have real inlays on the inside of each sill",()=>{
  for (const roomType of ["plant","discovery"]) {
    const shell=createRoomEnvelope({roomType,width:9.6,depth:7.2,height:1.65,
      door:{side:"N",offset:1.2},accent:"#527D76",online:false,windows:true});
    const marks=roomType==="plant"?[-.341,.341]:[-.16,0,.16];
    const geometry=new Set(),materials=new Set();
    try {
      shell.root.updateMatrixWorld(true);
      assert.ok(shell.glazing.length>0);
      for (const pane of shell.glazing) {
        const wall=shell.root.getObjectByName("envelope-"+pane.side);
        const upper=wall.getObjectByName("upper");
        const inside=["N","E"].includes(pane.side)?1:-1;
        const direction=new THREE.Vector3(0,0,-inside).transformDirection(wall.matrixWorld);
        const surface=offset=>{
          const start=wall.localToWorld(new THREE.Vector3(pane.center+offset*pane.width/.92,.502,inside*.25));
          const hit=new THREE.Raycaster(start,direction,0,.3).intersectObject(upper,true)[0];
          assert.ok(hit,roomType+" "+pane.side+" missing sill");
          return .25-hit.distance;
        };
        const rail=surface(.08);
        for (const mark of marks) {
          const depth=surface(mark);
          assert.ok(depth>rail+.005&&depth<.128,"inlay rises slightly above the rail");
        }
      }
      assert.equal(shell.root.userData.detailCount,shell.glazing.length*marks.length);
    } finally {
      shell.root.traverse(m=>{if(m.isMesh){geometry.add(m.geometry);materials.add(m.material);}});
      geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    }
  }
});

test("focused room projection fits the uncovered viewport in four quadrants",()=>{
 const view={left:.04,right:.96,top:.14,bottom:.96};
 for(const [aspect,inspector] of [[.65,{left:0,right:1,top:.61,bottom:1}],[1.8,{left:.69,right:1,top:0,bottom:1}],[2.5,{left:.58,right:1,top:0,bottom:1}]]){
  const rect=roomSafeRect(view,inspector);
  assert.ok(rect.right<=inspector.left||rect.bottom<=inspector.top||rect.left>=inspector.right||rect.top>=inspector.bottom);
  for(let i=0;i<4;i++){
   const angle=Math.PI/4+i*Math.PI/2,center={x:-11,y:1.55,z:9},width=4.8,depth=7.2,height=3.1;
   const f=frameRoom(width,depth,height,aspect,angle,rect,center);
   const v=cameraOffset(angle),length=Math.hypot(v.x,v.y,v.z),sin=Math.sin(angle),cos=Math.cos(angle),e=v.y/length,ce=Math.hypot(v.x,v.z)/length;
   for(const dx of [-width/2,width/2])for(const dy of [-height/2,height/2])for(const dz of [-depth/2,depth/2]){
    const x=center.x+dx-f.target.x,y=center.y+dy-f.target.y,z=center.z+dz-f.target.z;
    const px=.5+(cos*x-sin*z)/(f.span*aspect);
    const py=.5-(-sin*e*x+ce*y-cos*e*z)/f.span;
    assert.ok(px>=rect.left-1e-8&&px<=rect.right+1e-8&&py>=rect.top-1e-8&&py<=rect.bottom+1e-8,JSON.stringify({rect,px,py,aspect,angle}));
   }
  }
 }
});

import { createRoomSelection, placeRoomLabels, visibleRoomHit } from "../src/tycoon/art/roomReadability.ts";

test("room selection uses eight physical corner brackets without a covering plane",()=>{
 const group=createRoomSelection(7.2,4.8,"pilot-1");
 const geometries=new Set(),materials=new Set();
 assert.equal(group.userData.roomId,"pilot-1");
 assert.equal(group.children.length,8);
 for(const mesh of group.children){
  geometries.add(mesh.geometry);materials.add(mesh.material);
  assert.ok(mesh.position.y>.16&&mesh.position.y<.22);
  assert.ok(Math.abs(mesh.position.x)>2.7&&Math.abs(mesh.position.z)>1.65);
  assert.equal(mesh.material.depthTest,true);
 }
 assert.equal(geometries.size,2);assert.equal(materials.size,1);
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
});

test("room labels prefer selected rooms and issues and do not overlap or clip",()=>{
 const placed=placeRoomLabels([
  {id:"active",x:110,y:80,width:100,height:25,priority:1},
  {id:"warning",x:112,y:82,width:100,height:25,priority:3},
  {id:"selected",x:115,y:80,width:100,height:25,priority:11},
  {id:"independent",x:110,y:130,width:100,height:25,priority:1},
  {id:"edge",x:5,y:30,width:100,height:25,priority:99},
 ],390,200);
 assert.deepEqual(placed.map(p=>p.id),["selected","independent"]);
 assert.deepEqual(placeRoomLabels([{id:"a",x:110,y:80,width:100,height:25,priority:1},{id:"b",x:110,y:80,width:100,height:25,priority:3}],390,200).map(p=>p.id),["b"]);
});

test("equipment and visible walls resolve to their room while cutaway walls and labels are ignored",()=>{
 const room=new THREE.Group();room.userData={type:"room",roomId:"pilot-1"};
 const asset=createStarterAsset("reattore",1);
 room.add(asset.root);
 const mesh=asset.root.getObjectsByProperty("isMesh",true)[0];
 assert.ok(mesh);assert.equal(visibleRoomHit(mesh),room);
 const wall=new THREE.Group();room.add(wall);const panel=new THREE.Mesh(new THREE.BoxGeometry(1,1,.1),new THREE.MeshBasicMaterial());wall.add(panel);
 assert.equal(visibleRoomHit(panel),room);wall.visible=false;assert.equal(visibleRoomHit(panel),null);
 const sprite=new THREE.Sprite();room.add(sprite);assert.equal(visibleRoomHit(sprite),null);
 asset.dispose();panel.geometry.dispose();panel.material.dispose();sprite.material.dispose();
});

import {createStaffRig,poseStaffRig,staffSeed} from "../src/tycoon/art/staffRig.ts";
test("all six staff roles have articulated limbs, deterministic identity and grounded footsteps",()=>{
 for(const role of ["operator","scientist","qa","clinical","regulatory","commercial"]){
  const rig=createStaffRig(role,"staff-test-"+role);
  assert.equal(rig.seed,staffSeed("staff-test-"+role));
  const geos=new Set(),mats=new Set();let meshes=0;
  rig.root.traverse(o=>{if(o.isMesh){meshes++;geos.add(o.geometry);mats.add(o.material);}});
  try{
   assert.ok(meshes>=32&&meshes<=70,role+" mesh count "+meshes);
   assert.ok(geos.size<=6&&mats.size<=12);
   let triangles=0;rig.root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
   assert.ok(triangles<=16000,role+" triangle budget "+triangles);
   assert.equal(rig.root.userData.rigVersion,13);
   assert.equal(rig.root.userData.silhouette,"isometric-r11");
   assert.ok([...geos].some(g=>g.type==="LatheGeometry"));
   for(const arm of rig.arms){assert.equal(arm.joint.parent,arm.pivot);assert.equal(arm.end.parent,arm.joint);}
   for(const leg of rig.legs){assert.equal(leg.joint.parent,leg.pivot);assert.equal(leg.end.parent,leg.joint);}
   const box=new THREE.Box3();
   for(const pose of ["idle","ready","working","support","blocked","walking"]){
    for(let i=0;i<16;i++){
     poseStaffRig(rig,pose,i*.12,i*Math.PI/8);
     rig.root.updateMatrixWorld(true);
     box.setFromObject(rig.body);
     assert.ok(box.max.y>1.04&&box.max.y<1.24,role+" height "+box.max.y);
     const soles=rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y);
     assert.ok(Math.abs(Math.min(...soles))<.006,role+" ground contact "+soles);
     assert.ok(Math.max(...soles)<.23);
     assert.equal(rig.root.userData.pose,pose);
    }
   }
   poseStaffRig(rig,"working",1,0);assert.ok(rig.arms[1].joint.rotation.x<-.4);
   poseStaffRig(rig,"idle",1,0);assert.equal(rig.arms[1].joint.rotation.x,0);
   if(role!=="operator")assert.ok(rig.arms[1].end.children.length>1,"accessories attached to hand");
  }finally{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
 }
});

test("shadow frustum fits the occupied campus and remains stable on camera-independent updates",()=>{
 const region={minX:-18,maxX:-8,minZ:-12,maxZ:0};
 const small=campusShadowFrame(region,1024),large=campusShadowFrame({minX:-30,maxX:30,minZ:-28,maxZ:28},1024);
 assert.ok(small.radius<42&&large.radius>small.radius);
 assert.deepEqual(campusShadowFrame(region,1024),small);
 const scene=new THREE.Scene(),rig=createCampusLighting(scene),renderer={shadowMap:{enabled:false,autoUpdate:true,needsUpdate:false},toneMappingExposure:1};
 try{
  rig.configure(renderer,"balanced");rig.setRegion(region);
  const sun=scene.children.find(o=>o.isDirectionalLight&&o.position.y===42);
  assert.deepEqual(rig.getFrame(),small);
  assert.equal(sun.shadow.camera.right,small.radius);
  assert.equal(sun.target.position.x,small.x);assert.equal(sun.target.position.z,small.z);
  sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);sun.shadow.updateMatrices(sun);
  for(const x of [region.minX-4,region.maxX+4])for(const z of [region.minZ-4,region.maxZ+4])for(const y of [0,4]){
   const p=new THREE.Vector3(x,y,z).project(sun.shadow.camera);
   assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,"shadow camera covers caster and receiver bounds "+JSON.stringify(p));
  }
  rig.beforeRender(renderer,0,false);renderer.shadowMap.needsUpdate=false;
  rig.setRegion(region);rig.beforeRender(renderer,1,false);assert.equal(renderer.shadowMap.needsUpdate,false);
  rig.setRegion({minX:-25,maxX:5,minZ:-12,maxZ:0});rig.beforeRender(renderer,2,false);assert.equal(renderer.shadowMap.needsUpdate,true);
 }finally{rig.dispose();}
});

import {createSampleTrolley,sampleTransfer,productionEffectKey} from "../src/tycoon/art/productionEffects.ts";
for(const cargo of ["sample","supplies"])test(cargo+" trolley stays grounded, fits a corridor and uses bounded mesh resources",()=>{
 const trolley=createSampleTrolley(cargo),box=new THREE.Box3().setFromObject(trolley),size=box.getSize(new THREE.Vector3());
 assert.ok(Math.abs(box.min.y)<.001);assert.ok(size.x<.6&&size.z<.8&&size.y<.6);
 const gs=new Set(),ms=new Set();
 trolley.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 assert.equal(gs.size,2);assert.ok(ms.size<=5&&trolley.children.length<15);
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
});
test("transfers follow the actual corridor segments at constant distance rate",()=>{
 const points=[[0,.13,0],[2,.13,0],[2,.13,4]].map(v=>new THREE.Vector3(...v));
 const a=sampleTransfer(points,1/6),b=sampleTransfer(points,2/3);
 assert.ok(a.position.distanceTo(new THREE.Vector3(1,.13,0))<1e-8);
 assert.ok(b.position.distanceTo(new THREE.Vector3(2,.13,2))<1e-8);
 assert.equal(a.angle,Math.PI/2);assert.equal(b.angle,0);
 for(let i=0;i<=60;i++){const p=sampleTransfer(points,i/60).position;assert.ok(p.z===0||p.x===2);assert.equal(p.y,.13);}
 assert.deepEqual(sampleTransfer(points,1).position.toArray(),[2,.13,4]);
 assert.notEqual(productionEffectKey(1,"handoff","a","qc"),productionEffectKey(1,"delivery","a","qc"));
 assert.notEqual(productionEffectKey(1,"handoff","a","qc"),productionEffectKey(2,"handoff","a","qc"));
});

import {normalizeAudioSettings,AUDIO_DEFAULTS,setCampusMusicActive,isCampusMusicPlaying} from "../src/tycoon/audio.ts";
test("audio settings normalize invalid values without changing game state",()=>{
 assert.deepEqual(normalizeAudioSettings(null),AUDIO_DEFAULTS);
 assert.deepEqual(normalizeAudioSettings({muted:true,volume:2,ambient:false}),{muted:true,volume:1,ambient:false,music:true});
 assert.deepEqual(normalizeAudioSettings({muted:false,volume:.4,ambient:true,music:false}),{muted:false,volume:.4,ambient:true,music:false});
 assert.equal(normalizeAudioSettings({volume:-1}).volume,0);
 assert.equal(normalizeAudioSettings({volume:NaN}).volume,AUDIO_DEFAULTS.volume);
 setCampusMusicActive(true);
 assert.equal(isCampusMusicPlaying(),false);
 setCampusMusicActive(false);
 assert.equal(isCampusMusicPlaying(),false);
});

import {StaffBatch} from "../src/tycoon/art/staffBatch.ts";
function expectedStaffBatches(rigs){if(!rigs.length)return 0;const civil=rigs.filter(r=>r.root.userData.attire!=="gmp");return civil.length?5+new Set(civil.map(r=>r.root.userData.identity.hair).filter(h=>h!=="shaved")).size:4;}
test("articulated personnel share bounded geometry families without losing transforms or colors",()=>{
 const scene=new THREE.Scene(),sources=new THREE.Group(),output=new THREE.Group();scene.add(sources,output);
 const roles=["operator","scientist","qa","clinical","regulatory","commercial"];
 const rigs=Array.from({length:24},(_,i)=>createStaffRig(roles[i%6],"batch-"+i));
 const gs=new Set(),ms=new Set();
 for(let i=0;i<rigs.length;i++){const rig=rigs[i];rig.root.position.set(i*.8,.16,i%3);sources.add(rig.root);rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});}
 const batch=new StaffBatch(output);
 try{
  batch.setRigs(rigs);batch.update();
  const stats=batch.stats();
  assert.ok(stats.parts>650&&stats.batches===expectedStaffBatches(rigs),JSON.stringify(stats));
  assert.equal(output.children.reduce((sum,m)=>sum+m.count,0),stats.parts);
  assert.ok(output.children.every(m=>m.isInstancedMesh&&m.instanceColor));
  assert.ok(output.children.every(m=>m.material.color.getHex()===0xffffff));
  for(const rig of rigs)rig.root.traverse(o=>{if(o.isMesh)assert.equal(o.visible,false);});
  const matrices=()=>output.children.map(m=>Array.from(m.instanceMatrix.array.slice(0,m.count*16)));
  const before=matrices();
  for(const rig of rigs)poseStaffRig(rig,"walking",.7,1.4);
  batch.update(true);assert.notDeepEqual(matrices(),before);
  const markerBatch=output.children.find(m=>m.geometry.type==="OctahedronGeometry");
  const marker=rigs[0].marker,actual=new THREE.Matrix4(),color=new THREE.Color();
  markerBatch.getMatrixAt(0,actual);markerBatch.getColorAt(0,color);
  assert.ok(actual.elements.every((v,i)=>Math.abs(v-marker.matrixWorld.elements[i])<1e-5));
  assert.ok(Math.abs(color.r-marker.material.color.r)<1e-6&&Math.abs(color.g-marker.material.color.g)<1e-6&&Math.abs(color.b-marker.material.color.b)<1e-6);
  batch.setRigs(rigs.slice(0,1));batch.update();
  assert.ok(batch.stats().parts<=70&&batch.stats().batches===4);
  batch.setRigs([]);batch.update();assert.equal(batch.stats().parts,0);assert.equal(batch.stats().batches,0);
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 assert.equal(output.children.length,0);
});

import {idleBeat,idleDestination} from "../src/tycoon/art/staffIdle.ts";
test("idle staff use varied deterministic gestures and bounded out-and-back paths",()=>{
 const room={minX:-3,maxX:3,minZ:-3,maxZ:3},home={x:0,z:0};
 const dest=idleDestination(home,room,[],[],.2);
 assert.ok(dest&&Math.hypot(dest.x,dest.z)<=.81);
 assert.equal(idleDestination(home,room,[],[{x:.7,z:0}],.2),null,"crowded stations must not patrol");
 assert.equal(idleDestination(home,{minX:-.48,maxX:.48,minZ:-.48,maxZ:.48},[],[],.2),null,"tight rooms fall back to gestures");
 const beats=Array.from({length:170},(_,i)=>idleBeat(i*.1,0,true));
 assert.ok(beats.some(b=>b.gesture==="walk"&&b.direction===1));
 assert.ok(beats.some(b=>b.gesture==="walk"&&b.direction===-1));
 assert.ok(beats.some(b=>b.gesture==="check"&&b.strength>.7));
 assert.ok(beats.some(b=>b.gesture==="look"&&b.strength>.7));
 assert.ok(beats.every(b=>b.fraction>=0&&b.fraction<=1));
 assert.ok(Array.from({length:170},(_,i)=>idleBeat(i*.1,.6,false)).every(b=>b.fraction===0&&b.gesture!=="walk"));
 assert.notDeepEqual(idleBeat(3,.1,true),idleBeat(3,.8,true));
 const rig=createStaffRig("operator","idle-art-test");
 const geos=new Set(),mats=new Set();rig.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});
 try{
  poseStaffRig(rig,"waiting",3,0,{gesture:"check",strength:1});
  assert.equal(rig.root.userData.pose,"waiting");
  assert.equal(rig.root.userData.ambientGesture,"check");
  assert.ok(rig.arms[0].joint.rotation.x<-.8);
  poseStaffRig(rig,"waiting",4,0,{gesture:"look",strength:1});
  assert.ok(rig.head.rotation.y>.45);
  poseStaffRig(rig,"working",4,0);
  assert.equal(rig.body.rotation.z,0);
  assert.equal(rig.root.userData.ambientGesture,null);
 }finally{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
});

import {planIdleRoute,idleSegmentClear,idleRouteLength,sampleIdleRoute,sampleIdleRoutine} from "../src/tycoon/art/staffIdleRoutes.ts";
test("idle routes reserve swept paths, avoid furniture and start at home",()=>{
 const room={minX:-4,maxX:4,minZ:-4,maxZ:4};
 const home={x:-1.6,z:0},obstacles=[{minX:-.3,maxX:.3,minZ:-.55,maxZ:.55}];
 assert.equal(idleSegmentClear(home,{x:1.6,z:0},room,obstacles,[]),false,"a route cannot cut through a cabinet");
 assert.equal(idleSegmentClear({x:-2,z:0},{x:2,z:0},room,[],[[{x:0,z:-2},{x:0,z:2}]]),false,"crossing paths must be rejected");
 assert.equal(idleSegmentClear({x:-2,z:.2},{x:2,z:.2},room,[],[[{x:0,z:0}]]),false,"stationary colleagues reserve clearance");
 const route=planIdleRoute(home,room,obstacles,[],0);
 assert.ok(route&&route.length===3);
 assert.ok(idleRouteLength(route)<=2.21);
 assert.deepEqual(sampleIdleRoute(route,0).point,home);
 assert.deepEqual(sampleIdleRoute(route,idleRouteLength(route)).point,route.at(-1));
 assert.equal(sampleIdleRoutine(0,.8,route).offset,0,"newly assigned staff never jump into the middle of a patrol");
 const states=Array.from({length:400},(_,i)=>sampleIdleRoutine(i*.05,.2,route));
 assert.ok(states.some(s=>s.direction===1));assert.ok(states.some(s=>s.direction===-1));
 assert.ok(states.every(s=>s.offset>=0&&s.offset<=idleRouteLength(route)+1e-8));
 for(let i=1;i<states.length;i++)assert.ok(Math.abs(states[i].offset-states[i-1].offset)<=.037,"continuous distance-based walk");
 const other={x:1.8,z:1.8},second=planIdleRoute(other,room,obstacles,[route],.3);
 if(second)for(let i=1;i<second.length;i++)assert.ok(idleSegmentClear(second[i-1],second[i],room,obstacles,[route]));
 assert.equal(planIdleRoute(home,{minX:-2.1,maxX:-1.1,minZ:-.5,maxZ:.5},[],[],.4),null);
});

import {idleActivity} from "../src/tycoon/art/staffIdleActivities.ts";
test("idle activities reflect professional roles and do not replace productive poses",()=>{
 const tasks=(role,room)=>new Set(Array.from({length:12},(_,i)=>idleActivity(role,room,i*13+.1,.2,"check",1)?.activity));
 assert.deepEqual(tasks("operator","sterile"),new Set(["gloves","inspect"]));
 assert.deepEqual(tasks("operator","pilot"),new Set(["gloves","inspect","organize"]));
 assert.ok(tasks("scientist","discovery").has("record"));
 assert.ok(tasks("qa","qc").has("review"));
 assert.ok(tasks("commercial","hq").has("phone"));
 assert.equal(idleActivity("operator","pilot",4,.3,"walk",1),null);
 assert.equal(idleActivity("operator","pilot",4,.3,"check",0),null);
 const rig=createStaffRig("operator","activity-test");
 const geos=new Set(),mats=new Set();rig.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});
 try{
  poseStaffRig(rig,"waiting",3,0,{gesture:"check",strength:1,task:{activity:"gloves",strength:1,phase:0}});
  const gloves=rig.arms.map(a=>[a.pivot.rotation.x,a.joint.rotation.x]);
  assert.equal(rig.root.userData.pose,"waiting");
  assert.equal(rig.root.userData.ambientActivity,"gloves");
  poseStaffRig(rig,"waiting",3,0,{gesture:"check",strength:1,task:{activity:"inspect",strength:1,phase:0}});
  assert.notDeepEqual(rig.arms.map(a=>[a.pivot.rotation.x,a.joint.rotation.x]),gloves);
  poseStaffRig(rig,"working",4,0);assert.equal(rig.root.userData.ambientActivity,null);
 }finally{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
});

import {planSocialPairs,socialBeat} from "../src/tycoon/art/staffSocial.ts";
test("idle conversations pair nearby colleagues only, alternate turns and yield to real work",()=>{
 const bounds={minX:-4,maxX:4,minZ:-4,maxZ:4},rooms=new Map([["lab",{bounds,obstacles:[]}],["other",{bounds,obstacles:[]}]]);
 const people=[{id:"a",roomId:"lab",point:{x:0,z:0}},{id:"b",roomId:"lab",point:{x:1.2,z:0}},{id:"c",roomId:"other",point:{x:0,z:0}},{id:"d",roomId:"lab",point:{x:0,z:1.2},eligible:false}];
 const pairs=planSocialPairs(people,rooms);
 assert.equal(pairs.length,1);const pair=pairs[0];assert.equal(pair.a,"a");assert.equal(pair.b,"b");
 assert.equal(planSocialPairs(people.slice(0,2),new Map([["lab",{bounds,obstacles:[{minX:.5,maxX:.7,minZ:-.2,maxZ:.2}]}]])).length,0);
 assert.equal(planSocialPairs([people[0],{...people[1],point:{x:4,z:0}}],rooms).length,0);
 assert.equal(socialBeat(2.2,pair,"a").gesture.kind,"speak");
 assert.equal(socialBeat(2.2,pair,"b").gesture.kind,"listen");
 assert.equal(socialBeat(3.8,pair,"a").gesture.kind,"listen");
 assert.equal(socialBeat(3.8,pair,"b").gesture.kind,"speak");
 assert.equal(socialBeat(8,pair,"a").hold,true);
 assert.ok(Math.abs(socialBeat(10,pair,"a").soloAge-1)<1e-8);
 assert.equal(socialBeat(28,pair,"a").hold,true);
 const rig=createStaffRig("operator","social-test"),geos=new Set(),mats=new Set();rig.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});
 try{
  poseStaffRig(rig,"waiting",2,0,{gesture:"rest",strength:0,social:socialBeat(2.2,pair,"a").gesture});
  assert.equal(rig.root.userData.socialGesture,"speak");assert.equal(rig.root.userData.socialPartner,"b");
  assert.ok(rig.arms[0].joint.rotation.x<-.5);
  poseStaffRig(rig,"working",3,0);
  assert.equal(rig.root.userData.socialGesture,null);assert.equal(rig.root.userData.socialPartner,null);
  poseStaffRig(rig,"resting",3,0,{gesture:"check",strength:1,social:socialBeat(2.2,pair,"a").gesture,task:{activity:"gloves",strength:1,phase:0}});
  assert.equal(rig.root.userData.pose,"resting");
  assert.equal(rig.root.userData.socialGesture,null);
  assert.equal(rig.root.userData.socialPartner,null);
  assert.equal(rig.root.userData.ambientActivity,null);
 }finally{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
});

test("colleagues approach a reserved meeting space, converse and return without crossing",()=>{
 const bounds={minX:-5,maxX:5,minZ:-5,maxZ:5},rooms=new Map([["lab",{bounds,obstacles:[]}]]);
 const people=[{id:"a",roomId:"lab",point:{x:-1.6,z:0}},{id:"b",roomId:"lab",point:{x:1.6,z:0}}];
 const pairs=planSocialPairs(people,rooms);
 assert.equal(pairs.length,1);const pair=pairs[0];assert.ok(pair.travel>0);
 assert.ok(Math.abs(Math.hypot(pair.meetA.x-pair.meetB.x,pair.meetA.z-pair.meetB.z)-1.15)<1e-8);
 assert.deepEqual(socialBeat(0,pair,"a").position,people[0].point);
 const moving=socialBeat(1.6+pair.travel/2,pair,"a");
 assert.equal(moving.walking,true);assert.ok(moving.position.x>people[0].point.x&&moving.position.x<pair.meetA.x);
 assert.equal(socialBeat(1.6+pair.travel+.7,pair,"a").gesture.kind,"speak");
 assert.equal(socialBeat(1.6+pair.travel+.7,pair,"b").gesture.kind,"listen");
 const end=9+2*pair.travel;
 assert.deepEqual(socialBeat(end-.1,pair,"a").position,people[0].point);
 assert.equal(socialBeat(end+.1,pair,"a").hold,false);
 for(let t=0;t<end;t+=.05){
  const a=socialBeat(t,pair,"a").position,b=socialBeat(t,pair,"b").position;
  if(a&&b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=1.15-1e-8);
 }
 const furniture=new Map([["lab",{bounds,obstacles:[{minX:-.2,maxX:.2,minZ:-.3,maxZ:.3}]}]]);
 assert.equal(planSocialPairs(people,furniture).length,0);
 const third={id:"c",roomId:"lab",point:{x:0,z:2},eligible:false,idleRoute:[{x:0,z:2},{x:0,z:-2}]};
 assert.equal(planSocialPairs([...people,third],rooms).length,0,"a third party's reserved route takes precedence");
});

import {isCommonIdle,mayVisitRefreshment,planBreakVisit,atBreakStop} from "../src/tycoon/art/staffBreak.ts";
test("HQ breaks use existing safe space and never override work or cleanroom restrictions",()=>{
 assert.equal(isCommonIdle("hq",null,"hq","idle",null),true);
 assert.equal(isCommonIdle("pilot",null,"lab","idle",null),false);
 assert.equal(isCommonIdle("hq","lab","hq","idle",null),false);
 assert.equal(isCommonIdle("hq","hq","hq","working",0),false);
 assert.equal(isCommonIdle("lounge","lounge","lounge","resting",null),false);
 assert.equal(isCommonIdle("canteen",null,"canteen","resting",null),false);
 assert.equal(isCommonIdle("hq",null,"hq","walking",null),false);
 assert.equal(mayVisitRefreshment("hq","commercial"),true);
 assert.equal(mayVisitRefreshment("hq","operator"),false);
 assert.equal(mayVisitRefreshment("sterile","commercial"),false);
 const room={minX:-3,maxX:3,minZ:-3,maxZ:3},corner={minX:-.6,maxX:.6,minZ:-2,maxZ:-1.5};
 const route=planBreakVisit({x:0,z:0},room,corner,[corner],[]);
 assert.ok(route&&route.length===2);
 assert.ok(idleSegmentClear(route[0],route[1],room,[corner],[]));
 assert.equal(atBreakStop(route,idleRouteLength(route),0),true);
 assert.equal(atBreakStop(route,idleRouteLength(route),1),false);
 assert.equal(atBreakStop(route,0,0),false);
 assert.equal(planBreakVisit({x:0,z:0},room,corner,[corner],[ [{x:0,z:0}] ]),null);
});

import {staffWorkMotion,sampleWorkMotion} from "../src/tycoon/art/staffWorkMotion.ts";
test("working station choreography distinguishes equipment and never leaks into rest or idle",()=>{
 const cases=[["reattore","reactor"],["filtro-pilota","filtration"],["isolatore","aseptic"],["fill-sterile","filling"],["bilancia","weighing"],["hplc","analysis"],["ipc","bench"],["scrivania","console"]];
 const signatures=new Set();
 const rig=createStaffRig("operator","work-motion-test"),gs=new Set(),ms=new Set();
 rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  for(const [id,kind] of cases){
   assert.equal(staffWorkMotion("working",id),kind);
   const p=sampleWorkMotion(kind,1,.4);signatures.add(JSON.stringify(p));
   assert.notDeepEqual(p,sampleWorkMotion(kind,2,.4));
   for(const pose of ["waiting","ready","walking","resting","idle","blocked"])assert.equal(staffWorkMotion(pose,id),null);
   poseStaffRig(rig,"working",1,0,{gesture:"rest",strength:0,work:kind});
   assert.equal(rig.root.userData.workMotion,kind);
   rig.root.updateMatrixWorld(true);
   assert.ok(Math.abs(Math.min(...rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);
   poseStaffRig(rig,"resting",2,0,{gesture:"rest",strength:0,work:kind});
   assert.equal(rig.root.userData.workMotion,null);
  }
  assert.equal(signatures.size,cases.length);
  assert.equal(staffWorkMotion("working","unknown-machine"),null);
  assert.equal(staffWorkMotion("working",null),null);
  assert.equal(staffWorkMotion("support"),"support");
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});

import {staffAttire,defaultStaffAttire} from "../src/tycoon/art/staffAttire.ts";
test("physical room wardrobe preserves identity, gait and role across GMP, lab and common areas",()=>{
 assert.equal(staffAttire("plant"),"gmp");assert.equal(staffAttire("sterile"),"gmp");
 for(const room of ["pilot","qc","verification","discovery","gown"])assert.equal(staffAttire(room),"lab");
 for(const room of ["canteen","lounge","hq",null,undefined])assert.equal(staffAttire(room),"campus");
 assert.equal(defaultStaffAttire("operator"),"gmp");
 const rigs=["campus","lab","gmp"].map(attire=>createStaffRig("operator","same-worker",attire));
 const gs=new Set(),ms=new Set();
 try{
  for(const rig of rigs){
   assert.equal(rig.role,"operator");assert.equal(rig.root.userData.staffId,"same-worker");
   assert.deepEqual(rig.root.userData.identity,rigs[0].root.userData.identity);
   assert.equal(rig.seed,rigs[0].seed);
   assert.equal(rig.marker.material.color.getHex(),rigs[0].marker.material.color.getHex());
   rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
   for(const pose of ["walking","working","resting","idle"]){
    poseStaffRig(rig,pose,1,.8);
    rig.root.updateMatrixWorld(true);
    assert.ok(Math.abs(Math.min(...rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);
   }
  }
  assert.deepEqual(rigs.map(r=>r.root.userData.attire),["campus","lab","gmp"]);
  const colors=rig=>{const c=[];rig.root.traverse(o=>{if(o.isMesh)c.push(o.material.color.getHex());});return c;};
  assert.notDeepEqual(colors(rigs[0]),colors(rigs[1]));
  assert.notDeepEqual(colors(rigs[1]),colors(rigs[2]));
  const scene=new THREE.Scene(),output=new THREE.Group();scene.add(output);
  for(const rig of rigs)scene.add(rig.root);
  const batch=new StaffBatch(output);
  try{batch.setRigs(rigs);batch.update();assert.equal(batch.stats().batches,expectedStaffBatches(rigs));}finally{batch.dispose();}
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});

import {welfareSeat,seatPhase,seatedLegs,seatedActivity,planSeatApproach,WELFARE_SEAT_TOP,WELFARE_ASSET_SCALE} from "../src/tycoon/art/staffSeat.ts";
import {poseSeatedStaff} from "../src/tycoon/art/staffRig.ts";
test("welfare seating uses unique real cushion positions and grounded transitions",()=>{
 const height=WELFARE_SEAT_TOP*WELFARE_ASSET_SCALE;
 assert.equal(welfareSeat("poltrona",1),null);
 assert.equal(welfareSeat("poltrona",0).x,0);
 assert.equal(welfareSeat("poltrona",0).y,WELFARE_SEAT_TOP);
 assert.equal(welfareSeat("divano",2),null);assert.equal(welfareSeat("tavolo-mensa",4),null);
 assert.equal(welfareSeat("tavolo-gioco",2),null);assert.equal(welfareSeat("cabinato",2),null);
 assert.equal(welfareSeat("cabinato",0).y,0);assert.equal(welfareSeat("cabinato",1).y,0);
 const seats=Array.from({length:4},(_,i)=>welfareSeat("tavolo-mensa",i));
 assert.equal(new Set(seats.map(s=>s.x+":"+s.z)).size,4);
 assert.equal(seats[0].yaw,0);assert.equal(seats[2].yaw,Math.PI);
 assert.equal(seatPhase(0).approach,0);assert.equal(seatPhase(.5).sit,1);assert.equal(seatPhase(1).approach,0);
 assert.equal(seatPhase(.1).walk,true);assert.equal(seatPhase(.9).walk,true);
 const rig=createStaffRig("operator","seat-test","campus"),gs=new Set(),ms=new Set();
 rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  for(const kind of ["angolo-lettura","poltrona","divano","tavolo-mensa","tavolo-gioco"])for(let i=0;i<=20;i++){
   poseSeatedStaff(rig,kind,height,i/20,i/3);
   rig.root.updateMatrixWorld(true);
   const soles=rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y);
   assert.ok(Math.abs(Math.min(...soles))<.006,kind+" ground contact "+soles);
   assert.equal(rig.root.userData.workMotion,null);
   assert.equal(rig.root.userData.socialGesture,null);
  }
  assert.ok(Math.abs(.365+seatedLegs(height,1).bodyY-height)<1e-8);
  assert.ok(Array.from({length:70},(_,i)=>seatedActivity("tavolo-mensa",i*.1,0).gesture).includes("drink"));
  assert.ok(Array.from({length:70},(_,i)=>seatedActivity("tavolo-mensa",i*.1,0).gesture).includes("eat"));
  poseStaffRig(rig,"walking",4,1);assert.equal(rig.root.userData.seatedActivity,null);assert.equal(rig.marker.position.y,1.28);
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 const room={minX:-3,maxX:3,minZ:-3,maxZ:3},a={x:-1.7,z:0},b={x:1.7,z:0};
 assert.ok(planSeatApproach(a,b,room,[]));
 const obstacle={minX:-.3,maxX:.3,minZ:-.3,maxZ:.3};
 const route=planSeatApproach(a,b,room,[obstacle]);
 assert.ok(route&&route.length===3);
 assert.ok(route.slice(1).every((p,i)=>idleSegmentClear(route[i],p,room,[obstacle],[])));
 assert.equal(planSeatApproach(a,b,room,[{minX:-.2,maxX:.2,minZ:-3,maxZ:3}]),null);
});

import {staffPersonality,staffExpression,expressionSample} from "../src/tycoon/art/staffPersonality.ts";
import {applyStaffExpression} from "../src/tycoon/art/staffRig.ts";
test("personality derives from existing traits and expressions respect authoritative activity",()=>{
 const traits=["preciso","svelto","curioso","calmo","chiaro","negoziatore"];
 assert.equal(new Set(traits.map(t=>JSON.stringify(staffPersonality(t)))).size,6);
 assert.ok(staffPersonality("svelto").tempo>staffPersonality("calmo").tempo);
 assert.equal(staffExpression("blocked",100,100),"concerned");
 assert.equal(staffExpression("working",20,90),"focused");
 assert.equal(staffExpression("resting",20,40),"relaxed");
 assert.equal(staffExpression("idle",20,90),"tired");
 assert.equal(staffExpression("waiting",80,90),"pleased");
 assert.equal(staffExpression("idle"),"neutral");
 const profile=staffPersonality("curioso");
 assert.ok(expressionSample("neutral",.12,0,profile).eye<.2);
 assert.equal(expressionSample("neutral",.12,0,profile,true).eye,1);
 for(const attire of ["campus","gmp"]){
  const rig=createStaffRig("operator","expression-test",attire),gs=new Set(),ms=new Set();
  rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
  try{
   poseStaffRig(rig,"working",1,0,{gesture:"rest",strength:0,work:"reactor"});
   const before=rig.arms.map(a=>[a.pivot.rotation.x,a.joint.rotation.x]);
   applyStaffExpression(rig,"focused",1,profile);
   assert.deepEqual(rig.arms.map(a=>[a.pivot.rotation.x,a.joint.rotation.x]),before);
   assert.equal(rig.root.userData.workMotion,"reactor");
   assert.equal(rig.root.userData.expression,"focused");
   assert.equal(rig.face.eyes.length,attire==="campus"?2:0);
   poseStaffRig(rig,"idle",2,0);
   applyStaffExpression(rig,"tired",2,profile,true);
   assert.equal(rig.root.userData.expression,"tired");
   if(attire==="campus")assert.ok(rig.face.eyes.every(e=>Math.abs(e.scale.y-.016*.68)<1e-8));
  }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 }
});

import {turnStaff,gaitEnvelope,localApproachDistance,poseBlendWeight} from "../src/tycoon/art/staffLocomotion.ts";
import {captureStaffPose,blendStaffPose} from "../src/tycoon/art/staffRig.ts";
test("locomotion turns by shortest arc, eases stride and preserves grounded transition",()=>{
 const a=Math.PI-.05,b=-Math.PI+.05;
 assert.ok(Math.abs(turnStaff(a,b,.01)-a)<=.0700001);
 assert.ok(Math.abs(Math.atan2(Math.sin(turnStaff(a,b,.1)-b),Math.cos(turnStaff(a,b,.1)-b)))<1e-8);
 assert.equal(turnStaff(a,b,.01,true),b);
 let gait=0;for(let i=0;i<60;i++)gait=gaitEnvelope(gait,.02,1/60);
 assert.ok(gait>.99&&gait<=1);
 let slow=gait;for(let i=0;i<30;i++)slow=gaitEnvelope(slow,0,1/60);
 assert.ok(slow<.001);
 assert.ok(localApproachDistance(.1,.05)<.05);
 assert.equal(localApproachDistance(1,.05),.05);
 assert.ok(Math.abs((1-poseBlendWeight(1/30))-(1-poseBlendWeight(1/60))**2)<1e-8);
 const rig=createStaffRig("operator","locomotion-test"),gs=new Set(),ms=new Set();
 rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  poseStaffRig(rig,"walking",1,1.4);
  const old=captureStaffPose(rig);
  poseStaffRig(rig,"working",1,0,{gesture:"rest",strength:0,work:"reactor"});
  const target=rig.arms[1].joint.rotation.x;
  blendStaffPose(rig,old,1/60);
  assert.notEqual(rig.arms[1].joint.rotation.x,target);
  assert.equal(rig.root.userData.workMotion,"reactor");
  for(let i=0;i<60;i++){
   const prev=captureStaffPose(rig);poseStaffRig(rig,"working",1,0,{gesture:"rest",strength:0,work:"reactor"});blendStaffPose(rig,prev,1/60);
   rig.root.updateMatrixWorld(true);
   assert.ok(Math.abs(Math.min(...rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);
  }
  assert.ok(Math.abs(rig.arms[1].joint.rotation.x-target)<1e-6);
  poseSeatedStaff(rig,"divano",.32*.82,1,1);
  const seat=captureStaffPose(rig),height=rig.body.position.y;
  blendStaffPose(rig,old,.016);assert.equal(rig.body.position.y,height);
  poseStaffRig(rig,"idle",2,0);blendStaffPose(rig,seat,.016);assert.equal(rig.legs[0].pivot.rotation.x,0);
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});

import {staffDetail} from "../src/tycoon/art/staffDetail.ts";
test("staff detail adapts to zoom with hysteresis and keeps the same instanced poses and colors",()=>{
 assert.equal(staffDetail(60,"distant","balanced"),"close");
 assert.equal(staffDetail(42,"close","balanced"),"close");
 assert.equal(staffDetail(36,"close","balanced"),"medium");
 assert.equal(staffDetail(12,"medium","balanced"),"distant");
 assert.equal(staffDetail(22,"distant","balanced"),"distant");
 assert.equal(staffDetail(28,"distant","balanced"),"medium");
 assert.equal(staffDetail(45,"medium","low"),"medium");
 const output=new THREE.Group(),scene=new THREE.Scene();scene.add(output);
 const rigs=Array.from({length:24},(_,i)=>createStaffRig(["operator","scientist","qa","clinical","regulatory","commercial"][i%6],"detail-"+i));
 const gs=new Set(),ms=new Set();
 for(const rig of rigs){scene.add(rig.root);rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});}
 const batch=new StaffBatch(output);
 try{
  batch.setRigs(rigs);batch.update();
  const full=batch.stats();
  const matrices=()=>output.children.map(m=>Array.from(m.instanceMatrix.array.slice(0,m.count*16)));
  const colors=()=>output.children.map(m=>Array.from(m.instanceColor.array.slice(0,m.count*3)));
  const before=matrices(),palette=colors();
  const objects=[...output.children];
  assert.equal(batch.setDetail("medium"),true);
  const mid=batch.stats();assert.ok(mid.triangles<full.triangles*.6);
  assert.equal(batch.setDetail("distant"),true);
  const far=batch.stats();assert.ok(far.triangles<full.triangles*.3);
  assert.equal(far.batches,expectedStaffBatches(rigs));assert.equal(far.parts,full.parts);
  assert.equal(far.fullTriangles,full.triangles);
  assert.deepEqual(matrices(),before);assert.deepEqual(colors(),palette);
  assert.ok(output.children.every((o,i)=>o===objects[i]));
  const cached=output.children.map(o=>o.geometry);
  batch.setDetail("close");assert.equal(batch.stats().triangles,full.triangles);
  batch.setDetail("distant");assert.ok(output.children.every((o,i)=>o.geometry===cached[i]));
  assert.equal(batch.setDetail("distant"),false);
  batch.setRigs(rigs.slice(0,6));batch.update();
  assert.equal(batch.stats().batches,expectedStaffBatches(rigs.slice(0,6)));assert.equal(batch.stats().detail,"distant");
  assert.ok(batch.stats().triangles<batch.stats().fullTriangles*.3);
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 assert.equal(output.children.length,0);
});

test("staff batch picking resolves the actual employee across detail tiers, movement and occlusion",()=>{
 const scene=new THREE.Scene(),output=new THREE.Group();scene.add(output);
 const rigs=[createStaffRig("operator","pick-a","campus"),createStaffRig("qa","pick-b","lab")],gs=new Set(),ms=new Set();
 rigs.forEach((rig,i)=>{rig.root.position.set(i*2,0,0);scene.add(rig.root);rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});});
 const batch=new StaffBatch(output),ray=new THREE.Raycaster();
 const aim=x=>ray.set(new THREE.Vector3(x,.69,4),new THREE.Vector3(0,0,-1));
 try{
  batch.setRigs(rigs);batch.update();scene.updateMatrixWorld(true);
  for(const detail of ["close","medium","distant"]){
   batch.setDetail(detail);aim(0);assert.equal(batch.pick(ray),"pick-a");assert.equal(batch.pick(ray,2),null);
   aim(2);assert.equal(batch.pick(ray),"pick-b");aim(4);assert.equal(batch.pick(ray),null);
  }
  rigs[1].root.position.x=5;batch.update(true);scene.updateMatrixWorld(true);
  aim(5);assert.equal(batch.pick(ray),"pick-b");aim(2);assert.equal(batch.pick(ray),null);
  batch.setRigs([rigs[0]]);batch.update();aim(5);assert.equal(batch.pick(ray),null);
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


test("R4 identity meshes retain the same palette and geometry budgets across wardrobe changes",()=>{
 for(let i=0;i<24;i++){
  const id="r4-variety-"+i,name=i%2?"Giulia Riva":"Marco Conti";
  const rigs=["campus","lab","gmp"].map(attire=>createStaffRig("scientist",id,attire,name));
  try{
   assert.deepEqual(rigs[0].root.userData.identity,rigs[1].root.userData.identity);
   assert.deepEqual(rigs[0].root.userData.identity,rigs[2].root.userData.identity);
   for(const rig of rigs){
    let triangles=0;const geos=new Set(),mats=new Set();
    rig.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
    assert.ok(geos.size<=6&&mats.size<=12);assert.ok(triangles<=16000,id+" triangle budget "+triangles);
    poseStaffRig(rig,"walking",.5,.9);rig.root.updateMatrixWorld(true);
    const soles=rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y);
    assert.ok(Math.abs(Math.min(...soles))<.006,id+" grounded sole");
   }
  }finally{for(const rig of rigs){const geos=new Set(),mats=new Set();rig.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}}
 }
});


import {staffTailoredGeometry} from "../src/tycoon/art/staffShape.ts";
test("R5 tailored profile retains shoulder, waist, end caps and mobile LOD budgets",()=>{
 const geometries=["close","medium","distant"].map(d=>staffTailoredGeometry(d));
 try{
  const triangles=geometries.map(g=>g.index.count/3);
  assert.ok(triangles[1]<triangles[0]*.6&&triangles[2]<triangles[0]*.3);
  for(const g of geometries){
   g.computeBoundingBox();const b=g.boundingBox;
   assert.ok(Math.abs(b.min.y+.5)<1e-6&&Math.abs(b.max.y-.5)<1e-6);
   assert.ok(g.attributes.normal.array.every(Number.isFinite));
   const points=g.parameters.points;
   assert.equal(points[0].x,0);assert.equal(points.at(-1).x,0);
   assert.ok(points.some(p=>p.x===1&&p.y===.27));
   assert.ok(points.some(p=>p.x===.78&&p.y===-.10));
  }
 }finally{geometries.forEach(g=>g.dispose());}
});


test("R5b GMP protective head has no exposed skin or facial hair geometry",()=>{
 for(const name of ["Giulia Riva","Marco Conti","Noor Sala"]){
  for(let i=0;i<8;i++){
   const id="gmp-cover-"+i;const covered=createStaffRig("operator",id,"gmp",name),civil=createStaffRig("operator",id,"campus",name);
   try{
    assert.deepEqual(covered.root.userData.identity,civil.root.userData.identity);
    assert.ok(covered.head.getObjectByName("staff-gmp-hood"));
    assert.equal(covered.head.getObjectByName("staff-exposed-face"),undefined);
    assert.ok(civil.head.getObjectByName("staff-exposed-face"));
    assert.equal(covered.face.eyes.length+covered.face.brows.length+covered.face.mouth.length,0);
    covered.head.traverse(o=>{if(o.isMesh)assert.notEqual("#"+o.material.color.getHexString(),covered.root.userData.identity.skin.toLowerCase());});
   }finally{for(const r of [covered,civil]){const gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
  }
 }
});


test("R6 eye pupils follow animated eyelids, glasses leave eyes visible and hands retain grip anchors",()=>{
 let glassesCount=0;
 for(let i=0;i<32;i++){
  const rig=createStaffRig("scientist","r6-"+i,"campus",i%2?"Elena Conti":"Marco Riva");
  const gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
  try{
   assert.equal(rig.face.eyes.length,2);
   for(const eye of rig.face.eyes){const pupil=eye.getObjectByName("staff-eye-pupil");assert.ok(pupil?.isMesh);assert.equal(pupil.parent,eye);assert.ok(pupil.position.z>0);}
   if(rig.root.userData.identity.glasses){glassesCount++;const frames=rig.head.children.filter(o=>o.name==="staff-glasses-frame");assert.equal(frames.length,2);assert.ok(rig.face.eyes.every(e=>e.position.z>frames[0].position.z));}
   for(const arm of rig.arms){assert.ok(arm.end.getObjectByName("staff-hand-palm"));assert.ok(arm.end.getObjectByName("staff-hand-thumb"));assert.equal(arm.end.position.y,-.144);}
   const profile=staffPersonality(undefined);applyStaffExpression(rig,"neutral",0,profile,true);assert.ok(rig.face.eyes.every(e=>e.scale.y===.016));
   applyStaffExpression(rig,"tired",0,profile,true);assert.ok(rig.face.eyes.every(e=>Math.abs(e.scale.y-.016*.68)<1e-8));
   assert.ok(gs.size<=6&&ms.size<=12);let triangles=0;rig.root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});assert.ok(triangles<=16000,"R6 face budget "+triangles);
  }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 }
 assert.ok(glassesCount>0);
});


import {staffHairShell} from "../src/tycoon/art/staffHair.ts";
test("R6b scalp shell has a stable hairline and is never present under GMP PPE",()=>{
 for(const detail of ["close","medium","distant"]){const g=staffHairShell(detail);try{assert.equal(g.parameters.thetaLength,1.08);assert.ok(g.attributes.normal.array.every(Number.isFinite));}finally{g.dispose();}}
 for(let i=0;i<24;i++){
  const id="hair-shell-"+i;const civil=createStaffRig("scientist",id,"campus","Giulia Riva"),gmp=createStaffRig("scientist",id,"gmp","Giulia Riva");
  try{const shell=civil.head.getObjectByName("staff-hair-shell"),skull=civil.head.getObjectByName("staff-exposed-face");assert.ok(skull);if(civil.root.userData.identity.hair==="shaved")assert.equal(shell,undefined);else{assert.ok(shell);assert.ok(["x","y","z"].every(k=>shell.scale[k]>skull.scale[k]*1.07));}assert.equal(gmp.head.getObjectByName("staff-hair-shell"),undefined);}
  finally{for(const r of [civil,gmp]){const gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
 }
});


import {staffOutfit,CAMPUS_OUTFITS} from "../src/tycoon/art/staffWardrobe.ts";
test("R7 distinct garment geometry, stable identity, role badges and PPE",()=>{
 const seen=new Set();
 for(let i=0;i<32;i++){
  const id="wardrobe-r7-"+i;const rigs=["campus","lab","gmp"].map(a=>createStaffRig("scientist",id,a,"Elena Conti"));
  try{
   assert.deepEqual(rigs[0].root.userData.identity,rigs[2].root.userData.identity);
   for(const rig of rigs){const data=rig.root.userData;assert.equal(data.outfit,staffOutfit("scientist",data.attire,data.identity.wardrobe));assert.ok(rig.body.getObjectByName("staff-garment-"+data.outfit));assert.ok(rig.body.getObjectByName("staff-role-badge"));let triangles=0;const gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});assert.ok(gs.size<=6&&ms.size<=12);assert.ok(triangles<=16000,id+" wardrobe triangle budget "+triangles);}
   const civil=rigs[0],style=civil.root.userData.outfit;seen.add(style);const marker={"shirt":"staff-shirt-placket","polo":"staff-polo-placket","knit":"staff-knit-neckline","jacket":"staff-jacket-inset"}[style];assert.ok(civil.body.getObjectByName(marker));
   assert.ok(rigs[1].body.getObjectByName("staff-lab-pocket"));assert.ok(rigs[2].body.getObjectByName("staff-gmp-closure"));assert.equal(rigs[2].head.getObjectByName("staff-exposed-face"),undefined);
  }finally{for(const r of rigs){const gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
 }
 assert.equal(seen.size,CAMPUS_OUTFITS.length);assert.equal(staffOutfit("operator","lab",0),"scrubs");assert.equal(staffOutfit("clinical","lab",2),"scrubs");
});


test("R7b footwear and personal accessories respect the context and contact anchors",()=>{
 const styles=new Set();let watches=0;
 for(let i=0;i<32;i++){
  const id="wardrobe-r7b-"+i;const rigs=["campus","lab","gmp"].map(a=>createStaffRig("scientist",id,a,"Marco Conti"));
  try{
   for(const r of rigs){const d=r.root.userData.wardrobeDetails;assert.ok(r.legs.every(l=>l.end.getObjectByName("staff-shoe-"+d.shoe)));if(r.root.userData.attire==="campus"){styles.add(d.shoe);if(d.accessory==="watch"){watches++;assert.ok(r.arms[0].joint.getObjectByName("staff-watch-face"));}}else{assert.equal(d.shoe,"work-shoe");assert.equal(r.root.getObjectByName("staff-watch-face"),undefined);}
    poseStaffRig(r,"walking",.3,1.4);r.root.updateMatrixWorld(true);const soles=r.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y);assert.ok(Math.abs(Math.min(...soles))<.006);
    let count=0,triangles=0;r.root.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});assert.ok(count<=70&&triangles<=16000,id+" accessory budget "+count+"/"+triangles);
   }
   assert.ok(rigs[2].body.getObjectByName("staff-gmp-zip-pull"));
  }finally{for(const r of rigs){const gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
 }
 assert.equal(styles.size,3);assert.ok(watches>0);
});


import {staffMotionStyle,DEFAULT_MOTION_STYLE} from "../src/tycoon/art/staffLocomotion.ts";
test("R8 trait and energy alter gait without changing contact anchors or work choreography",()=>{
 const traits=["preciso","svelto","curioso","calmo","chiaro","negoziatore"];
 assert.equal(new Set(traits.map(t=>JSON.stringify(staffMotionStyle(t,100,75)))).size,6);
 assert.deepEqual(staffMotionStyle("svelto",10,95,true),DEFAULT_MOTION_STYLE);
 assert.ok(staffMotionStyle("svelto",10,75).stride<staffMotionStyle("svelto",100,75).stride);
 assert.ok(staffMotionStyle("svelto",100,75).cadence>staffMotionStyle("calmo",100,75).cadence);
 const rig=createStaffRig("scientist","r8-motion","campus","Giulia Riva");const gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  const signatures=new Set();let work=null;
  for(const trait of traits)for(const energy of [10,100]){
   rig.motionStyle=staffMotionStyle(trait,energy,75);
   poseStaffRig(rig,"walking",.4,1.1);signatures.add(JSON.stringify([rig.legs[0].pivot.rotation.x,rig.arms[0].pivot.rotation.x,rig.head.rotation.y]));
   for(let i=0;i<16;i++){poseStaffRig(rig,"walking",i*.1,i*Math.PI/8);rig.root.updateMatrixWorld(true);const soles=rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y);assert.ok(Math.abs(Math.min(...soles))<.006,trait+" contact");assert.ok(Math.max(...soles)<.23);}
   poseStaffRig(rig,"working",1,0,{gesture:"rest",strength:0,work:"reactor"});
   const angles=rig.arms.map(a=>[a.pivot.rotation.x,a.joint.rotation.x]);if(work)assert.deepEqual(angles,work);else work=angles;
  }
  assert.equal(signatures.size,12);
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


import {staffHalfStride,staffWalkPhase,staffLegSample} from "../src/tycoon/art/staffLocomotion.ts";
test("R8b planted foot cancels steady forward travel and swing clears floor",()=>{
 for(const trait of ["preciso","svelto","curioso","calmo","chiaro","negoziatore"])for(const energy of [10,100])for(const gait of [.35,.7,1]){
  const style=staffMotionStyle(trait,energy,75),distance=.005,advance=staffWalkPhase(distance,style,gait);
  for(const phase of [.2,.8,1.4,2]){
   const a=staffLegSample(phase,0,style,gait),b=staffLegSample(phase+advance,0,style,gait);
   assert.ok(a.stance&&b.stance);assert.ok(Math.abs(distance+b.z-a.z)<1e-8,trait+" planted drift");
   assert.ok(Math.abs(-.19*Math.sin(a.hip)-.20*Math.sin(a.hip+a.knee)-a.z)<1e-8);
  }
  assert.ok(staffLegSample(1.5*Math.PI,0,style,gait).lift>0);
  assert.equal(staffLegSample(Math.PI*.5,0,style,gait).lift,0);
  assert.ok(staffHalfStride(style,gait)>0);
 }
 const rig=createStaffRig("operator","r8b-transition");const gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  poseStaffRig(rig,"walking",.4,.4);const prior=captureStaffPose(rig);
  poseStaffRig(rig,"walking",.5,.9);const intended=rig.legs.map(l=>[l.pivot.rotation.x,l.joint.rotation.x]);
  blendStaffPose(rig,prior,1/60);assert.ok(rig.legs.every((l,i)=>Math.abs(l.pivot.rotation.x-intended[i][0])<1e-8&&Math.abs(l.joint.rotation.x-intended[i][1])<1e-8));
  const old=captureStaffPose(rig);poseStaffRig(rig,"idle",.6,0);blendStaffPose(rig,old,1/60);assert.ok(Math.abs(rig.legs[0].pivot.rotation.x)>1e-6);
  rig.root.updateMatrixWorld(true);assert.ok(Math.abs(Math.min(...rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


import {staffReaction} from "../src/tycoon/art/staffPersonality.ts";
import {applyStaffReaction} from "../src/tycoon/art/staffRig.ts";
test("R9 social greeting, alternating speech and farewell preserve meetings and actual staff state",()=>{
 const people=[{id:"a",roomId:"room",point:{x:0,z:0}},{id:"b",roomId:"room",point:{x:1.2,z:0}}];
 const pair=planSocialPairs(people,new Map([["room",{bounds:{minX:-3,maxX:3,minZ:-3,maxZ:3},obstacles:[]}]]))[0];assert.ok(pair);
 assert.equal(socialBeat(.8,pair,"a").gesture.kind,"greet");
 assert.equal(socialBeat(2.2,pair,"a").gesture.kind,"speak");assert.equal(socialBeat(2.2,pair,"b").gesture.kind,"listen");
 assert.equal(socialBeat(7.9,pair,"a").gesture.kind,"farewell");assert.equal(socialBeat(10,pair,"a").hold,false);
 assert.equal(staffReaction("blocked",80,90,.9,0).kind,"concern");assert.equal(staffReaction("waiting",20,90,.9,0).kind,"fatigue");assert.equal(staffReaction("idle",90,90,.9,0).kind,"satisfaction");
 for(const pose of ["walking","working","support","ready","resting"])assert.equal(staffReaction(pose,20,90,.9,0),null);
 assert.equal(staffReaction("idle",20,90,.9,0,true),null);assert.equal(staffReaction("idle",20,90,.9,0,false,true),null);assert.equal(staffReaction("blocked",80,90,4,0),null);
 const rig=createStaffRig("scientist","r9-social","campus","Giulia Riva"),gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{
  const profile=staffPersonality("curioso");
  poseStaffRig(rig,"waiting",2.2,0,{gesture:"rest",strength:0,social:socialBeat(2.2,pair,"a").gesture});applyStaffExpression(rig,"neutral",2.2,profile);
  assert.ok(rig.face.mouth.every(m=>m.scale.y>.0045));applyStaffReaction(rig,{kind:"concern",strength:1});assert.equal(rig.root.userData.reaction,null);
  poseStaffRig(rig,"blocked",3,0);const pos=rig.body.position.clone();applyStaffReaction(rig,{kind:"concern",strength:1});assert.equal(rig.root.userData.reaction,"concern");assert.ok(rig.body.position.equals(pos));
  poseStaffRig(rig,"working",4,0,{gesture:"rest",strength:0,work:"reactor"});const before=captureStaffPose(rig);applyStaffReaction(rig,{kind:"satisfaction",strength:1});assert.deepEqual(captureStaffPose(rig).arms,before.arms);assert.equal(rig.root.userData.reaction,null);
 }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


import {socialRhythm} from "../src/tycoon/art/staffSocial.ts";
test("R9b pair clocks vary, remain synchronized and never alter reserved paths",()=>{
 const rhythms=Array.from({length:24},(_,i)=>socialRhythm("pair-"+i));assert.ok(new Set(rhythms.map(r=>r.delay)).size>3);assert.ok(new Set(rhythms.map(r=>r.turn)).size>2);assert.ok(new Set(rhythms.map(r=>r.reverse)).size===2);
 const room={bounds:{minX:-4,maxX:4,minZ:-4,maxZ:4},obstacles:[]};
 for(const distance of [1.2,2.4]){
  const pair=planSocialPairs([{id:"a",roomId:"r",point:{x:0,z:0}},{id:"b",roomId:"r",point:{x:distance,z:0}}],new Map([["r",room]]))[0];assert.ok(pair);
  const rhythm=socialRhythm(pair.key);assert.deepEqual(socialRhythm(pair.key),rhythm);assert.deepEqual(socialBeat(0,pair,"a",true).position,pair.homeA);
  for(let t=0;t<100;t+=.05){const a=socialBeat(t,pair,"a",true),b=socialBeat(t,pair,"b",true);assert.equal(a.hold,b.hold);assert.equal(a.walking,b.walking);if(a.position&&b.position){assert.ok(Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z)>=.75);assert.ok(a.position.x>=0&&b.position.x<=distance+1e-8);}if(a.gesture?.kind==="speak")assert.equal(b.gesture.kind,"listen");if(b.gesture?.kind==="speak")assert.equal(a.gesture.kind,"listen");}
 }
});
test("R9b lounge and meal gestures vary while preserving the seated contact",()=>{
 const lounge=new Set(Array.from({length:150},(_,i)=>seatedActivity("divano",i*.1,.37).gesture));assert.ok(lounge.has("settle")&&lounge.has("look")&&lounge.has("relax"));assert.ok(!lounge.has("eat")&&!lounge.has("drink"));
 const rig=createStaffRig("operator","r9b-seat");const gs=new Set(),ms=new Set();rig.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 try{const y=seatedLegs(.32*.82,1).bodyY;for(let i=0;i<120;i++){poseSeatedStaff(rig,"divano",.32*.82,1,i*.1);assert.equal(rig.body.position.y,y);assert.equal(rig.root.userData.seatBlend,1);rig.root.updateMatrixWorld(true);assert.ok(Math.abs(Math.min(...rig.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);}poseSeatedStaff(rig,"divano",.32*.82,1,1,true);assert.equal(rig.root.userData.seatedActivity,"relax");assert.equal(rig.head.rotation.y,0);}finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


import {frameStaff} from "../src/tycoon/art/cameraMath.ts";
test("R11.1 focused staff uses a dedicated tighter envelope without changing general camera limits",()=>{
 let improved=0;
 for(const aspect of [.46,1,1.78,2.2])for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI*1.25])for(const rect of [{left:.04,top:.12,right:.96,bottom:.55},{left:.04,top:.12,right:.60,bottom:.9},{left:.04,top:.12,right:.96,bottom:.9}]){
  const center={x:1,y:.89,z:-2},prior=frameRoom(2.4,2.4,1.5,aspect,angle,rect,center),next=frameStaff(aspect,angle,rect,center);
  assert.ok(next.span<=prior.span+1e-8&&next.span>=CAMERA_MIN_ZOOM&&next.span<=CAMERA_MAX_ZOOM);assert.ok(Object.values(next.target).every(Number.isFinite));if(next.span<prior.span-.01)improved++;
 }
 assert.ok(improved>0,"focus should actually gain pixels in constrained layouts");
});


test("R11.2 material hierarchy and staff contact shadows preserve shared draw budget",()=>{
 const relativeLuminance=m=>{const c=m.material.color;return .2126*c.r+.7152*c.g+.0722*c.b;};
 const gmp=createStaffRig("operator","r11-ppe","gmp","Marco Riva"),lab=createStaffRig("scientist","r11-lab","lab","Elena Conti");
 const parent=new THREE.Group(),batch=new StaffBatch(parent);
 try{
  const hood=gmp.head.getObjectByName("staff-gmp-hood"),coat=gmp.body.getObjectByName("staff-garment-gmp-suit"),sole=gmp.root.getObjectByName("staff-shoe-sole"),glove=gmp.root.getObjectByName("staff-hand-palm");
  assert.ok(relativeLuminance(hood)>relativeLuminance(coat));assert.ok(relativeLuminance(coat)>relativeLuminance(sole));assert.ok(relativeLuminance(sole)>relativeLuminance(glove));
  assert.ok(relativeLuminance(lab.body.getObjectByName("staff-garment-lab-coat"))<.8);
  batch.setRigs([gmp,lab]);batch.update();assert.equal(batch.stats().batches,expectedStaffBatches([gmp,lab]));
  const old=contactShadowPixels(32),newShadow=contactShadowPixels(32,1.55);const alpha=p=>p.filter((_,i)=>i%4===3).reduce((a,b)=>a+b,0);
  assert.ok(alpha(newShadow)>alpha(old));assert.equal(newShadow[3],0);assert.equal(newShadow.length,old.length);
  const shadows=new ContactShadows(parent,{name:"staff-test-shadow",opacity:.54,falloff:1.55,color:"#263C43"});try{shadows.update([{x:0,y:.004,z:0,width:.60,depth:.49}]);assert.equal(shadows.count,1);const mesh=parent.getObjectByName("staff-test-shadow");assert.equal(mesh.count,1);assert.equal(mesh.material.opacity,.54);assert.equal(mesh.material.depthWrite,false);}finally{shadows.dispose();}
 }finally{batch.dispose();for(const r of [gmp,lab]){const gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}}
});


import {staffSilhouette} from "../src/tycoon/art/staffSilhouette.ts";
test("R11.3 horizontal silhouette exaggeration preserves rig contacts and improves head width",()=>{
 const bodies=new Set();
 for(let i=0;i<24;i++)for(const attire of ["campus","gmp"]){
  const r=createStaffRig("scientist","r11-silhouette-"+i,attire,i%2?"Giulia Riva":"Marco Riva"),gs=new Set(),ms=new Set();r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
  try{const id=r.root.userData.identity,shape=staffSilhouette(id,attire);bodies.add(id.body);assert.deepEqual(r.root.userData.silhouetteProfile,shape);assert.equal(r.head.scale.y,1);assert.ok(r.head.scale.x>1&&r.head.scale.z>1);assert.equal(r.head.position.y,.99);
   for(const a of r.arms){assert.equal(a.joint.position.y,-.158);assert.equal(a.end.position.y,-.144);}
   for(const l of r.legs){assert.equal(l.joint.position.y,-.19);assert.equal(l.end.position.y,-.20);}
   for(const pose of ["idle","walking","working"]){poseStaffRig(r,pose,.4,1.3);r.root.updateMatrixWorld(true);assert.ok(Math.abs(Math.min(...r.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);}
   assert.ok(gs.size<=6&&ms.size<=12);
  }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 }
 assert.equal(bodies.size,3);
});


test("R11.4 unchanged matrices never trigger redundant GPU uploads; changed rigs remain exact",()=>{
 const output=new THREE.Group(),scene=new THREE.Scene();scene.add(output);
 const rigs=Array.from({length:24},(_,i)=>createStaffRig("scientist","r11-mobile-"+i,"campus","Giulia Riva"));
 const gs=new Set(),ms=new Set();for(const r of rigs){scene.add(r.root);r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});}
 const batch=new StaffBatch(output);
 try{
  batch.setRigs(rigs);batch.update();const versions=()=>output.children.map(m=>m.instanceMatrix.version),before=versions();
  batch.update(true);assert.deepEqual(versions(),before);assert.equal(batch.stats().matrixWrites,0);assert.equal(batch.stats().uploadedBuckets,0);assert.equal(batch.stats().matrixChecks,batch.stats().parts);
  rigs[0].root.position.x=2.3;batch.update(true);assert.ok(batch.stats().matrixWrites>0&&batch.stats().matrixWrites<=70);assert.ok(batch.stats().uploadedBuckets<=12);
  const moved=versions();batch.update(true);assert.deepEqual(versions(),moved);
  batch.setDetail("distant");batch.update(true);assert.equal(batch.stats().matrixWrites,0);assert.ok(batch.stats().triangles<batch.stats().fullTriangles*.3);
  const ray=new THREE.Raycaster(new THREE.Vector3(2.3,.69,4),new THREE.Vector3(0,0,-1));scene.updateMatrixWorld(true);assert.equal(batch.pick(ray),"r11-mobile-0");
  batch.setRigs(rigs.slice(1));batch.update();assert.equal(batch.stats().parts,rigs.slice(1).reduce((n,r)=>{r.root.traverse(o=>{if(o.isMesh)n++;});return n;},0));assert.equal(batch.pick(ray),null);
  const shadows=new ContactShadows(scene,{name:"r11-mobile-shadows"});
  try{const pts=[{x:0,z:0,y:.004,width:.6,depth:.49},{x:2,z:0,y:.004,width:.6,depth:.49}];shadows.update(pts);const mesh=scene.getObjectByName("r11-mobile-shadows"),version=mesh.instanceMatrix.version;shadows.update(pts);assert.equal(shadows.matrixWrites,0);assert.equal(mesh.instanceMatrix.version,version);shadows.update([pts[0],{...pts[1],x:2.4}]);assert.equal(shadows.matrixWrites,1);assert.equal(mesh.instanceMatrix.version,version+1);shadows.update([]);assert.equal(mesh.count,0);}finally{shadows.dispose();}
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


import {staffHeadGeometry} from "../src/tycoon/art/staffHead.ts";
test("R12a continuous head surface and genuine shaved scalp survive all LODs",()=>{
 for(const detail of ["close","medium","distant"]){const g=staffHeadGeometry(detail);try{const p=g.attributes.position,n=g.attributes.normal;assert.equal(g.userData.staffShape,"sculpted-head");assert.ok(Array.from(p.array).every(Number.isFinite)&&Array.from(n.array).every(Number.isFinite));assert.ok(g.boundingBox.min.y>=-1.00001&&g.boundingBox.max.y<=1.00001);const base=new THREE.SphereGeometry(1,detail==="close"?16:detail==="medium"?10:6,detail==="close"?12:detail==="medium"?7:4);try{assert.ok(Array.from(p.array).some((v,i)=>Math.abs(v-base.attributes.position.array[i])>.015));for(let i=0;i<p.count;i++)if(p.getY(i)>=.44)assert.ok(Math.abs(p.getX(i)-base.attributes.position.getX(i))<1e-6&&Math.abs(p.getZ(i)-base.attributes.position.getZ(i))<1e-6);}finally{base.dispose();}}finally{g.dispose();}}
 let shaved=0,styled=0;const out=new THREE.Group(),batch=new StaffBatch(out),rigs=[];const gs=new Set(),ms=new Set();
 try{for(let i=0;i<64;i++){const r=createStaffRig("scientist","r12-head-"+i,"campus",i%2?"Marco Riva":"");rigs.push(r);r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});const skull=r.head.getObjectByName("staff-exposed-face"),hair=r.head.getObjectByName("staff-hair-shell");assert.equal(skull.geometry.userData.staffShape,"sculpted-head");if(r.root.userData.identity.hair==="shaved"){shaved++;assert.equal(hair,undefined);}else{styled++;assert.ok(hair);}assert.equal(r.head.position.y,.99);assert.equal(r.face.eyes.length,2);}
 assert.ok(shaved>0&&styled>0);batch.setRigs(rigs);batch.update();assert.equal(batch.stats().batches,expectedStaffBatches(rigs));for(const detail of ["medium","distant","close"]){batch.setDetail(detail);assert.ok(out.children.some(o=>o.geometry.userData.staffShape==="sculpted-head"));assert.equal(batch.stats().batches,expectedStaffBatches(rigs));}
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});


test("R12b overlapping articulated volumes preserve hinge continuity and existing grip/seat anchors",()=>{
 const gs=new Set(),ms=new Set();
 for(let i=0;i<24;i++)for(const attire of ["campus","lab","gmp"]){
  const r=createStaffRig("scientist","r12b-limb-"+i,attire,i%2?"Giulia Riva":"Marco Riva");
  r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
  try{
   assert.equal(r.root.userData.limbFinish,"continuous-r12b");
   const check=()=>{r.root.updateMatrixWorld(true);
    for(const a of r.arms){const up=a.pivot.getObjectByName("staff-upper-sleeve"),elbow=a.joint.getObjectByName("staff-elbow-volume"),low=a.joint.getObjectByName("staff-forearm-volume");
     assert.equal(a.joint.position.y,-.158);assert.equal(a.end.position.y,-.144);
     assert.ok(new THREE.Box3().setFromObject(up).intersectsBox(new THREE.Box3().setFromObject(elbow)),"upper sleeve meets elbow");
     assert.ok(new THREE.Box3().setFromObject(low).intersectsBox(new THREE.Box3().setFromObject(elbow)),"forearm meets elbow");
     if(r.root.userData.outfit==="polo")assert.equal(elbow.material,low.material);
    }
    for(const l of r.legs){const up=l.pivot.getObjectByName("staff-thigh-volume"),k=l.joint.getObjectByName("staff-knee-volume"),low=l.joint.getObjectByName("staff-shin-volume");
     assert.equal(l.joint.position.y,-.19);assert.equal(l.end.position.y,-.20);
     assert.ok(new THREE.Box3().setFromObject(up).intersectsBox(new THREE.Box3().setFromObject(k)),"thigh meets knee");assert.ok(new THREE.Box3().setFromObject(low).intersectsBox(new THREE.Box3().setFromObject(k)),"shin meets knee");}
    assert.ok(Math.abs(Math.min(...r.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);
   };
   for(const pose of ["idle","walking","working","support","blocked"])for(let j=0;j<8;j++){poseStaffRig(r,pose,j*.13,j*Math.PI/4);check();}
   poseSeatedStaff(r,"divano",.32*.82,1,1.8);check();
   let triangles=0;r.root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});assert.ok(triangles<=16000);
  }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());gs.clear();ms.clear();}
 }
});


import {staffGarmentProfile} from "../src/tycoon/art/staffWardrobe.ts";
test("R12c seven wardrobe cuts remain distinct and preserve the rig and shared geometry budget",()=>{
 const outfits=new Set(),signatures=new Set();
 for(let i=0;i<32;i++)for(const [role,attire] of [["scientist","campus"],["scientist","lab"],["clinical","lab"],["operator","gmp"]]){
  const r=createStaffRig(role,"r12c-cut-"+i,attire,i%2?"Giulia Riva":"Marco Riva"),gs=new Set(),ms=new Set();let triangles=0;r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  try{const o=r.root.userData.outfit,p=staffGarmentProfile(o),m=r.body.getObjectByName("staff-garment-"+o);outfits.add(o);signatures.add(JSON.stringify(p));assert.equal(r.root.userData.garmentFinish,"tailored-r12c");assert.equal(m.scale.y,p.height);assert.ok(Math.abs(m.position.y+m.scale.y/2-.856)<1e-8);assert.ok(triangles<=16000&&gs.size<=6&&ms.size<=12);assert.ok(r.body.getObjectByName("staff-role-badge"));
   if(o==="lab-coat")assert.equal(r.body.children.filter(x=>x.name==="staff-lab-coat-hem").length,2);
   if(o==="gmp-suit")assert.equal(r.head.getObjectByName("staff-exposed-face"),undefined);
   for(const a of r.arms){assert.equal(a.joint.position.y,-.158);assert.equal(a.end.position.y,-.144);}
   for(const pose of ["idle","walking","working"]){poseStaffRig(r,pose,1,1.3);r.root.updateMatrixWorld(true);assert.ok(Math.abs(Math.min(...r.legs.map(l=>new THREE.Box3().setFromObject(l.end).min.y)))<.006);}
  }finally{gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 }
 assert.equal(outfits.size,7);assert.equal(signatures.size,7);
});


test("R12d seven sculpted hairlines survive every LOD with a bounded shared batch count",()=>{
 const styles=["crop","sweep","quiff","curls","bob","bun","ponytail"];
 for(const detail of ["close","medium","distant"]){const shapes=new Set();for(const style of styles){const g=staffHairShell(detail,style);try{const p=g.attributes.position,n=g.attributes.normal;assert.equal(g.userData.staffHair,style);assert.ok(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite));shapes.add(Array.from(p.array).map(x=>x.toFixed(5)).join(","));const w=g.parameters.widthSegments;for(let i=1;i<=w;i++)assert.ok(Math.abs(p.getY(i)-p.getY(0))<1e-6&&Math.abs(p.getX(i)-p.getX(0))<1e-6&&Math.abs(p.getZ(i)-p.getZ(0))<1e-6);assert.ok(g.boundingBox.max.y<1.16);}finally{g.dispose();}}assert.equal(shapes.size,7);}
 const rigs=[],seen=new Set(),gs=new Set(),ms=new Set(),output=new THREE.Group(),batch=new StaffBatch(output);
 try{for(let i=0;i<256&&seen.size<8;i++){const r=createStaffRig("scientist","r12d-hair-"+i,"campus");const h=r.root.userData.identity.hair;r.root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});rigs.push(r);seen.add(h);const shell=r.head.getObjectByName("staff-hair-shell");if(h==="shaved")assert.equal(shell,undefined);else assert.equal(shell.geometry.userData.staffHair,h);assert.equal(r.root.userData.hairFinish,"sculpted-r12d");}
 assert.equal(seen.size,8);batch.setRigs(rigs);batch.update();assert.equal(batch.stats().batches,12);for(const detail of ["medium","distant","close"]){batch.setDetail(detail);assert.equal(batch.stats().batches,12);assert.equal(new Set(output.children.filter(o=>o.count>0&&o.geometry.userData.staffHair).map(o=>o.geometry.userData.staffHair)).size,7);}
 }finally{batch.dispose();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
});

test("level 2 and 3 room details stay on cutaway walls across sizes and views",()=>{
  for(const [type,width,depth] of [["hq",4.8,4.8],["pilot",7.2,4.8],["qc",7.2,7.2],["plant",9.6,7.2]]){
    let originalDraws;
    for(const level of [1,2,3]){
      const e=createRoomEnvelope({level,width,depth,height:1.65+(level-1)*.32,
        door:{side:"E",offset:1.2},accent:"#537C75",online:true,windows:true,roomType:type});
      const geometries=new Set(),materials=new Set();
      try{
        assert.equal(e.root.userData.level,level);
        assert.equal(e.root.children.length,4);
        e.root.traverse(m=>{
          if(!m.isMesh)return;
          geometries.add(m.geometry);materials.add(m.material);
          assert.ok(["cutaway","upper"].includes(m.parent.name));
          assert.ok(m.parent.parent.name.startsWith("envelope-"));
          const shape=m.isInstancedMesh?m:m.geometry;
          shape.computeBoundingBox();
          const box=shape.boundingBox;
          assert.ok(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<=.151,"wall-local geometry cannot span the room");
        });
        for(let i=0;i<4;i++){
          e.setViewAngle(Math.PI/4+i*Math.PI/2);
          e.root.updateMatrixWorld(true);
          let draws=0;
          e.root.traverseVisible(m=>{
            if(!m.isMesh)return;
            draws++;
            const box=new THREE.Box3().setFromObject(m);
            if(box.max.y>.5)assert.equal(m.parent.name,"upper");
            assert.ok(box.min.x>=width/2-.28||box.max.x<=-width/2+.28||
              box.min.z>=depth/2-.28||box.max.z<=-depth/2+.28,"keep the interior clear");
          });
          if(!i){if(level===1)originalDraws=draws;else assert.equal(draws,originalDraws);}
        }
      }finally{
        e.root.traverse(m=>{if(m.isInstancedMesh)m.dispose();});
        geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
      }
    }
  }
});

test("M3.4e a person entering behind the armchair takes a short clear aisle around the back",()=>{
 const bounds={minX:0,maxX:4.8,minZ:0,maxZ:4.8};
 const armchair={minX:.76,maxX:1.64,minZ:2.02,maxZ:2.76};
 const sofa={minX:2.9,maxX:4.3,minZ:2.05,maxZ:2.75};
 const from={x:1.2,z:1.2},to={x:1.2,z:2.4+welfareSeat("poltrona",0).approachZ*WELFARE_ASSET_SCALE};
 for(const obstacles of [[armchair],[armchair,sofa]]){
   const route=planSeatApproach(from,to,bounds,obstacles);
   assert.ok(route&&route.length===4);
   assert.ok(route.every(p=>p.x<=2.4));
   assert.ok(route.slice(1).every((p,i)=>idleSegmentClear(route[i],p,bounds,obstacles,[])));
 }
});

import { parkIsland, treeGeometry, treeShade } from "../src/tycoon/art/park.ts";

test("G2a · Blender trees, soft shadows and island remain bounded at both campus sizes",()=>{
  for(const kind of ["canopy","cypress"]){
    const g=treeGeometry(kind);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.toArray().every(v=>v>=-.501));
    assert.ok(g.boundingBox.max.toArray().every(v=>v<=.501));
    assert.equal(g.attributes.color.count,g.attributes.position.count);
    assert.ok(g.index.count>300 && g.index.count<=480*3);
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    g.dispose();
  }
  const shade=treeShade();
  assert.equal(shade.attributes.color.itemSize,4);
  assert.ok(shade.attributes.color.array.includes(0));
  shade.dispose();
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const texture=new THREE.Texture();
    const park=parkIsland(w,d,texture);
    assert.equal(park.children.length,2);
    park.updateMatrixWorld(true);
    const lawn=park.children[0];
    const ray=new THREE.Raycaster();
    for(const p of perimeterLayout(w,d)){
      ray.set(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));
      assert.ok(ray.intersectObject(lawn).length>0,"park must support "+p.part);
    }
    park.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    texture.dispose();
  }
});

test("G2b · booth colors, normals, pedestrian strip and roster of rendered surfaces",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const plan=exteriorSitePlan(w,d);
    const r=createEntrance(plan.entrance);
    const cabin=r.getObjectByName("portineria");
    const {position,color,normal}=cabin.geometry.attributes;
    assert.equal(position.count,1980*3);
    assert.equal(color.count,position.count);
    assert.ok(color.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    for(let i=0;i<normal.count;i++){
      assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-4);
    }
    const bounds=new THREE.Box3().setFromObject(r);
    assert.ok(bounds.min.z>d/2&&bounds.max.z<plan.roadZ-2.7);
    assert.ok(bounds.min.x>=plan.entrance.x-plan.entrance.width/2);
    assert.ok(bounds.max.x<=plan.entrance.x+plan.entrance.width/2);
    assert.ok(bounds.max.y<=2.1);
    const materials=new Set();
    r.traverse(o=>{
      if(!o.isMesh)return;
      if(o.isInstancedMesh)o.dispose();
      o.geometry.dispose();
      materials.add(o.material);
    });
    materials.forEach(m=>m.dispose());
  }
});

test("G1b · key casts across the default view and follows construction without changing direction",()=>{
  const scene=new THREE.Scene();
  const rig=createCampusLighting(scene);
  try{
    const sun=scene.children.find(o=>o.isDirectionalLight&&o.position.y>40);
    for(const x of [-32,21]){
      rig.setRegion({minX:x,maxX:x+8,minZ:-19,maxZ:7});
      const offset=sun.position.clone().sub(sun.target.position);
      assert.deepEqual(offset.toArray(),[26,42,-21]);
    }
  }finally{rig.dispose()}
});

import { pilotStripe } from "../src/tycoon/art/pilotStripe.ts";
import { pilotWindow } from "../src/tycoon/art/pilotWindow.generated.ts";

test("G3a · both pilot window faces have complete materials and fit inside the wall channel",()=>{
  assert.equal(pilotWindow.paint.length,204);
  assert.equal(pilotWindow.index.length,pilotWindow.paint.length*3);
  assert.ok(pilotWindow.paint.every(i=>pilotWindow.palette[i]));
  assert.ok(pilotWindow.index.every(i=>i>=0 && 3*i+2<pilotWindow.xyz.length));
  for(let i=0;i<pilotWindow.xyz.length;i+=3){
    assert.ok(Math.abs(pilotWindow.xyz[i])<=500);
    assert.ok(Math.abs(pilotWindow.xyz[i+1])<=336);
    assert.ok(Math.abs(pilotWindow.xyz[i+2])<=108);
  }
  assert.ok(pilotWindow.xyz.some((v,i)=>i%3===2&&v===108));
  assert.ok(pilotWindow.xyz.some((v,i)=>i%3===2&&v===-108));
});

test("G3a · pilot door clears 1.30 units on each axis from both ends of a resized wall",()=>{
  for(const [w,h,level] of [[3,2,1],[2,3,2],[4,3,3],[6,4,3]])for(const side of SHELL_SIDES){
    const width=w*2.4,depth=h*2.4,horizontal=side==="N"||side==="S";
    const length=horizontal?width:depth;
    const stripe=pilotStripe(width,depth,side);
    const bounds=new THREE.Box3().setFromObject(stripe);
    const gap={N:bounds.min.z+depth/2,S:depth/2-bounds.max.z,E:width/2-bounds.max.x,W:bounds.min.x+width/2};
    assert.ok(gap[side]>.70);
    assert.equal(stripe.geometry.index.count,12);
    stripe.geometry.dispose();stripe.material.dispose();
    for(const offset of [1.2-length/2,length/2-1.2]){
      const e=createRoomEnvelope({width,depth,level,height:1.65+.32*(level-1),roomType:"pilot",door:{side,offset},online:true,windows:true,accent:"#1D9A8B"});
      const wall=e.root.getObjectByName("envelope-"+side);
      const ray=new THREE.Raycaster();
      for(const x of [-.649,0,.649])for(const y of [.04,.18,.52,1,1.42]){
        ray.set(new THREE.Vector3(offset+x,y,.5),new THREE.Vector3(0,0,-1));
        // Wall-local geometry before applying the envelope's world transform.
        for(const child of wall.children)for(const mesh of child.children){
          assert.equal(ray.intersectObject(mesh,false).length,0,side+" opening at "+x+","+y);
        }
      }
      for(let i=0;i<4;i++){
        e.setViewAngle(Math.PI/4+i*Math.PI/2);
        assert.equal(e.root.userData.cutaways.length,2);
        assert.equal(wall.getObjectByName("cutaway").visible,true);
        assert.equal(wall.getObjectByName("upper").visible,!e.root.userData.cutaways.includes(side));
      }
      e.root.traverse(m=>{if(m.isMesh){if(m.isInstancedMesh)m.dispose();m.geometry.dispose();m.material.dispose()}});
    }
  }
});

test("G3b · reachable exits share a pair of aligned bands on every mask",()=>{
  for(let open=0;open<16;open++){
    const pieces=corridorPieces({open,c:0,r:0,reachable:true,doors:0});
    for(const p of pieces){
      const c=Math.abs(Math.cos(p.yaw??0)),s=Math.abs(Math.sin(p.yaw??0));
      assert.ok(p.w>0&&p.h>0&&p.d>0);
      assert.ok(Math.abs(p.x)+(p.w*c+p.d*s)/2<=1.200001);
      assert.ok(Math.abs(p.z)+(p.w*s+p.d*c)/2<=1.200001);
      if(p.y+p.h/2>.17)assert.ok(Math.abs(p.x)-p.w/2>=.74||Math.abs(p.z)-p.d/2>=.74);
    }
    for(const {dc,dr,bit} of CORRIDOR_SIDES)if(bit&open){
      const bands=pieces.filter(p=>p.kind==="marker"&&!p.yaw&&p.y===.166&&
        Math.abs(dc*p.x+dr*p.z+(dc?p.w:p.d)/2-1.2)<1e-6&&
        Math.abs(Math.abs(dr*p.x-dc*p.z)-.86)<1e-6);
      assert.equal(bands.length,2);
      assert.equal(bands[0].color,bands[1].color);
    }
  }
});

test("G3b · distinct department thresholds can share a junction",()=>{
  const nav={corridors:new Set(["1,1"]),reachable:new Set(["1,1"]),doors:new Map([
    ["hq",{inside:{c:0,r:1},outside:{c:1,r:1}}],
    ["lab",{inside:{c:1,r:2},outside:{c:1,r:1}}],
  ])};
  const [tile]=corridorModules(nav,new Map([["hq","#CC7722"],["lab","#228877"]]));
  const doors=corridorPieces(tile).filter(p=>p.kind==="threshold");
  assert.equal(doors.length,2);
  assert.equal(doors.find(p=>p.x<0).color,"#CC7722");
  assert.equal(doors.find(p=>p.z>0).color,"#228877");
});

import { createStarterInterior as hqInterior } from "../src/tycoon/art/starterInteriors.ts";
import { createProductionAsset as hqEquipment } from "../src/tycoon/art/productionAssets.ts";
test("G3c · office keeps the break target, desk envelope and live monitor",()=>{
  const office=hqInterior({kind:"hq",width:4.8,depth:4.8,door:{side:"E",offset:-1.2},occupied:[]});
  const desk=hqEquipment("scrivania");
  try{
    const coffee=office.getObjectByName("aurelia-hq-refreshments");
    assert.ok(coffee?.parent&&!new THREE.Box3().setFromObject(coffee.parent).isEmpty());
    const b=new THREE.Box3().setFromObject(desk.root);
    assert.ok(b.max.x<=.82501&&b.min.x>=-.82501&&b.max.z<=.57001&&b.min.z>=-.57001&&b.max.y<=1.21001);
    const baked=desk.root.children.find(m=>m.material?.vertexColors);
    assert.ok(baked.geometry.attributes.color.count===baked.geometry.attributes.position.count);
    assert.ok(baked.geometry.attributes.position.count/3<=2000);
    desk.pose("working",0);
    const screen=desk.root.children.find(m=>m.material?.emissiveIntensity===.38);
    assert.ok(screen);
    desk.pose("offline",0);
    assert.equal(screen.material.emissiveIntensity,0);
  }finally{
    desk.dispose();
    office.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  }
});

import { roomSignPlan as plaques } from "../src/tycoon/engine/wallPlan.ts";
import { planWallDecor as hangings } from "../src/tycoon/engine/decorPlan.ts";
import { qualityBorder } from "../src/tycoon/art/pilotStripe.ts";
test("G3d · HQ and QC reserve clear mounting space for signs and boards",()=>{
  for(const roomType of ["hq","qc"])for(const side of SHELL_SIDES)for(const level of [1,2,3]){
    const width=roomType==="hq"?4.8:9.6,depth=roomType==="hq"?4.8:7.2;
    const o={roomType,width,depth,level,height:1.65+(level-1)*.32,windows:true,door:{side,offset:1.2},accent:"#4D73B8",online:true,occupied:[]};
    const {root}=createRoomEnvelope(o);
    const props=hangings(o);
    if(roomType==="hq"&&side==="E")assert.ok(props.some(p=>p.kind==="board"&&p.side===(level===1?"N":"W")));
    const ray=new THREE.Raycaster();
    // Raycast the actual wall-local surfaces across each sign and hanging.
    for(const p of [...plaques(width,depth,o.height,side).map(p=>({...p,x:0,height:.18,label:true})),...props]){
      const wall=root.getObjectByName("envelope-"+p.side).getObjectByName("upper");
      for(const fx of [-.49,-.35,-.2,0,.2,.35,.49])for(const fy of [-.49,0,.49]){
        ray.set(new THREE.Vector3(p.x+p.width*fx,p.y+p.height*fy,p.inside*.5),new THREE.Vector3(0,0,-p.inside));
        const hit=ray.intersectObjects(wall.children,false)[0];
        assert.ok(hit&&hit.distance>=.398,roomType+" "+p.side+" "+(p.kind??"label")+" blocked");
      }
    }
    root.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  }
});

test("G3d · QC benches keep active displays and calibrated bounds at every level",()=>{
  for(const id of ["bilancia","hplc"])for(let level=1;level<=STARTER_ASSETS[id].maxLevel;level++){
    const model=createStarterAsset(id,level);
    try{
      const body=model.root.children.find(m=>m.material?.vertexColors);
      assert.ok(body.geometry.attributes.position.count/3<=800);
      const size=new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
      assert.ok(Math.abs(size.x-(id==="bilancia"?1.60:1.65))<1e-5);
      assert.ok(Math.abs(size.z-(id==="bilancia"?1.02:1.03))<1e-5);
      model.pose("working",1);
      assert.ok(model.root.children.some(m=>m.material?.emissiveIntensity>.5));
    }finally{model.dispose()}
  }
  for(const side of SHELL_SIDES){
    const border=qualityBorder(9.6,7.2,side);
    const box=new THREE.Box3().setFromObject(border);
    assert.ok(box.min.y>.16&&box.max.y<.17);
    const gap={N:3.6+box.min.z,S:3.6-box.max.z,E:4.8-box.max.x,W:4.8+box.min.x};
    assert.ok(gap[side]>.50);
    border.geometry.dispose();border.material.dispose();
  }
});

import { createRiviera, ferryPose } from "../src/tycoon/art/riviera.ts";
import { fieldLayout } from "../src/tycoon/art/landscape.ts";

test("Riviera · shore landmarks stay outside the playable footprint and fit a static draw budget",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const {root,ship,cull,advance}=createRiviera(w,d);
    root.updateMatrixWorld(true);
    let draws=0,triangles=0;
    for(const name of ["aurelia-borgo","aurelia-lungolago","aurelia-belvedere","aurelia-faro","aurelia-battello"]){
      assert.ok(root.getObjectByName(name),name);
    }
    root.traverse(m=>{
      assert.ok(!m.userData.type,"scenery cannot be a tile, parcel, or room");
      if(!m.isMesh)return;
      const {attributes:a,index}=m.geometry;
      assert.ok(a.position.count>0);
      assert.equal(a.position.count,a.color.count);
      for(const attr of Object.values(a))assert.ok(attr.array.every(Number.isFinite),m.name);
      if(index)assert.ok(index.array.every(i=>i<a.position.count));
      const b=new THREE.Box3().setFromObject(m);
      assert.ok(b.max.z < -d/2 || b.min.z > d/2 || b.max.x < -w/2 || b.min.x > w/2,m.name);
      draws++;
      triangles+=(index?.count??a.position.count)/3;
    });
    assert.ok(draws<=13 && triangles<37000,JSON.stringify({draws,triangles}));
    const camera=new THREE.OrthographicCamera(-4,4,4,-4,.1,500);
    camera.position.set(78,96,78);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    cull(camera);
    assert.ok(root.children.every(o=>o===ship || !o.visible),"central room close-up culls static districts");
    camera.zoom=.025;camera.updateProjectionMatrix();cull(camera);
    assert.ok(root.children.every(o=>o.visible),"restore the districts after zooming out");
    const start=ship.position.clone();
    advance(0,false);advance(1,true);
    assert.ok(start.equals(ship.position),"pause and reduced motion stop the ferry");
    advance(1,false);
    assert.ok(Math.abs(start.distanceTo(ship.position)-1.72)<.01);
    root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
});

test("Riviera · the entire ferry circuit is continuous and clears pier, coast and rocky islets",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const {root}=createRiviera(w,d);
    const rocks=root.children.filter(o=>["aurelia-scoglio","aurelia-faro"].includes(o.name));
    for(let i=0;i<2000;i++){
      const {length}=ferryPose(w,d,0);
      const t=length*i/2000;
      const {x,z,yaw}=ferryPose(w,d,t),next=ferryPose(w,d,t+.01);
      assert.ok(Math.hypot(next.x-x-Math.sin(yaw)*.01,next.z-z-Math.cos(yaw)*.01)<.00001);
      assert.ok(Math.hypot(Math.max(0,Math.abs(x)-w/2-3),Math.max(0,Math.abs(z)-d/2-3))>40.99);
      for(const rock of rocks){
        assert.ok(Math.hypot(rock.position.x-x,rock.position.z-z)>10);
      }
    }
    root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
});

test("Riviera · meadow patches follow unsold land and keep signs and survey lines clear",()=>{
  const a={x:-14.4,z:0,width:14.4,depth:19.2},b={...a,x:14.4};
  const fields=fieldLayout([a,b]);
  assert.deepEqual(fields,[...fieldLayout([a]),...fieldLayout([b])]);
  assert.deepEqual(fieldLayout([]),[]);
  assert.ok(fields.length>0);
  for(const p of fields){
    const field=p.x<0?a:b;
    assert.ok(Math.abs(p.x-field.x)+p.sx/2<field.width/2-.24);
    assert.ok(Math.abs(p.z-field.z)+p.sz/2<field.depth/2-.24);
    assert.ok(Math.hypot(p.x-field.x,p.z-field.z)>2);
  }
});

import { landscapeVisibility } from "../src/tycoon/art/landscape.ts";

test("Riviera · moving the camera restores the original instances and their matching colors",()=>{
  const root=createLandscape(perimeterLayout(76.8,57.6),"close-up");
  const full=root.children.slice();
  const original=full.map(m=>[m.count,m.instanceMatrix.array.slice(),m.instanceColor.array.slice()]);
  const cull=landscapeVisibility(root);
  const close=root.children.slice(full.length);
  assert.equal(close.length,full.length);
  for(const [i,m] of close.entries()){
    assert.equal(m.geometry,full[i].geometry);
    assert.equal(m.material,full[i].material);
    assert.notEqual(m.instanceMatrix,full[i].instanceMatrix);
    assert.notEqual(m.instanceColor,full[i].instanceColor);
  }
  const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,500);
  function frame(x,z,zoom){
    camera.position.set(x+78,96,z+78);camera.lookAt(x,0,z);camera.zoom=zoom;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    cull(camera);
    return root.children.reduce((sum,m)=>sum+(m.visible?m.count:0),0);
  }
  assert.equal(frame(0,0,1),0);
  assert.ok(frame(-38,-31,1)>0);
  assert.ok(frame(48,20,1)>0);
  const versions=root.children.map(m=>m.instanceMatrix.version);
  frame(48,20,1);
  assert.deepEqual(root.children.map(m=>m.instanceMatrix.version),versions);
  assert.ok(full.every(m=>!m.visible));
  assert.equal(frame(0,0,.045),original.reduce((sum,[n])=>sum+n,0));
  assert.ok(close.every(m=>!m.visible));
  for(const m of close)m.dispose();
  full.forEach((m,i)=>{
    assert.ok(m.visible);
    assert.deepEqual([m.count,m.instanceMatrix.array,m.instanceColor.array],original[i]);
    m.dispose();m.geometry.dispose();m.material.dispose();
  });
});

import { avenuePath, createAvenueMotion, createAvenueSession, gateActivity } from "../src/tycoon/art/avenueMotion.ts";
import { createAvenue } from "../src/tycoon/art/avenue.ts";
import { createRoadDetails } from "../src/tycoon/art/roadDetails.ts";

test("WG6 · van footprint stays on the road through all three roundabouts and both straight decks",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const road=avenuePath(w,d);
    const net=roadLayout(w,d);
    for(let t=0;t<=road.length;t+=.03){
      const {x,z,yaw}=road.sample(t);
      const next=road.sample(t+.01);
      assert.ok(Math.hypot(next.x-x,next.z-z)<=.01001);
      assert.ok((next.x-x)*Math.sin(yaw)+(next.z-z)*Math.cos(yaw)>.0099);
      for(const u of [-.66,.66])for(const v of [-1.36,1.36]){
        const px=x+Math.sin(yaw)*v+Math.cos(yaw)*u,pz=z+Math.cos(yaw)*v-Math.sin(yaw)*u;
        assert.ok(px>net.sw.x-net.sw.rOut&&px<net.se.x+net.se.rOut);
        assert.ok(pz>net.ne.z-net.ne.rOut&&pz<net.se.z+net.se.rOut);
        assert.ok(isOnPavedRoad(w,d,px,pz,0),`(${w}x${d}) corner off road at (${px.toFixed(2)},${pz.toFixed(2)})`);
      }
    }
    const paint=createRoadDetails(w,d);
    assert.equal(paint.children.length,2);
    for(const mesh of paint.children){
      const g=mesh.geometry;
      g.computeVertexNormals();
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        assert.ok(p.getY(i)>-.158&&p.getY(i)<-.14);
        assert.ok(g.attributes.normal.getY(i)>.999);
        assert.ok(Math.abs(x)>=2.9||Math.abs(z-road.roadZ)>=2.49);
        assert.ok(isOnPavedRoad(w,d,x,z,-.02),`(${w}x${d}) paint off road at (${x.toFixed(2)},${z.toFixed(2)})`);
      }
      g.dispose();mesh.material.dispose();
    }
  }
});

test("WG6 · right of way, braking, lane separation and throughput with frequent deliveries",()=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const traffic=createAvenueMotion(w,d);
    let stops=0,waiting=0,prior=traffic.snapshot(),crossings=0;
    for(let i=0;i<60*300;i++){
      if(i%120===0)traffic.request(i/120);
      traffic.advance(1/60);
      const s=traffic.snapshot(),{car,van,pedestrian:p}=s;
      if(p.walking&&!prior.pedestrian.walking)crossings++;
      if(s.service&&!prior.service)stops++;
      if(s.service){
        assert.ok(Math.abs(van.x+7.5)<.001);assert.equal(van.speed,0);
      }
      assert.ok(Math.hypot(car.x-van.x,car.z-van.z)>2.58);
      for(const v of [car,van]){
        if(v.speed===0)assert.equal(v.brake,true,"brake lights must stay on throughout a stop");
        assert.ok(Math.hypot(p.x-v.x,p.z-v.z)>2);
        if(p.walking&&Math.abs(v.z-traffic.road.roadZ)<2)assert.ok(Math.abs(v.x)>4.79);
      }
      if(!car.speed||!van.speed)waiting++;else waiting=0;
      assert.ok(waiting<60*8,"vehicles must move again");
      assert.ok(prior.van.speed-van.speed<.09,"no hard stop at the dock");
      prior=s;
    }
    assert.ok(crossings>20&&stops>=4);
    assert.ok(prior.van.distance>traffic.road.length*4&&prior.car.distance>traffic.road.length*4);
  }
});

test("WG6 · service is tied to successful receipts and shipments, never a timer",()=>{
  assert.equal(gateActivity(3,0,[{receipt:{week:2,issue:null,units:1}},{receipt:{week:3,issue:"full",units:2}}]),false);
  assert.equal(gateActivity(3,0,[{receipt:{week:3,issue:null,units:1}}]),true);
  assert.equal(gateActivity(3,1,[]),true);
  const a=createAvenueMotion(48,38.4),b=createAvenueMotion(48,38.4);
  for(let i=0;i<600;i++)a.advance(1/60);
  for(let i=0;i<100;i++)b.advance(.1);
  assert.deepEqual(a.snapshot(),b.snapshot());
  assert.equal(a.snapshot().lastWeek,-1);assert.equal(a.snapshot().service,false);
  const still=a.snapshot();
  a.advance(0);a.advance(-1);assert.deepEqual(a.snapshot(),still);
});

test("WG6 · service signal, lifting arm, wheel and brake meshes survive a complete dispatch",()=>{
  const entrance=createEntrance(exteriorSitePlan(76.8,57.6).entrance);
  const session=createAvenueSession();
  const view=createAvenue(76.8,57.6,entrance,session);
  const arm=entrance.getObjectByName("aurelia-gate-arm");
  const gs=new Set(),ms=new Set();
  try{
    let calls=0,triangles=0;
    view.root.traverse(m=>{
      if(!m.isMesh)return;
      calls++;
      triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    });
    assert.ok(calls<=26&&triangles<=10500);
    assert.equal(arm.rotation.z,0);
    session.report(3);session.report(4);view.advance(0);
    assert.equal(entrance.userData.service,true);
    view.advance(11);
    assert.equal(view.evidence().service,true);
    assert.ok(arm.rotation.z>1.4);
    view.advance(4);session.report(4);view.advance(0);
    assert.equal(view.evidence().pending,false);
    assert.equal(entrance.userData.service,false);
    assert.equal(arm.rotation.z,0);
    assert.ok(view.evidence().van.x<-7.5);
  }finally{
    for(const group of [view.root,entrance])group.traverse(m=>{
      if(m.isInstancedMesh)m.dispose();
      if(m.isMesh){gs.add(m.geometry);ms.add(m.material);}
    });
    gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
  }
});

test("WG6 · a tab change keeps the trip, loading a game discards it",()=>{
  const session=createAvenueSession();
  const first=session.site(76.8,57.6);
  first.advance(1.3);
  const x=first.snapshot().van.x;
  session.report(5);
  const resumed=session.site(76.8,57.6).snapshot();
  assert.equal(resumed.van.x,x);
  assert.equal(resumed.pending,true);
  session.reset();
  const loaded=session.site(76.8,57.6).snapshot();
  assert.equal(loaded.lastWeek,-1);assert.equal(loaded.pending,false);
  assert.notEqual(loaded.van.x,x);
});
