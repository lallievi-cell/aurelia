import test from "node:test";
import assert from "node:assert/strict";
import {campus,rearrange,office,rooms,ok} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {Box3,Vector3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {planSeatApproach,welfareSeat} from "../src/tycoon/art/staffSeat.ts";
import {EQUIPMENT_WORLD_SCALE,ROOM_TILE_SIZE} from "../src/tycoon/engine/interiorGeometry.ts";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {weekDurationMs}=load("src/tycoon/engine/session.ts");
const playback=load("src/tycoon/engine/staffPlayback.ts");

test("B10 · six stations move, rotate, stay accessible and reset at all three levels",()=>{
  let game=campus(),moves=0;
  for(const level of [1,2,3]){
    if(level>1)for(const type of rooms)game=ok(model.upgradeRoom(game,office(game,type).id));
    for(const turn of [0,1,2,3]){
      const moved=rearrange(game,turn);
      for(const type of rooms){
        const room=office(moved,type);
        const door=campusNavigation(moved).doors.get(room.id);
        assert.equal(room.level,level);
        assert.equal(placement.manualLayoutBlock(moved,room.id),null);
        assert.equal(placement.equipmentCirculationQuote(moved,room.id)?.clear,true);
        for(const [index,slot] of room.slots.entries()){
          if(!slot.item)continue;
          assert.equal(model.gearOn(moved,room.id,index),true);
          const target=placement.equipmentPose(room,index,door);
          assert.equal(target.turn,turn);
          assert.notEqual(target.z,placement.equipmentPose(office(game,type),index,door).z);
          moves++;
        }
        assert.deepEqual(office(ok(model.resetEquipmentLayout(moved,room.id)),type).slots,office(game,type).slots);
      }
    }
  }
  assert.equal(moves,72);
});

test("B10 · paths from the door to each play and service point clear the rendered equipment",()=>{
  const ready=campus();
  for(const g of [ready,...[0,1,2,3].map(turn=>rearrange(ready,turn))]){
    const week=model.tick(g);
    for(const type of ["cafe","arcade"]){
      const room=office(g,type),door=campusNavigation(g).doors.get(room.id);
      const bounds=placement.localRoomBounds(room);
      const start={x:ROOM_TILE_SIZE*(door.inside.c-room.c+.5),z:ROOM_TILE_SIZE*(door.inside.r-room.r+.5)};
      const assets=room.slots.map(({item},i)=>{
        const pose=placement.equipmentPose(room,i,door);
        const {asset}=batchEquipment(createProductionAsset(item.defId));
        asset.root.position.set(pose.x,.16,pose.z);
        asset.root.rotation.y=-pose.turn*Math.PI/2;
        asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
        asset.root.updateMatrixWorld(true);
        return asset;
      });
      try{
        const obstacles=assets.map(({root})=>{
          const b=new Box3().setFromObject(root);
          return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z};
        });
        for(const v of Object.values(week.productionReport.staffLoungeVisits)){
          if(v.roomId!==room.id)continue;
          const kind=room.slots[v.stationIndex].item.defId;
          const s=welfareSeat(kind,v.seat);
          const point=assets[v.stationIndex].root.localToWorld(new Vector3(s.approachX,0,s.approachZ));
          assert.ok(planSeatApproach(start,point,bounds,obstacles),kind+" seat "+v.seat);
        }
      }finally{for(const asset of assets)asset.dispose()}
    }
  }
});

test("B10 · two pairs play while a barista serves a fifth visitor during real round trips",()=>{
  const ready=campus();
  for(const g of [ready,...[0,1,2,3].map(turn=>rearrange(ready,turn))]){
    const week=model.tick(g);
    const visits=week.productionReport.staffLoungeVisits;
    const before=staffPresentation(g),taken=new Set();
    assert.equal(Object.keys(visits).length,5);
    assert.ok(!visits["b10-bar"]&&!visits["b10-guest"]);
    for(const row of staffPresentation(week)){
      const visit=row.loungeVisit;
      if(!visit)continue;
      const room=week.rooms.find(r=>r.id===visit.roomId);
      const kind=room.slots[visit.stationIndex].item.defId;
      if(visit.quick){
        assert.equal(kind,"banco-rapido");
        assert.equal(room.coffeeWeek,week.week);
      }else{
        const partner=visits[visit.partnerId];
        assert.equal(partner.partnerId,row.staffId);
        assert.equal(partner.stationIndex,visit.stationIndex);
        assert.equal(partner.roomId,visit.roomId);
        assert.notEqual(partner.seat,visit.seat);
      }
      taken.add(kind+"/"+visit.seat);
      const old=before.find(p=>p.staffId===row.staffId);
      assert.deepEqual(row.cell,old.cell);
      const stop=row.path[visit.arrivalStep];
      assert.equal(week.tiles[stop.r][stop.c].roomId,visit.roomId);
      const route=playback.syncStaffPlayback(playback.syncStaffPlayback(undefined,old),row);
      const halfway=playback.advanceStaffPlayback(route,weekDurationMs(1)*(visit.travel+visit.rest)/2,true,1);
      assert.deepEqual(playback.activeRestStop(halfway)?.visit,visit);
      assert.equal(playback.advanceStaffPlayback(halfway,1000,false,1),halfway);
      const back=playback.advanceStaffPlayback(halfway,weekDurationMs(1),true,1);
      assert.deepEqual(back.cell,row.cell);
      assert.equal(back.pending.length,0);
      assert.equal(playback.activeRestStop(back),undefined);
      assert.equal(playback.syncStaffPlayback(back,row),back);
    }
    assert.deepEqual(taken,new Set(["cabinato/0","cabinato/1","tavolo-gioco/0","tavolo-gioco/1","banco-rapido/0"]));
  }
});

test("B10 · recovery lasts two weeks and returns the guest to the original QC",()=>{
  const guest=g=>g.staff.find(s=>s.id==="b10-guest");
  const ready=campus(),first=model.tick(ready),second=model.tick(first),back=model.tick(second);
  assert.deepEqual([ready,first,second].map(g=>guest(g).recovery.left),[2,1,0]);
  assert.equal(guest(back).roomId,guest(ready).recovery.home);
  assert.ok(!guest(back).recovery);
  assert.equal(back.staffMotion["b10-guest"].state,"arrived");
  assert.equal(back.recoverySessions,(ready.recoverySessions??0)+1);
});
