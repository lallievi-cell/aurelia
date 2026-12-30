import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {campus,rearrange,office} from "./b10-campus.mjs";
import {coffee} from "./b19-fixture.mjs";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomDecor} from "../src/tycoon/art/roomDecor.ts";
import {createCafeTable} from "../src/tycoon/art/cafeTable.ts";
import {idleSegmentClear,idleRouteLength} from "../src/tycoon/art/staffIdleRoutes.ts";
import {ROOM_TILE_SIZE as TILE,EQUIPMENT_WORLD_SCALE as SCALE,entranceClearance,overlaps} from "../src/tycoon/engine/interiorGeometry.ts";

const {planCafeRoute}=load("src/tycoon/art/cafeRoute.ts");
const {roomDecorLayout}=load("src/tycoon/model.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {equipmentPose}=load("src/tycoon/engine/equipmentPlacement.ts");
const {stationApproaches,interiorWalkGraph}=load("src/tycoon/engine/interiorCirculation.ts");
const point=(x,z)=>new Vector3(x,.16,z);
const box=o=>{
  const {min,max}=new Box3().setFromObject(o);
  return {minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z};
};

function scene(t,game,x=0,z=0){
  const room=office(game,"cafe"),door=campusNavigation(game).doors.get(room.id);
  const {options}=roomDecorLayout(game,room),{width,depth}=options;
  const bounds={minX:x,maxX:x+width,minZ:z,maxZ:z+depth};
  const inside=point(x+(door.inside.c-room.c+.5)*TILE,z+(door.inside.r-room.r+.5)*TILE);
  const [espresso,counter]=room.slots.map(({item},i)=>{
    const pose=equipmentPose(room,i,door);
    const {asset}=batchEquipment(createProductionAsset(item.defId));
    t.after(()=>asset.dispose());
    const m=asset.root;
    m.position.copy(point(x+pose.x,z+pose.z));m.rotation.y=-pose.turn*Math.PI/2;m.scale.setScalar(SCALE);
    asset.pose("working",0);
    m.updateWorldMatrix(true,true);
    return m;
  });
  const machine=box(espresso),front=espresso.localToWorld(new Vector3(0,0,.83));
  const trim=espresso.localToWorld(new Vector3(0,0,.445));
  if(Math.cos(espresso.rotation.y)>.5)machine.maxZ=trim.z;
  else if(Math.cos(espresso.rotation.y)<-.5)machine.minZ=trim.z;
  else if(Math.sin(espresso.rotation.y)>.5)machine.maxX=trim.x;
  else machine.minX=trim.x;
  const blocks=[machine,box(counter)];
  for(const item of createRoomDecor(options).floorProps){
    item.position.x+=x+width/2;item.position.z+=z+depth/2;
    item.updateWorldMatrix(true,true);
    blocks.push(box(item));
  }
  const opts=[front,...stationApproaches(machine)];
  const graph=interiorWalkGraph(bounds,blocks.map((bounds,i)=>({id:String(i),bounds})),inside,opts);
  const home=opts.find(p=>graph.route(p));
  assert.ok(home);
  return [inside,point(home.x,home.z),counter,bounds,blocks,[],door.side,inside];
}

function inspect(t,args,{exchange=true,seated=true}={}){
  const [start,home,,room,blocks,people,side,door]=args;
  const before=JSON.stringify([start,home,blocks,people,door]);
  const r=planCafeRoute(...args);
  assert.ok(r);
  assert.deepEqual(planCafeRoute(...args),r);
  assert.equal(JSON.stringify([start,home,blocks,people,door]),before);
  assert.equal(r.exchange,exchange);
  assert.equal(!!r.chair,seated);
  assert.equal(!!r.table,seated);
  const close=(a,b)=>assert.ok(a.distanceTo(b)<1e-6);
  close(r.entry[0],start);close(r.entry.at(-1),r.order);
  close(r.service[0],home);close(r.service.at(-1),r.hand);
  close(r.onward[0],r.order);close(r.onward.at(-1),r.exit[0]);close(r.exit.at(-1),start);
  assert.ok(Number.isFinite(r.angle));
  const offset="NS".includes(side)?door.x-(room.minX+room.maxX)/2:door.z-(room.minZ+room.maxZ)/2;
  const gate=entranceClearance(room,side,offset);
  const others=people.map(p=>[p]);
  if(exchange){
    assert.ok(Math.abs(r.order.distanceTo(r.hand)-.70)<1e-6);
    assert.ok(idleSegmentClear(r.order,r.hand,room,[...blocks,gate],others));
  }else assert.equal(idleRouteLength(r.service),0);
  assert.ok(idleSegmentClear(r.order,r.order,room,[gate],others));
  if(r.wait){
    assert.equal(r.wait,r.entry[r.waitIndex]);
    assert.ok(idleSegmentClear(r.wait,r.wait,room,[gate],others));
  }else assert.equal(r.waitIndex,-1);
  const floor=[...blocks],furniture=createCafeTable(r);
  if(seated){
    furniture.updateMatrixWorld(true);
    assert.equal(furniture.children.length,1);
    const mesh=furniture.children[0],hull=box(furniture);
    t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
    assert.ok(mesh.isMesh&&mesh.geometry.index.count/3<2500);
    assert.ok([...blocks,gate].every(b=>!overlaps(b,hull)));
    close(furniture.localToWorld(new Vector3(0,0,.54)),r.table);
    close(furniture.position,r.chair);
    const local=furniture.worldToLocal(r.exit[0].clone());
    assert.ok(Math.abs(Math.abs(local.x)-.6)<1e-6&&Math.abs(local.z)<1e-6);
    assert.ok(idleSegmentClear(r.exit[0],r.chair,room,[...blocks,gate],[...others,r.service]));
    // Measure both authored contact heights from actual vertices and
    // verify that either hand can set down the whole cup base on the top.
    const positions=mesh.geometry.attributes.position;
    let cushion=0,rim=0;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      if(z>.01&&z<.18)cushion=Math.max(cushion,y);
      if(Math.abs(y-.51)<1e-5)rim=Math.max(rim,Math.hypot(x,z-.54));
    }
    assert.ok(Math.abs(cushion-.231)<1e-6);
    assert.ok(rim>Math.hypot(.078,.54-.33)+.043);
    floor.push(hull);
  }else{
    assert.equal(furniture.children.length,0);
    assert.equal(idleRouteLength(r.onward),0);
  }
  // Check continuous path sweeps independently of the visitor clock. Even
  // with an early return the barista cannot cut across the customer's feet.
  for(const path of [r.entry,r.onward,r.exit,r.service]){
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[i+1]??a;
      const serving=path===r.service;
      assert.equal(a.y,start.y);
      assert.ok(idleSegmentClear(a,b,room,serving?[...floor,gate]:floor,serving?others:[...others,r.service]));
    }
  }
  return r;
}

