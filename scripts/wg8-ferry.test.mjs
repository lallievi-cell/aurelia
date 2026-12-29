import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createRiviera, ferryPose } from "../src/tycoon/art/riviera.ts";

const sizes=[[48,38.4],[76.8,57.6]];

function scene(t,w,d){
  const view=createRiviera(w,d);
  t.after(()=>view.root.traverse(m=>{
    if(m.isMesh){m.geometry.dispose();m.material.dispose()}
  }));
  return view;
}

test("WG8 · only the wash bends, and pausing halfway through a turn freezes the whole ship",t=>{
  for(const [w,d] of sizes){
    const {ship,advance}=scene(t,w,d);
    const {geometry:g}=ship, p=g.attributes.position, [bend]=g.morphAttributes.position;
    assert.ok(g.index.count/3<500 && p.count<1024);
    assert.ok(g.morphTargetsRelative && bend.count===p.count);
    assert.equal(ship.children.length,0);
    assert.ok(!Array.isArray(ship.material));
    const versions=[p.version,bend.version];
    let tail=0;
    for(let i=0;i<p.count;i++){
      assert.equal(bend.getY(i),0);
      if(bend.getX(i)!==0 || bend.getZ(i)!==0){
        assert.ok(p.getZ(i)<-2 && bend.getX(i)<0);
        assert.ok(p.getY(i)+ship.position.y>-2.3 && p.getY(i)<0);
        tail=Math.min(tail,p.getZ(i));
      }
    }
    assert.ok(tail<=-9);
    assert.equal(ship.morphTargetInfluences[0],0);
    advance((d+6+5-d*.36)/1.72,false);
    const weight=ship.morphTargetInfluences[0], position=ship.position.clone(), yaw=ship.rotation.y;
    assert.ok(weight>0 && weight<1);
    advance(0,false);
    advance(5,true);
    assert.equal(ship.morphTargetInfluences[0],weight);
    assert.ok(ship.position.equals(position));
    assert.equal(ship.rotation.y,yaw);
    advance(5,false);
    assert.equal(ship.morphTargetInfluences[0],1);
    assert.deepEqual([p.version,bend.version],versions);
  }
});

test("WG8 · the whole moving wake clears the outermost rock faces and their surf",t=>{
  for(const [w,d] of sizes){
    const {root,ship,advance}=scene(t,w,d);
    const a=w/2+3,b=d/2+3;
    const rocks=root.children.filter(m=>m.name==="aurelia-scoglio" || m.name==="aurelia-faro");
    assert.equal(rocks.length,6);
    // At each corner, constrain every inner island to a disk or separate
    // the entire outer island from it by a supporting line. A detached spur
    // can intersect the circuit even when the island's center is far away.
    for(const rock of rocks){
      const {x,z}=rock.position, cx=x-Math.sign(x)*a, cz=z-Math.sign(z)*b;
      const radius=Math.hypot(cx,cz),p=rock.geometry.attributes.position;
      let outer=0,inner=Infinity;
      for(let i=0;i<p.count;i++){
        const u=cx+p.getX(i),v=cz+p.getZ(i);
        outer=Math.max(outer,Math.hypot(u,v));
        inner=Math.min(inner,(u*cx+v*cz)/radius);
      }
      assert.ok(outer<43 || inner>51.5,JSON.stringify({x,z,outer,inner}));
    }
    const step=ferryPose(w,d,0).length/256, vertex=new THREE.Vector3();
    let min=Infinity,max=0;
    for(let j=0;j<256;j++){
      advance(step/1.72,false);
      ship.updateMatrix();
      for(let i=0;i<ship.geometry.attributes.position.count;i++){
        const {x,z}=ship.getVertexPosition(i,vertex).applyMatrix4(ship.matrix);
        const radius=Math.hypot(Math.max(0,Math.abs(x)-a),Math.max(0,Math.abs(z)-b));
        min=Math.min(min,radius);
        max=Math.max(max,radius);
      }
    }
    assert.ok(min>43.4 && max<51,JSON.stringify({min,max}));
  }
});
