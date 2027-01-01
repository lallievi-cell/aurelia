import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { WardAccess } from "../src/tycoon/art/wardAccess.ts";
import { EQUIPMENT_WORLD_SCALE, ROOM_TILE_SIZE } from "../src/tycoon/engine/interiorGeometry.ts";
import { wardCampus } from "./b3-campus.mjs";
import { load } from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {g,station,suite}=wardCampus();
const game=model.tick(g);

function scene(kind,part,turn=0){
  const room=game.rooms.find(r=>r.id===(kind==="vestizione"?suite:station));
  const key=room.id+":"+room.slots.findIndex(slot=>slot.item?.defId===kind);
  const ward=new WardAccess(),assets=[];
  const actor={id:"zz",group:new Group(),rig:{root:new Group(),arms:[{end:new Group()}]}};
  actor.rig.root.userData.pose="working";
  function build(){
    const {asset}=batchEquipment(createProductionAsset(kind));
    assets.push(asset);
    const parent=new Group(),root=asset.root;
    parent.position.set(-11,.16,2);
    parent.add(root);
    root.position.set(1.2,.16,3.6);
    root.rotation.y=-turn*Math.PI/2;
    root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
    asset.pose("working",85.8);
    const moving=root.getObjectByName(part),start=moving.position.clone();
    const length=new Vector3().fromArray(moving.userData.slide.delta).length();
    const value=()=>moving.position.distanceTo(start)/length;
    const sync=(state=game)=>ward.sync(state,new Map([[key,root]]));
    const at=(x,z)=>actor.group.position.copy(root.localToWorld(new Vector3(x,0,z)));
    const hand=(x,y,z)=>actor.rig.arms[0].end.position.copy(root.localToWorld(new Vector3(x,y,z)));
    sync();
    return {asset,at,hand,value,sync};
  }
  return {actor,build,frame:(dt=.5,reduced=false,cast=[actor])=>ward.advance(cast,dt,reduced),dispose:()=>assets.forEach(a=>a.dispose())};
}

test("B3 · a cleared route and the room clock alone cannot operate any access mechanism",()=>{
  for(const [kind,name] of [["armadietti","gown-shutter"],["badge","gown-gate"],["vestizione","vestizione-kit"]]){
    const s=scene(kind,name);
    try{
      const {asset,at,value}=s.build();
      at(0,3);
      for(let i=0;i<110;i++){
        asset.pose("working",85.8+i/24);
        s.frame(1/24);
        assert.equal(value(),0,kind);
      }
    }finally{s.dispose()}
  }
});

test("B3 · only an authorized crossing in the gate lane opens it, at all four rotations",()=>{
  for(let turn=0;turn<4;turn++){
    const s=scene("badge","gown-gate",turn);
    try{
      let {asset,at,value,sync}=s.build();
      at(-.43,0);
      s.frame();
      assert.equal(value(),0);
      at(.218,.24);
      s.frame(.5,false,[{...s.actor,id:"bystander"}]);
      assert.equal(value(),0);
      const queued=structuredClone(game);
      queued.staffMotion.zz.access.phase="queue";
      sync(queued);
      s.frame();
      assert.equal(value(),0);
      sync();
      at(.218,.86);
      s.frame(.016);
      assert.ok(value()>0&&value()<1);
      at(.218,.24);
      s.frame(.016);
      assert.ok(value()>.999);
      ({asset,at,value,sync}=s.build());
      s.frame(0);
      assert.ok(value()>.999);
      at(.218,-.44);
      s.frame();
      assert.ok(value()>.999);
      at(.218,-1.45);
      s.frame(.10);
      assert.ok(value()>0&&value()<1);
      s.frame();
      assert.equal(value(),0);
      at(.218,0);
      s.frame();
      s.frame(.016,true);
      assert.equal(value(),0);
      s.frame();
      asset.pose("offline",99);
      s.frame();
      assert.equal(value(),0);
      asset.pose("working",100);
      sync(model.normalize(structuredClone(game)));
      s.frame();
      assert.equal(value(),0);
    }finally{s.dispose()}
  }
});

test("B3 · locker needs a hand on the pull, kit only presents on the dispensing side",()=>{
  const locker=scene("armadietti","gown-shutter",3),bench=scene("vestizione","vestizione-kit",1);
  try{
    const l=locker.build();
    l.at(-.40,.64);
    l.hand(-.501,.975,.099);
    locker.frame();
    assert.equal(l.value(),0,"cannot take hold of the already raised position");
    locker.actor.rig.root.userData.pose="walking";
    l.hand(-.501,.625,.099);
    locker.frame();
    assert.equal(l.value(),0);
    locker.actor.rig.root.userData.pose="working";
    for(let i=0;i<=12;i++){
      l.hand(-.501,.559+i*.035,.099);
      locker.frame(1/24);
      assert.ok(Math.abs(l.value()-i/12)<1e-6);
    }
    l.hand(-.501,.979,.49);
    locker.frame(.1);
    assert.ok(l.value()>0&&l.value()<1);
    locker.frame();
    assert.equal(l.value(),0);
    const b=bench.build();
    b.at(.488,-.76);
    bench.frame();
    assert.equal(b.value(),0);
    b.at(.488,.76);
    bench.frame();
    assert.ok(b.value()>.999);
    bench.frame(.5,false,[]);
    assert.equal(b.value(),0);
  }finally{locker.dispose();bench.dispose()}
});

test("B3 · the default admission route bypasses the furniture even with the whole room active",()=>{
  const {equipmentPose}=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  const nav=campusNavigation(game),tile=ROOM_TILE_SIZE;
  const route=game.staffMotion.zz.traversed;
  for(const [kind,name] of [["armadietti","gown-shutter"],["badge","gown-gate"],["vestizione","vestizione-kit"]]){
    const s=scene(kind,name);
    try{
      const {asset,sync,value}=s.build();
      const room=game.rooms.find(r=>r.id===(kind==="vestizione"?suite:station));
      const slot=room.slots.findIndex(slot=>slot.item?.defId===kind);
      const pose=equipmentPose(room,slot,nav.doors.get(room.id));
      asset.root.parent.position.set(room.c*tile,0,room.r*tile);
      asset.root.position.set(pose.x,.16,pose.z);
      asset.root.rotation.y=-pose.turn*Math.PI/2;
      sync();
      s.actor.rig.root.userData.pose="walking";
      for(let i=1;i<route.length;i++)for(let f=0;f<=12;f++){
        const a=route[i-1],b=route[i];
        s.actor.group.position.set((.5+a.c+(b.c-a.c)*f/12)*tile,.16,(.5+a.r+(b.r-a.r)*f/12)*tile);
        asset.pose("working",85.8+((i-1)*12+f)/24);
        s.frame(1/24);
        assert.equal(value(),0,kind+" moved during a distant passage");
      }
    }finally{s.dispose()}
  }
});
