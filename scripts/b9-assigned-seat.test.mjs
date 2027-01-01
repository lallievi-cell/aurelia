import test from "node:test";
import assert from "node:assert/strict";
import {Group,Vector3} from "three";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {assignedPath,playAssignedSeat} from "../src/tycoon/art/assignedSeat.ts";

for(const kind of ["lesson","recovery"])test("B9/B10 · "+kind+" follows the aisle both ways, including mid-approach cancellation",()=>{
  const rig=createStaffRig("operator","p3","campus"),group=new Group(),desk=new Group();
  const actor={group,rig,walkCycle:0};
  desk.scale.setScalar(.82);
  const own={minX:-.67,maxX:.67,minZ:-.52,maxZ:kind==="recovery"?.46:.56};
  const bounds={minX:-1.2,maxX:6,minZ:-3.6,maxZ:kind==="recovery"?3.6:1.2};
  const home=new Vector3(.97,0,.74);
  const path=assignedPath("A",kind,-1,home,desk,bounds,[own],own);
  assert.ok(path);
  const blocked={minX:-1.2,maxX:.8,minZ:-1,maxZ:1};
  assert.equal(assignedPath("A",kind,-1,home,desk,bounds,[own,blocked],own),null);
  for(const n of [10,70,200]){
    group.position.copy(home);
    for(const exit of [false,true]){
      for(let f=0;f<n;f++){
        const was=group.position.clone(),blend=rig.root.userData.seatBlend??0;
        playAssignedSeat(actor,path,f/60,1/60,false,exit);
        assert.ok(group.position.distanceTo(was)<.06);
        assert.ok(Math.abs((rig.root.userData.seatBlend??0)-blend)<.06);
      }
      if(!exit&&n===200)assert.equal(rig.root.userData.seatBlend,1);
    }
    assert.ok(group.position.distanceTo(home)<.0001);
  }
  playAssignedSeat(actor,path,0,0,true);
  assert.ok(group.position.distanceTo(path.seat)<.0001);
  assert.equal(rig.root.userData.seatBlend,1);
});