test("B19 · real short break has a reachable handover, a bistro seat and a clear way back",t=>{
  const {serving}=coffee();
  const args=scene(t,serving,-13.2,9.6);
  const r=inspect(t,args);
  const counter=args[2],order=counter.worldToLocal(r.order.clone());
  assert.ok(Math.abs(order.x+.23)<1e-6&&Math.abs(order.z-1.08)<1e-6);
  assert.ok(idleRouteLength(r.service)>.5);
});

test("B19 · compact automatic and manually rotated cafes preserve both simultaneous walking lanes",t=>{
  const base=campus();
  for(const game of [base,...[0,1,2,3].map(turn=>rearrange(base,turn))])inspect(t,scene(t,game));
});

test("B19 · an unassigned guest starts away from the door, an occupied chair position is skipped",t=>{
  const args=scene(t,coffee().pair);
  args[0]=point(5.61,.58);
  const route=inspect(t,args);
  args[5]=[route.chair];
  const changed=inspect(t,args);
  assert.ok(changed.chair.distanceTo(route.chair)>.55);
});

test("B19 · keep a standing pickup in cramped rooms and reject a sealed entrance",t=>{
  const args=scene(t,campus()),blocks=args[4];
  const cabinet={minX:1.75,maxX:2.79,minZ:.16,maxZ:.62};
  const booth={minX:.16,maxX:2.11,minZ:2.05,maxZ:4.64};
  args[4]=[...blocks,cabinet,booth];
  inspect(t,args,{seated:false});
  const screen={minX:.16,maxX:4.64,minZ:2.5,maxZ:2.66};
  args[4]=[...blocks,cabinet,screen];
  inspect(t,args,{seated:false,exchange:false});
  args[4]=[...blocks,{minX:1.03,maxX:1.37,minZ:.99,maxZ:1.42}];
  assert.equal(planCafeRoute(...args),null);
});
