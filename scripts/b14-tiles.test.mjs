import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import {campusTiles,tileAt} from "../src/tycoon/art/campusTiles.ts";
import {visibleRoomHit} from "../src/tycoon/art/roomReadability.ts";
import {CAMERA_RISE,cameraOffset} from "../src/tycoon/art/cameraMath.ts";

const side=2.4;
const geometry=new T.BoxGeometry(.992*side,.22,.992*side);
const paint=new T.MeshStandardMaterial(),paving=new T.MeshStandardMaterial(),grass=new T.MeshStandardMaterial();
const cells=Array.from({length:32*24},(_,i)=>{
  const c=i%32,r=Math.floor(i/32);
  return {c,r,x:(c-15.5)*side,z:(r-11.5)*side,material:(r+c)%6===0?grass:paving};
});
const sample=(batches,x,z,turn)=>{
  const offset=cameraOffset(Math.PI/4+turn*Math.PI/2);
  const direction=new T.Vector3(-offset.x,-CAMERA_RISE,-offset.z).normalize();
  const origin=new T.Vector3(x,0,z).addScaledVector(direction,-30);
  const hit=new T.Raycaster(origin,direction).intersectObjects(batches,false)[0];
  assert.ok(hit);
  assert.equal(visibleRoomHit(hit.object),hit.object);
  return hit;
};

test("B14 · all 768 floor cells retain their exact pick coordinates after batching, in four views",()=>{
  const batches=campusTiles(geometry,cells);
  assert.equal(batches.length,24);
  for(const b of batches){
    assert.ok(b.count<=64&&b.receiveShadow);
    assert.equal(b.geometry,geometry);
    assert.equal(b.count,b.cells.length);
  }
  for(const {c,r,x,z,material} of cells){
    for(let view=0;view<4;view++){
      const hit=sample(batches,x,z,view);
      assert.equal(hit.object.material,material);
      assert.deepEqual(tileAt(hit),{c,r});
      assert.ok(Math.abs(hit.point.y)<.00001);
    }
  }
});

test("B14 · one highlighted slab leaves siblings and the raycast surface unchanged",()=>{
  const initial=cells.filter(s=>s.c<8&&s.r<8);
  const first=campusTiles(geometry,initial);
  const {c,r,x,z}=initial[0];
  const hit=sample(first,x,z,0);
  assert.equal(hit.instanceId,0);
  const version=hit.object.instanceMatrix.version;
  const light=hit.object.highlight({c,r},paint);
  assert.equal(light.material,paint);
  assert.ok(Math.hypot(light.position.x-x,light.position.z-z)<.00001);
  assert.equal(hit.object.material,grass);
  assert.equal(version,hit.object.instanceMatrix.version);
  assert.deepEqual(tileAt(sample(first,x,z,1)),{c,r});
  assert.equal(hit.object.highlight({c:9,r:0},paint),null);
  for(const untagged of [{object:new T.Mesh()},{object:hit.object},{object:hit.object,instanceId:-1}])
    assert.equal(tileAt(untagged),undefined);
  const expanded=campusTiles(geometry,cells.toReversed());
  assert.deepEqual(tileAt(sample(expanded,x,z,2)),{c,r});
  assert.equal(campusTiles(geometry,[]).length,0);
});
