import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Group,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {campus,workingCampus,ok,office} from "./b8-campus.mjs";
import {guests} from "./b17-guest-fixture.mjs";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomDecor} from "../src/tycoon/art/roomDecor.ts";
import {benchConsole} from "../src/tycoon/art/benchConsole.ts";
import {createInterviewSeat} from "../src/tycoon/art/interviewSeat.ts";
import {GuestVisit} from "../src/tycoon/art/guestVisit.ts";
import {createOfficeGuest} from "../src/tycoon/art/officeGuest.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";
import {idleSegmentClear} from "../src/tycoon/art/staffIdleRoutes.ts";
import {ROOM_TILE_SIZE as TILE,EQUIPMENT_WORLD_SCALE as SCALE,entranceClearance,overlaps} from "../src/tycoon/engine/interiorGeometry.ts";

const {planGuestRoute}=load("src/tycoon/art/guestRoute.ts");
const {planInterviewRoute}=load("src/tycoon/art/interviewRoute.ts");
const {moveEquipment,roomDecorLayout}=load("src/tycoon/model.ts");
const {campusNavigation,doorRoute}=load("src/tycoon/engine/navigation.ts");
const {STEPS_PER_WEEK}=load("src/tycoon/engine/staffMotion.ts");
const {weekDurationMs}=load("src/tycoon/engine/session.ts");
const {equipmentPose}=load("src/tycoon/engine/equipmentPlacement.ts");
const {equipmentFootprint}=load("src/tycoon/engine/equipmentFootprints.ts");
const {stationApproaches,interiorWalkGraph}=load("src/tycoon/engine/interiorCirculation.ts");
const world=(x,z)=>new Vector3(x,.16,z);
const close=(p,q)=>assert.ok(p.distanceTo(q)<1e-6);
const box=o=>{
  const {min,max}=new Box3().setFromObject(o);
  return {minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z};
};

function machine(t,id,{x,z,turn}){
  const {asset}=batchEquipment(createProductionAsset(id));
  t.after(()=>asset.dispose());
  const m=asset.root;
  m.position.copy(world(x,z));m.rotation.y=-turn*Math.PI/2;m.scale.setScalar(SCALE);
  asset.pose("working",0);
  m.updateWorldMatrix(true,true);
  return m;
}

// Construct the actual room in translated coordinates, with visual obstacles
// measured from the equipment, wall console and floor decorations.
function scene(t,game){
  const room=office(game,"hr"),door=campusNavigation(game).doors.get(room.id);
  const {options,bench}=roomDecorLayout(game,room);
  const {width,depth}=options;
  const x=-9.6,z=12,bounds={minX:x,maxX:x+width,minZ:z,maxZ:z+depth};
  const inside=world(x+(door.inside.c-room.c+.5)*TILE,z+(door.inside.r-room.r+.5)*TILE);
  const stations=room.slots.map(({item},i)=>({
    size:equipmentFootprint(item.defId,item.level),pose:equipmentPose(room,i,door),
  }));
  const models=stations.map(({pose},i)=>machine(t,room.slots[i].item.defId,{x:x+pose.x,z:z+pose.z,turn:pose.turn}));
  const blocks=models.map(box),desk=models[0];
  const decor=createRoomDecor(options);
  for(const item of [benchConsole(options,bench,true,stations),...decor.floorProps]){
    if(!item)continue;
    item.position.x+=x+width/2;item.position.z+=z+depth/2;
    item.updateWorldMatrix(true,true);
    blocks.push(box(item));
  }
  const graph=interiorWalkGraph(bounds,blocks.map((bounds,i)=>({id:String(i),bounds})),inside,stationApproaches(blocks[0]));
  const host=[2,1,3].map(i=>stationApproaches(blocks[0])[(i-stations[0].pose.turn+4)%4]).find(p=>graph.route(p));
  assert.ok(host);
  return {desk,inside,bounds,blocks,staff:[host],side:door.side};
}

function check(t,{desk,inside,bounds,blocks,staff,side},expect,game){
  const first=planGuestRoute("colloqui",desk,inside,bounds,blocks,staff,side);
  assert.ok(first?.mount);
  const before=JSON.stringify({first,bounds,blocks,staff});
  const args=[first,desk,bounds,blocks,staff,side];
  const second=planInterviewRoute(...args);
  assert.deepEqual(planInterviewRoute(...args),second);
  assert.equal(JSON.stringify({first,bounds,blocks,staff}),before);
  if(expect===null){assert.equal(second,null);return;}
  assert.equal(second?.seated,expect);
  const {path,wait,waitIndex,chair,angle,stand,mount}=second;
  assert.ok(waitIndex>0&&waitIndex<path.length-1);
  assert.equal(wait,path[waitIndex]);
  assert.ok(Number.isFinite(angle));
  close(inside,path[0]);close(path.at(-1),first.stand);close(stand,first.stand);close(mount,first.mount);
  const seat=desk.localToWorld(new Vector3(0,0,.49)).setY(inside.y);
  const passage=[...first.path,first.mount,seat],people=staff.map(p=>[p]);
  const offset="NS".includes(side)?inside.x-(bounds.maxX+bounds.minX)/2:inside.z-(bounds.maxZ+bounds.minZ)/2;
  const gate=entranceClearance(bounds,side,offset);
  assert.ok(idleSegmentClear(chair??wait,wait,bounds,[...blocks,gate],[...people,passage]));
  const physical=[...blocks];
  if(expect){
    close(wait,chair.clone().add(world(Math.sin(angle)*.58,Math.cos(angle)*.58).setY(0)));
    const mesh=createInterviewSeat(chair,angle);
    t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
    mesh.updateMatrixWorld(true);
    const hull=box(mesh);
    assert.ok([...blocks,gate].every(b=>!overlaps(b,hull)));
    for(let i=1;i<passage.length;i++)assert.ok(idleSegmentClear(passage[i-1],passage[i],bounds,[hull],[]));
    physical.push(hull);
  }else assert.equal(chair,null);
  for(let i=1;i<path.length;i++){
    assert.equal(path[i].y,inside.y);
    const reserved=i<=waitIndex?[...people,[first.mount,seat]]:people;
    assert.ok(idleSegmentClear(path[i-1],path[i],bounds,physical,reserved));
  }
  if(game)checkTiming(game,bounds,desk,staff[0],first,second);
  return second;
}

