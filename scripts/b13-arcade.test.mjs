import test from "node:test";
import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { updateArcadeView } from "../src/tycoon/art/arcadeAssets.ts";
import { arcadeBody } from "../src/tycoon/art/arcade.generated.ts";
import { welfareSeat, WELFARE_ASSET_SCALE } from "../src/tycoon/art/staffSeat.ts";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";

function fixture(turn,run){
  const {asset,stats}=batchEquipment(createProductionAsset("cabinato"));
  const {root}=asset;
  const room=new Group();
  room.position.set(-2,.13,4);
  room.add(root);
  root.position.set(.66,.035,-1.23);
  root.scale.setScalar(WELFARE_ASSET_SCALE);
  root.rotation.y=-turn*Math.PI/2;
  const world=(x,y,z)=>root.localToWorld(new Vector3(x,y,z));
  const players=[0,1].map(i=>{
    const seat=welfareSeat("cabinato",i);
    return world(seat.x,seat.y,seat.z);
  });
  const body=root.getObjectByName("arcade-body");
  const frame=(angle,targets)=>{
    const changed=updateArcadeView(root,angle,targets);
    room.updateMatrixWorld(true);
    return changed;
  };
  try{run({asset,root,world,players,body,frame,stats})}
  finally{asset.dispose()}
}

test("B13 · real camera rays reach faces and controls through each occupied rear cutaway",()=>{
  for(let turn=0;turn<4;turn++)fixture(turn,({asset,root,world,players,body,frame})=>{
    asset.pose("working",.71);
    for(const side of [-1,0,1]){
      const angle=root.rotation.y+Math.PI+side*Math.PI/4;
      const {x,y,z}=cameraOffset(angle);
      const direction=new Vector3(x,y,z).normalize();
      const blocked=p=>new Raycaster(p,direction).intersectObject(body,false).length>0;
      const faces=[-.34,.34].map(x=>world(x,1.235,.595));
      frame(angle,[]);
      assert.ok(faces.some(blocked),"upright monitor should obstruct the rear view");
      for(const targets of [players,players.slice(0,1),players.slice(1)]){
        assert.ok(frame(angle,targets),"request a shadow refresh exactly once");
        assert.equal(frame(angle,targets),false);
        assert.equal(faces.some(blocked),false);
        for(const key of ["stick-cyan","stick-coral","button-cyan","button-coral"]){
          const handle=root.getObjectByName(key).position;
          assert.equal(blocked(world(handle.x,handle.y+.05,handle.z)),false,key);
        }
        assert.ok(frame(angle,[]));
        assert.equal(frame(angle,[]),false);
      }
    }
  });
});

test("B13 · the original head stays in front views, unoccupied rooms and passing traffic",()=>{
  fixture(1,({root,frame,world,players,body})=>{
    const front=root.rotation.y,rear=front+Math.PI;
    const upright={start:0,count:arcadeBody.index.length};
    for(const angle of [front-Math.PI/4,front,front+Math.PI/4]){
      assert.equal(frame(angle,players),false);
      assert.deepEqual(body.geometry.drawRange,upright);
    }
    const passers=[world(.34,0,1.15),world(0,0,.74),world(-.34,0,-.74),world(.68,0,.74)];
    assert.equal(frame(rear,passers),false);
    assert.ok(frame(rear,players));
    // Stay on the same side of the threshold while the camera turns.
    assert.equal(frame(front+Math.PI/2+.1,players),false);
    assert.ok(frame(front,players));
    assert.deepEqual(body.geometry.drawRange,upright);
    assert.equal(frame(front+Math.PI/2+.1,players),false);
    assert.ok(frame(rear,players));
    assert.ok(frame(rear,passers));
    assert.deepEqual(body.geometry.drawRange,upright);
  });
});

test("B13 · one opaque draw and one shadow silhouette keep the relay clock and all seven tracks",()=>{
  fixture(0,({asset,root,frame,players,body,stats})=>{
    const tracks=root.children.filter(g=>g.userData.slide);
    assert.equal(tracks.length,7);
    const geometry=body.geometry,material=body.material;
    const baseline=geometry.drawRange.count;
    const resources=root.children.slice();
    assert.equal(material.transparent,false);
    assert.ok(body.castShadow&&body.receiveShadow);
    assert.ok(stats.drawParts<=16);
    const snapshot=()=>tracks.map(g=>g.position.toArray());
    asset.pose("working",.47);
    const pose=snapshot();
    frame(Math.PI,players);
    assert.deepEqual(snapshot(),pose);
    assert.ok(geometry.drawRange.count<baseline);
    assert.equal(geometry.drawRange.count+geometry.drawRange.start,geometry.attributes.position.count);
    asset.pose("working",1.3);
    const moved=snapshot();
    assert.notDeepEqual(moved,pose);
    for(const key of ["pilot-cyan","pilot-coral","arcade-parcel"]){
      const sprite=root.getObjectByName(key).children[0];
      const p=root.worldToLocal(sprite.getWorldPosition(new Vector3()));
      assert.ok(Math.abs(p.y-1.106)<1e-6&&Math.abs(p.z+.131)<1e-6);
    }
    for(const state of ["idle","offline"]){
      asset.pose(state,3.8);
      assert.deepEqual(snapshot(),moved);
    }
    frame(0,players);
    assert.deepEqual(snapshot(),moved);
    assert.equal(body.geometry,geometry);
    assert.equal(body.material,material);
    assert.equal(geometry.drawRange.count,baseline);
    assert.deepEqual(root.children,resources);
  });
});
