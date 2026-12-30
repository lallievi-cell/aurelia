import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createShoreLife,dinghyCourse} from "../src/tycoon/art/shoreLife.ts";
import {promenadePose} from "../src/tycoon/art/shoreWalkers.ts";
import {createRiviera} from "../src/tycoon/art/riviera.ts";
import {createLake} from "../src/tycoon/art/lakeWater.ts";
import {cameraOffset,shoreView} from "../src/tycoon/art/cameraMath.ts";

function dispose(root){
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(o.isInstancedMesh)o.dispose();
    o.geometry.dispose();
    o.material.dispose();
  });
}
function camera(span){
  const c=new T.OrthographicCamera(-span,span,span,-span,.1,500);
  c.position.set(80,96,80);c.lookAt(0,0,0);c.updateMatrixWorld();
  return c;
}
for(const [w,d] of [[48,38.4],[76.8,57.6]]){
  test("G2.8 · sailboats clear the landing, island and ferry wash, including both turns · "+w,t=>{
    const life=createShoreLife(w,d),wide=camera(180);
    t.after(()=>dispose(life.root));
    const pt=new T.Vector3();
    for(let i=0;i<2;i++){
      const boat=life.boats[i],port=i===0;
      const path=seconds=>dinghyCourse(w,d,port,seconds);
      const {period}=path(0),speed=port?1.48:1.75;
      const p=boat.geometry.getAttribute("position");
      let lo=Infinity,hi=-Infinity;
      const atStart=boat.position.clone();
      for(let j=0;j<480;j++){
        const s=j*period/480,a=path(s),b=path(s+.001);
        assert.ok(Math.hypot(b.x-a.x-.001*speed*Math.sin(a.yaw),
          b.z-a.z-.001*speed*Math.cos(a.yaw))<.000001);
        assert.ok(Math.abs(a.z)<d*.5+1);
        life.advance(period/480,false);life.prepare(wide);boat.updateMatrix();
        for(let k=0;k<p.count;k++){
          pt.fromBufferAttribute(p,k).applyMatrix4(boat.matrix);
          const distance=Math.abs(pt.x)-w/2;
          lo=Math.min(lo,distance);hi=Math.max(hi,distance);
          if(port&&Math.abs(pt.z)<d*.32+2)assert.ok(distance>35,"west moorings");
        }
      }
      // The WG8 ferry's innermost wake is 43.4 beyond the 3-unit margin.
      assert.ok(hi<46.4&&lo>(port?34:26.4),[lo,hi].join(" "));
      assert.ok(Math.hypot(atStart.x-boat.position.x,atStart.z-boat.position.z)<1e-8);
      t.diagnostic(boat.name+" range "+lo.toFixed(2)+" to "+hi.toFixed(2));
    }
  });

  test("G2.8 · walking loop turns on the quay and returns in the other lane · "+w,()=>{
    const loop=promenadePose(d,0);
    for(let i=0;i<=700;i++){
      const s=loop.length*i/700;
      const p=promenadePose(d,s),q=promenadePose(d,s+.0001);
      assert.ok(p.x-.265>=1.32&&p.x+.265<=2.51);
      assert.ok(Math.abs(p.z)<d/2-3.5);
      assert.ok(Math.hypot(q.x-p.x-.0001*Math.sin(p.yaw),q.z-p.z-.0001*Math.cos(p.yaw))<2e-8);
      const other=promenadePose(d,s+loop.length/2+3.1);
      assert.ok(Math.hypot(other.x-p.x,other.z-p.z)>.62);
    }
  });

  test("G2.8 · the cliff clears all thirteen treads from the lighthouse down to its landing · "+w,t=>{
    const {root}=createRiviera(w,d);
    t.after(()=>dispose(root));
    root.updateMatrixWorld(true);
    const beacon=root.getObjectByName("aurelia-faro"),down=new T.Vector3(0,-1,0);
    for(const x of [-.48,0,.48])for(let i=0;i<13;i++){
      const origin=new T.Vector3(x,9,3.69+2.32*i/12).add(beacon.position);
      const tread=new T.Raycaster(origin,down).intersectObject(beacon)[0];
      assert.ok(tread);
      assert.ok(Math.abs((tread.point.y-beacon.position.y)-(2.902-.177*i))<1e-5);
    }
  });

  test("G2.8 · rotating mill, walkers and sailing reflections freeze together and restore after culling · "+w,t=>{
    const r=createRiviera(w,d),life=createShoreLife(w,d);
    const lake=createLake(w,d,r.root,r.ship,life.boats),wide=camera(180),close=camera(3);
    t.after(()=>[r.root,life.root,lake.root].forEach(dispose));
    function step(seconds,reduce,c=wide,tier="balanced"){
      for(const group of [r,life,lake])group.advance(seconds,reduce);
      r.cull(c);life.prepare(c);lake.prepare(c,tier);
    }
    const walkers=life.root.getObjectByName("aurelia-passeggiata");
    const birds=life.root.getObjectByName("aurelia-gabbiani");
    const mirror=lake.root.getObjectByName("aurelia-riflessi");
    const rotor=r.mill.geometry.userData.rotorStart;
    const pos=new T.Vector3();
    const p0=r.mill.getVertexPosition(rotor+2,pos).clone();
    assert.ok(rotor>0);
    const snapshot=()=>[...r.mill.morphTargetInfluences,...life.boats.flatMap(o=>o.position.toArray()),
      ...birds.position.toArray(),...birds.morphTargetInfluences,walkers.instanceMatrix.version];
    step(0,false);
    const start=snapshot();
    step(2,true);step(0,false);
    assert.deepEqual(snapshot(),start);
    step(1.7,false);
    assert.notDeepEqual(snapshot(),start);
    assert.ok(r.mill.getVertexPosition(rotor+2,pos).distanceTo(p0)>.55);
    const old=snapshot();
    step(.25,false,close);
    assert.ok(life.root.children.every(o=>!o.visible));
    assert.deepEqual(old.slice(2),snapshot().slice(2));
    step(0,false,wide);
    assert.ok(life.root.children.every(o=>o.visible));
    assert.ok(snapshot().at(-1)>old.at(-1));
    for(let i=0;i<life.boats.length;i++){
      assert.ok(mirror.material.uniforms.sailMatrices.value[i].equals(life.boats[i].matrix));
      assert.ok(mirror.geometry.attributes.aboard.array.includes(i+2));
    }
    assert.ok(mirror.geometry.index.count/3<5000);
    step(0,false,wide,"low");
    assert.equal(mirror.visible,false);
    let tris=0;
    for(const o of life.root.children){
      assert.ok(!o.userData.type&&!o.castShadow);
      assert.ok(o.geometry.getAttribute("position").array.every(Number.isFinite));
      tris+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1);
    }
    assert.ok(life.root.children.length===4&&tris<4800);
  });

  test("G2.8 · both map sizes frame the mill and village, leaving all building land untouched · "+w,()=>{
    for(let i=0;i<8;i++){
      const angle=Math.PI*i/4,offset=cameraOffset(angle);
      for(const aspect of [.46,1.6,2.2]){
        const view=(x,z)=>shoreView(w,d,x,z,aspect,angle);
        const x=w/2+28,z=-d/2-25,mill=view(x,z);
        assert.ok(mill&&mill.x===x&&mill.z===z&&mill.span<=70);
        assert.deepEqual(view(x-offset.x*6.45/32,z+2.2-offset.z*6.45/32),mill);
        assert.ok(view(0,-d/2-15));
        for(let i=-w/2;i<w/2;i+=2.4)for(let j=-d/2;j<d/2;j+=2.4)assert.equal(view(i,j),null);
      }
    }
  });
}