// Play the same route at 30 rendered frames per second. The first person
// advances before the second, just as in the actual campus.
function checkTiming(game,bounds,desk,point,first,second){
  const hr=office(game,"hr"),worker=game.staff.find(s=>s.roomId===hr.id);
  const host={rig:createStaffRig(worker.role,worker.id,"campus",worker.name),group:new Group()};
  host.group.position.copy(world(point.x,point.z));
  const street=doorRoute(campusNavigation(game),office(game,"hq").id,hr.id).slice(-3)
    .map(({c,r})=>world(bounds.minX+(c-hr.c+.5)*TILE,bounds.minZ+(r-hr.r+.5)*TILE));
  const week=weekDurationMs(1)/1000,steps=STEPS_PER_WEEK/week;
  const separated=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=STAFF_SEPARATION);
  let baseline;
  for(const speed of [1,2,4]){
    const [a,b]=game.candidates.filter(c=>c.shortlist).map((c,i)=>{
      const actor=createOfficeGuest(desk,"interview",c.role,c.id,c.name,c.id);
      return new GuestVisit(hr.id,0,actor,desk,i?second:first,street,[],false,undefined,
        i?"second":"first",i?second:undefined);
    });
    const dt=speed/30,seen=new Set();
    let service;
    for(let frame=0;frame*dt<week;frame++){
      a.update(frame?dt:0,steps,false,host,()=>b.inTransit?[b.crossing]:[],b);
      b.update(frame?dt:0,steps,false,host,()=>a.inTransit?[a.crossing]:[],a);
      if(a.group.visible&&b.group.visible)separated(a.group.position,b.group.position);
      for(const guest of [a,b])if(guest.group.visible)separated(guest.group.position,host.group.position);
      if(b.group.visible)seen.add(b.phase);
      if(b.phase==="service"){
        assert.equal(a.phase,"done");
        service??=frame*dt;
      }
    }
    assert.deepEqual([...seen],["arrive","queue","called","approach","service"]);
    baseline??=service;
    assert.ok(Math.abs(service-baseline)<=dt+1e-6);
  }
}

test("B18 · the real shortlist waits clear of the recruiter and changes seats at 1×, 2× and 4×",t=>{
  const {interview}=guests();
  assert.equal(interview.candidates.filter(c=>c.shortlist).length,2);
  const hr=scene(t,interview),route=check(t,hr,true,interview);
  const {bounds:b}=hr,{chair:p}=route;
  assert.ok(Math.min(p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z)<.60);
});

test("B18 · both applicants can reach each legal B8 table rotation with the actual console and plant",t=>{
  const active=workingCampus(campus()),room=office(active,"hr");
  const pose=equipmentPose(room,0,campusNavigation(active).doors.get(room.id));
  for(let turn=0;turn<4;turn++){
    const game=ok(moveEquipment(active,room.id,0,{...pose,turn}));
    check(t,scene(t,game),true,game);
  }
});

test("B18 · a blocked chair is relocated, never placed over a staff member or a new decoration",t=>{
  const hr=scene(t,guests().interview);
  const {chair}=check(t,hr,true);
  const staffed=check(t,{...hr,staff:[...hr.staff,chair]},true);
  assert.ok(staffed.chair.distanceTo(chair)>.55);
  const prop={minX:chair.x-.25,maxX:chair.x+.25,minZ:chair.z-.24,maxZ:chair.z+.24};
  const decorated=check(t,{...hr,blocks:[...hr.blocks,prop]},true);
  assert.ok(decorated.chair.distanceTo(chair)>.50);
});

test("B18 · one free standing pocket needs no chair, a single-file aisle cannot queue anyone",t=>{
  const desk=machine(t,"colloqui",{x:1,z:1.2,turn:0});
  const room={desk,inside:world(1.2,3.6),side:"S",bounds:{minX:0,maxX:2.4,minZ:0,maxZ:4.8},blocks:[box(desk)],staff:[]};
  check(t,room,false);
  const partition={minX:.17,maxX:.88,minZ:2.01,maxZ:3.01};
  check(t,{...room,blocks:[...room.blocks,partition]},null);
});
