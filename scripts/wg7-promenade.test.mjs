import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createCampusPromenade} from "../src/tycoon/art/campusPromenade.ts";
import {exteriorSitePlan} from "../src/tycoon/art/exteriorArchitecture.ts";

for(const [w,d] of [[48,38.4],[76.8,57.6]]){
  test(`WG7 · promenade clearances, joints and cost at ${w} × ${d}`,()=>{
    const X=w/2,Z=d/2;
    const site=exteriorSitePlan(w,d);
    const root=createCampusPromenade(w,d);
    assert.equal(root.children.length,1);
    const mesh=root.children[0],geometry=mesh.geometry;
    try{
      assert.ok(mesh.receiveShadow&&!mesh.castShadow);
      assert.ok(geometry.index.count/3<2000);
      assert.equal(geometry.groups.length,0);
      const points=geometry.attributes.position;
      assert.equal(geometry.attributes.color.count,points.count);
      for(let i=0;i<points.count;i++){
        const x=points.getX(i),z=points.getZ(i),y=points.getY(i);
        assert.ok(y>=-.321&&y<=.021);
        assert.ok(Math.abs(x)>=X-.00001||Math.abs(z)>=Z-.00001,"clear of lots");
        assert.ok(x<=X+1.501&&z<=Z+1.501,"outside both lanes");
        assert.ok(geometry.attributes.normal.getY(i)>=0,"no inverted paving");
        for(const box of [site.entrance,site.utilities]){
          assert.ok(Math.abs(x-box.x)>=box.width/2-.08||Math.abs(z-box.z)>=box.depth/2-.08);
        }
      }
      const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
      const height=(x,z)=>{
        ray.ray.origin.set(x,1,z);
        return ray.intersectObject(mesh)[0]?.point.y;
      };
      // Test actual triangles, including gaps which a simple bounds check misses.
      for(let x=-X;x<=X;x+=.29){
        assert.ok(Math.abs(height(x,-Z-.53))<.021,"north path");
        if(Math.abs(x-site.entrance.x)>site.entrance.width/2){
          assert.ok(Math.abs(height(x,Z+.53))<.021,"south path");
        }
      }
      for(let z=-Z;z<=Z;z+=.29){
        for(const s of [-1,1])assert.ok(Math.abs(height(s*(X+.53),z))<.021,"side path");
      }
      assert.equal(height(0,Z+1.1),undefined,"reserve crossing ramp");
      assert.equal(height(site.entrance.x,Z+.55),undefined,"reserve gate");
      assert.ok(Math.abs(height(.15,Z+.749)-.012)<.001,"flush at the visitor's landing");
      assert.ok(Math.abs(height(.15,-Z-4.179)+.185)<.01,"village stair landing");
      for(const query of [t=>height(3.24,-Z-t),t=>height(-X-t,-Z+2.06),t=>height(.15,-Z-t)]){
        let last=query(.01);
        for(let t=.02;t<1.65;t+=.01){
          const y=query(t);
          assert.ok(Math.abs(y-last)<.015,"no step at join");
          last=y;
        }
      }
    }finally{
      geometry.dispose();
      mesh.material.dispose();
    }
  });
}
