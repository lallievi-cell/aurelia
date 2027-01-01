import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Vector3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";

const manual=[
  ["archivio-stab","archive-drawer",[-.351,.797,.207]],
  ["armadio-ricambi","spares-drawer",[0,1.077,.095]],
  ["dossier","dossier-drawer",[.304,.607,.327]],
  ["pharmacy","pharmacy-drawer",[0,0,0]],
  ["tmf","tmf-drawer",[0,.706,.201]],
  ["freezer-campioni","snow-lid",[0,1.236,.237]],
  ["colloqui","interview-card",[.555,.893,0]],
  ["tavolo-negoziale","negotiation-pen",[.469,.806,-.178]],
];

test("Manual objects stay at rest without a hand, with full travel still inside the placement margin",()=>{
  for(const [id,pivot,rest] of manual)for(const [level,foot] of EQUIPMENT_FOOTPRINTS[id].entries()){
    const {asset}=batchEquipment(createProductionAsset(id,level+1));
    try{
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const part=asset.root.getObjectByName(pivot);
      assert.deepEqual(part.position.toArray(),rest,pivot);
      part.updateMatrix();
      const parked=part.matrix.clone();
      for(const state of ["working","idle","working","offline","working"]){
        for(const t of [0,.45,1.07,2.38,15.72,425.7]){
          asset.pose(state,t);
          part.updateMatrix();
          assert.ok(parked.equals(part.matrix),pivot+" "+state+" "+t);
          assert.equal(asset.root.getObjectByName(id+"-"+state).visible,true);
        }
      }
      if(pivot==="negotiation-pen")continue;
      // Sweep the guide explicitly. It reserves safe travel for future hand
      // gestures even though the room clock must never operate the handle.
      const {origin,delta}=part.userData.slide;
      assert.deepEqual(origin,rest);
      const travel=new Vector3().fromArray(delta);
      assert.ok(travel.length()>.1);
      for(let f=0;f<=24;f++){
        part.position.fromArray(origin).addScaledVector(travel,f/24);
        asset.root.updateMatrixWorld(true);
        const box=new Box3().setFromObject(part);
        assert.ok(Math.max(-box.min.x,box.max.x)+.025<=foot.width/2,pivot+" width");
        assert.ok(Math.max(-box.min.z,box.max.z)+.025<=foot.depth/2,pivot+" depth");
        assert.ok(box.max.y+.025<=foot.height,pivot+" height");
      }
    }finally{asset.dispose();}
  }
});
