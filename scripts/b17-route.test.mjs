import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Group,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {campus,workingCampus,ok} from "./b8-campus.mjs";
import {office} from "./b13-life-fixture.mjs";
import {guests} from "./b17-guest-fixture.mjs";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {createOfficeGuest} from "../src/tycoon/art/officeGuest.ts";
import {idleSegmentClear} from "../src/tycoon/art/staffIdleRoutes.ts";
import {planTraffic,sampleTraffic} from "../src/tycoon/art/staffTraffic.ts";
import {ROOM_TILE_SIZE as TILE,EQUIPMENT_WORLD_SCALE as SCALE,entranceClearance} from "../src/tycoon/engine/interiorGeometry.ts";

const {planGuestRoute}=load("src/tycoon/art/guestRoute.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {equipmentPose,localRoomBounds}=load("src/tycoon/engine/equipmentPlacement.ts");
const {stationApproaches,interiorWalkGraph}=load("src/tycoon/engine/interiorCirculation.ts");
const world=(x,z)=>new Vector3(x,.16,z);
const close=(p,q)=>assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1e-6);
const inBox=(p,b)=>p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ;

function model(t,id,x=0,z=0,turn=0){
  const {asset}=batchEquipment(hasStarterAsset(id)?createStarterAsset(id):createProductionAsset(id));
  t.after(()=>asset.dispose());
  const desk=asset.root;
  desk.position.set(x,.16,z);
  desk.rotation.y=-turn*Math.PI/2;
  desk.scale.setScalar(SCALE);
  asset.pose("working",0);
  desk.updateWorldMatrix(true,true);
  return desk;
}
function box(desk){
  const {min,max}=new Box3().setFromObject(desk);
  return {minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z};
}

// Independent continuous check of every leg, including the final mount.
// All tests put the station's footprint first in the obstacles list.
function check(id,desk,entrance,bounds,blocks,staff=[],side){
  const route=planGuestRoute(id,desk,entrance,bounds,blocks,staff,side);
  assert.ok(route,id);
  const {path,wait,waitIndex,stand,mount}=route;
  close(path[0],entrance);
  close(path.at(-1),stand);
  const people=staff.map(p=>[p]);
  path.forEach((p,i)=>{
    assert.equal(p.y,entrance.y);
    if(i)assert.ok(idleSegmentClear(path[i-1],p,bounds,blocks,people));
  });
  if(wait){
    assert.ok(waitIndex>0&&waitIndex<path.length-1);
    assert.equal(path[waitIndex],wait);
    assert.ok(wait.distanceTo(entrance)>=.75&&wait.distanceTo(stand)>=.65);
  }else assert.equal(waitIndex,-1);
  if(id==="accettazione"){
    assert.equal(mount,undefined);
    assert.ok(stand.distanceTo(workContactApproach(id,desk))<=.068001);
  }else{
    assert.ok(mount);
    const seat=desk.localToWorld(new Vector3(0,0,.49));
    const local=desk.worldToLocal(mount.clone());
    assert.ok(Math.abs(local.x)>.52&&local.z>.4&&local.z<.55);
    assert.ok(Math.sign(local.x)*desk.worldToLocal(stand.clone()).x>.52);
    assert.ok(idleSegmentClear(stand,mount,bounds,blocks.slice(1),people));
    assert.ok(idleSegmentClear(mount,seat,bounds,blocks.slice(1),people));
  }
  return route;
}

test("B17 · real interviews, partnerships and deliveries have a clear route past the working host",t=>{
  const offices=workingCampus(campus()),{interview,signed,receiving}=guests();
  for(const [g,type,id] of [
    [offices,"hr","colloqui"],[offices,"meeting","tavolo-negoziale"],
    [interview,"hr","colloqui"],[signed,"meeting","tavolo-negoziale"],[receiving,"warehouse","accettazione"],
  ]){
    const room=office(g,type),door=campusNavigation(g).doors.get(room.id),bounds=localRoomBounds(room);
    const point=cell=>world((cell.c-room.c+.5)*TILE,(cell.r-room.r+.5)*TILE);
    const inside=point(door.inside),outside=point(door.outside);
    const machines=room.slots.map(({item},i)=>{
      const {x,z,turn}=equipmentPose(room,i,door);
      return model(t,item.defId,x,z,turn);
    });
    const [desk]=machines.splice(room.slots.findIndex(s=>s.item.defId===id),1);
    const blocks=[box(desk),...machines.map(box)],people=[];
    if(type!=="warehouse"){
      const sides=stationApproaches(blocks[0]);
      const graph=interiorWalkGraph(bounds,blocks.map((bounds,i)=>({id:String(i),bounds})),inside,sides);
      const host=[2,1,3,0].map(i=>sides[i]).find(p=>graph.route(p));
      assert.ok(host);
      people.push(host);
    }
    const route=check(id,desk,inside,bounds,blocks,people,door.side);
    assert.ok(route.wait,id);
    const offset="NS".includes(door.side)?inside.x-bounds.maxX/2:inside.z-bounds.maxZ/2;
    assert.ok(!inBox(route.wait,entranceClearance(bounds,door.side,offset)));
    const trip={id,start:outside,path:[outside,{x:inside.x,z:inside.z,room:room.id}],departure:route.path.slice(1,-1),end:route.stand};
    const plan=planTraffic([trip]).get(id);
    close(sampleTraffic(plan,plan.arrival),inside);
    close(sampleTraffic(plan,plan.duration),route.stand);
    assert.ok(plan.knots.some(k=>Math.hypot(k.x-route.wait.x,k.z-route.wait.z)<1e-6));
  }
});

