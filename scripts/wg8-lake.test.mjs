import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createLake,lakeTile} from "../src/tycoon/art/lakeWater.ts";
import {LAKE_LEVEL} from "../src/tycoon/art/lakeReflections.ts";
import {createLandscape,landscapeVisibility,perimeterLayout} from "../src/tycoon/art/landscape.ts";
import {createRiviera} from "../src/tycoon/art/riviera.ts";
import {cameraOffset,shoreView,lakeCameraDepth} from "../src/tycoon/art/cameraMath.ts";

function eye(x,z,span,aspect,angle){
  const half=span/2,{dolly,far}=lakeCameraDepth(span);
  const c=new THREE.OrthographicCamera(-half*aspect,half*aspect,half,-half,.1,far);
  const offset=cameraOffset(angle);
  c.position.set(x+offset.x*dolly,offset.y*dolly,z+offset.z*dolly);
  c.lookAt(x,0,z);c.updateMatrixWorld(true);
  return c;
}

test("WG8 · lake tile is reproducible and mip-filtered, with one small allocation on the GPU",()=>{
  const a=lakeTile(),b=lakeTile();
  try{
    assert.equal(a.image.data.length,65536);
    assert.deepEqual(a.image.data,b.image.data);
    assert.equal(a.generateMipmaps,true);
    assert.equal(a.minFilter,THREE.LinearMipmapLinearFilter);
    assert.equal(a.wrapS,THREE.RepeatWrapping);
    assert.equal(a.wrapT,THREE.RepeatWrapping);
    for(let i=0;i<4;i++){
      const channel=a.image.data.filter((_,k)=>k%4===i);
      assert.ok(Math.max(...channel)-Math.min(...channel)>165);
    }
  }finally{a.dispose();b.dispose()}
});

test("WG8 · lake stays behind dry land without near/far clipping at portrait extremes",()=>{
  const ray=new THREE.Raycaster(),p=new THREE.Vector3();
  for(const zoom of [6.5,26,70,113,321.4,500,1000])for(const a of [0,Math.PI/4,Math.PI,4.2]){
    const camera=eye(-50,45,zoom,.55,a);
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
      ray.setFromCamera(new THREE.Vector2(x,y),camera);
      const project=h=>{
        assert.ok(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-h),p));
        return p.project(camera).z;
      };
      const water=project(LAKE_LEVEL),land=project(-.32);
      assert.ok(land>-1&&water>land&&water<1);
    }
  }
});

for(const [w,d] of [[48,38.4],[76.8,57.6]]){
  test("WG8 · pier and lens taps clear buildable ground at every angle · "+w,()=>{
    for(let k=0;k<8;k++)for(const aspect of [.58,1.8,2.7]){
      const angle=Math.PI*k/4,offset=cameraOffset(angle);
      const view=(x,z)=>shoreView(w,d,x,z,aspect,angle);
      const pier=view(-w/2-29,0),light=view(-w/2-25,d/2+30);
      assert.ok(pier&&light&&pier.span<=70&&light.span<=70);
      assert.deepEqual(view(-w/2-25-offset.x*9/32,d/2+30-offset.z*9/32),light);
      for(const x of [-w/2,0,w/2])for(const z of [-d/2,0,d/2,d/2+4.2])assert.equal(view(x,z),null);
    }
  });
  test("WG8 · one water surface, one optional reflection batch, no submissions inland · "+w,()=>{
    const r=createRiviera(w,d),lake=createLake(w,d,r.root,r.ship);
    const [mirror,surface]=lake.root.children;
    const texture=surface.material.uniforms.waves.value;
    let disposed=0;
    texture.addEventListener("dispose",()=>disposed++);
    try{
      const campus=eye(0,0,18,1.6,.785),wide=eye(0,0,115,2,.785);
      lake.prepare(campus,"balanced");
      assert.equal(lake.root.visible,false);
      lake.prepare(wide,"balanced");
      assert.equal(lake.root.children.length,2);
      assert.deepEqual(lake.evidence(),{visible:true,time:0,reflections:true});
      assert.ok(mirror.geometry.index.count/3<5000);
      assert.equal(surface.geometry.index.count,6);
      for(const m of lake.root.children){
        assert.ok(!m.userData.type&&!m.castShadow);
        const {attributes,index}=m.geometry;
        for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite));
        assert.ok(index.array.every(i=>i<attributes.position.count));
      }
      const uniforms=mirror.material.uniforms;
      assert.equal(uniforms.clock,surface.material.uniforms.clock);
      const pose=uniforms.ferry.value.clone(),version=mirror.geometry.attributes.position.version;
      r.advance(1,false);lake.advance(1,false);lake.prepare(wide,"balanced");
      assert.equal(lake.evidence().time,1);
      assert.ok(Math.abs(uniforms.ferry.value.y-pose.y-1.72)<1e-5);
      assert.equal(mirror.geometry.attributes.position.version,version);
      lake.advance(0,false);lake.advance(10,true);
      assert.equal(lake.evidence().time,1);
      lake.prepare(wide,"low");
      assert.equal(mirror.visible,false);
      assert.equal(surface.material.uniforms.detail.value,false);
      assert.equal(lake.root.visible,true);
      r.advance(28,false);lake.prepare(wide,"high");
      assert.equal(mirror.visible,true);
      assert.equal(uniforms.ferry.value.x,r.ship.position.x);
      assert.equal(uniforms.ferry.value.w,Math.sin(r.ship.rotation.y));
      lake.prepare(campus,"high");
      assert.equal(lake.root.visible,false);
    }finally{
      for(const group of [r.root,lake.root])group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
    }
    assert.equal(disposed,1);
  });
}

test("WG8 · a paused camera jump after a shadow pass resolves the new canopy on its first draw",()=>{
  const root=createLandscape(perimeterLayout(76.8,57.6),"shore");
  const original=root.children.slice();
  const cull=landscapeVisibility(root);
  const canopy=()=>root.children.filter(m=>m.visible&&m.name.startsWith("shore:canopy:"));
  const pier=eye(-65.4,-6.516,25.89,2.1,Math.PI/4);
  const beacon=eye(-63.4,58.8,30.51,2.1,Math.PI/4);
  try{
    cull(pier);
    const [a]=canopy();
    const matrix=a.instanceMatrix,color=a.instanceColor;
    const first=a.instanceMatrix.array.slice(0,16);
    assert.ok(a.castShadow);
    a.onAfterShadow();
    cull(beacon);
    assert.equal(canopy().length,1);
    const [b]=canopy();
    assert.notEqual(a,b);
    assert.equal(b.instanceMatrix,matrix);
    assert.equal(b.instanceColor,color);
    assert.notDeepEqual(matrix.array.slice(0,16),first);
    b.onAfterShadow();
    cull(pier);
    assert.deepEqual(canopy(),[a]);
    assert.deepEqual(matrix.array.slice(0,16),first);
    cull(eye(0,0,110,2.1,Math.PI/4));
    assert.deepEqual(root.children.filter(m=>m.visible),original);
  }finally{
    root.children.forEach(m=>m.dispose());
    original.forEach(m=>{m.geometry.dispose();m.material.dispose()});
  }
});
