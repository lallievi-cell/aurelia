import test from "node:test";
import assert from "node:assert/strict";
import {Box3, Raycaster, Vector3} from "three";
import {createLakesideVillage} from "../src/tycoon/art/lakesideVillage.ts";
import {createLakefront} from "../src/tycoon/art/lakefront.ts";
import {createBelvedere} from "../src/tycoon/art/belvedere.ts";

const ray=new Raycaster(new Vector3(0,20,0),new Vector3(0,-1,0));
// Test the actual opaque triangles in district coordinates. A visual
// intrusion matters even if it is not in the navigation mesh.
function top(group,x,z){
  const origin=group.position;
  ray.ray.origin.set(origin.x+x,20,origin.z+z);
  const hits=ray.intersectObject(group.children[0],false);
  assert.ok(hits.length,`gap in ${group.name} at ${x},${z}`);
  return hits[0].point.y-origin.y;
}
for(const [w,d] of [[48,38.4],[76.8,57.6]]){
  test("G2.8 · clock lane, boathouse, stair landing and terrace clearance on "+w,t=>{
    const village=createLakesideVillage(w,d),pier=createLakefront(w,d),plaza=createBelvedere(w,d);
    let triangles=0;
    for(const group of [village,pier,plaza]){
      group.updateMatrixWorld(true);
      assert.equal(group.children.length,2);
      for(const m of group.children){
        const {geometry,material}=m;
        t.after(()=>{geometry.dispose();material.dispose()});
        assert.ok(!m.castShadow&&!m.userData.type&&!Array.isArray(material));
        assert.equal(geometry.attributes.position.count,geometry.attributes.color.count);
        triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;
        const bounds=new Box3().setFromObject(m);
        assert.ok(bounds.max.z < -d/2 || bounds.min.x > w/2 || bounds.max.x < -w/2);
      }
    }
    assert.ok(triangles<=24000);
    t.diagnostic(triangles+" triangles in six draws");
    // The top of the lantern should remain unique above the full roofline.
    const marker=top(village,-1.38,-2.87);
    assert.ok(marker>12&&marker<12.5);
    for(let i=0;i<101;i++){
      const u=i/100-.5;
      const x=u*(w-6), z=u*(d-4);
      assert.ok(top(village,x,3.65)<.1,"town walk");
      assert.ok(top(village,x,-2.87)<marker || Math.abs(x+1.38)<.18,"roofline");
      for(const lane of [1.32,1.9,2.50]){
        const y=top(pier,lane,z);
        assert.ok(y>=.1&&y<.143,`quay walk ${lane},${z} at ${y}`);
      }
    }
    // A real roof on the boathouse and real steps descending to the jetty.
    assert.ok(top(pier,4.68,0)>3);
    for(let step=0;step<10;step++){
      const y=top(pier,-.19-.38*step,0);
      assert.ok(Math.abs(y-(.105-.1595*(step+1)))<1e-4);
    }
    assert.ok(top(plaza,14.86,15.2)>2.6,"pergola");
    for(let i=0;i<16;i++){
      const p=7.04+.2*i;
      for(const y of [top(plaza,p,12),top(plaza,12,p)])assert.ok(y>-.01&&y<.04,"terrace access");
    }
  });
}