test("B17 · a real B8 rotation preserves safe steps and the seated body clears the fitted console",t=>{
  const {moveEquipment}=load("src/tycoon/model.ts");
  const active=workingCampus(campus());
  for(const turn of [0,1,2,3])for(const type of ["hr","meeting"]){
    const original=office(active,type);
    const initial=equipmentPose(original,0,campusNavigation(active).doors.get(original.id));
    const rotated=ok(moveEquipment(active,original.id,0,{...initial,turn}));
    const room=office(rotated,type),door=campusNavigation(rotated).doors.get(room.id),bounds=localRoomBounds(room);
    const inside=world((door.inside.c-room.c+.5)*TILE,(door.inside.r-room.r+.5)*TILE);
    const [desk,terminal]=room.slots.map(({item},i)=>{
      const pose=equipmentPose(room,i,door);
      return model(t,item.defId,pose.x,pose.z,pose.turn);
    });
    const hr=type==="hr";
    // Outer bounds measured in the B8 renderer. The north cabinet is
    // shallower when an equipment footprint points towards the wall.
    const cabinet={minX:1.316,maxX:2.716,minZ:.18,maxZ:(hr?.56:.53)-(turn%2)*.09};
    const blocks=[box(desk),box(terminal),cabinet,{minX:6.47251,maxX:6.96749,minZ:.23251,maxZ:.72749}];
    const sides=stationApproaches(blocks[0]);
    const graph=interiorWalkGraph(bounds,blocks.map((bounds,i)=>({id:String(i),bounds})),inside,sides);
    const host=[2,1,3].map(i=>sides[(i-turn+4)%4]).find(p=>graph.route(p));
    assert.ok(host);
    const route=planGuestRoute(room.slots[0].item.defId,desk,inside,bounds,blocks,[host],door.side);
    assert.ok(route?.mount,type+" turn "+turn);
    const {path,mount,stand}=route;
    for(let i=1;i<path.length;i++)assert.ok(idleSegmentClear(path[i-1],path[i],bounds,blocks,[[host]]));
    assert.ok(idleSegmentClear(stand,mount,bounds,blocks.slice(1),[[host]]));
    const person=rotated.candidates.find(c=>c.shortlist);
    const actor=createOfficeGuest(desk,hr?"interview":"meeting",hr?person.role:"commercial",
      hr?person.id:rotated.partnership.clientId,"","test");
    const group=new Group();
    group.rotation.y=desk.rotation.y+Math.PI;
    group.add(actor.rig.root);
    const solid=new Box3(world(cabinet.minX,cabinet.minZ).setY(0),world(cabinet.maxX,cabinet.maxZ).setY(1.02));
    for(let frame=0;frame<=16;frame++){
      actor.serve(group,mount,frame/12,false,frame/16);
      group.updateMatrixWorld(true);
      group.traverseVisible(mesh=>{
        if(mesh.isMesh)assert.ok(!solid.intersectsBox(new Box3().setFromObject(mesh,true)),type+" turn "+turn+" "+mesh.name);
      });
    }
  }
});

test("B17 · each quarter turn works in a translated room, including a chair backed against the wall",t=>{
  for(const id of ["colloqui","tavolo-negoziale","accettazione"]){
    for(let turn=0;turn<4;turn++){
      const group=new Group(),desk=model(t,id,0,0,turn);
      group.position.set(-9,0,11);
      group.add(desk);
      group.updateMatrixWorld(true);
      const front=desk.getWorldDirection(new Vector3()),bounds={minX:-13,maxX:-5,minZ:7,maxZ:15};
      const entrance=desk.localToWorld(new Vector3(3.2,0,0));
      if(id!=="accettazione"){
        if(Math.abs(front.z)>.5)bounds[front.z>0?"maxZ":"minZ"]=11+.99*front.z;
        else bounds[front.x>0?"maxX":"minX"]=-9+.99*front.x;
      }
      const route=check(id,desk,entrance,bounds,[box(desk)]);
      if(route.mount)assert.ok(Math.abs(desk.worldToLocal(route.stand.clone()).x)>1);
    }
  }
});

test("B17 · furniture and a colleague force a detour, a sealed aisle or occupied seat cancels it",t=>{
  const id="colloqui",desk=model(t,id),entrance=world(0,4);
  const bounds={minX:-4,maxX:4,minZ:-3,maxZ:5.2};
  const divider={minX:-2,maxX:1,minZ:1.55,maxZ:2};
  const blocks=[box(desk),divider],people=[world(1.37,1.81)];
  const route=check(id,desk,entrance,bounds,blocks,people);
  assert.ok(route.path.some(p=>p.x>1.91||p.x< -2.27));
  assert.deepEqual(planGuestRoute(id,desk,entrance,bounds,blocks,[...people]),route);
  assert.equal(planGuestRoute(id,desk,entrance,bounds,[blocks[0],{...divider,minX:-4,maxX:4}]),null);
  assert.equal(planGuestRoute(id,desk,entrance,bounds,blocks,[world(0,.4)]),null);
  assert.equal(planGuestRoute(id,desk,entrance,bounds,blocks,[entrance]),null);
});

test("B17 · the courier keeps the original second contact option and skips waiting on very short routes",t=>{
  const id="accettazione",desk=model(t,id),bounds={minX:-4,maxX:4,minZ:-4,maxZ:4};
  const entrance=world(0,1.12),front=workContactApproach(id,desk);
  const extended={...box(desk),maxZ:front.z-.26};
  const route=check(id,desk,entrance,bounds,[extended]);
  assert.equal(route.wait,null);
  close(route.stand,front.clone().add(new Vector3(0,0,.068)));
  assert.equal(planGuestRoute(id,desk,entrance,bounds,[{...extended,maxZ:front.z}]),null);
});
