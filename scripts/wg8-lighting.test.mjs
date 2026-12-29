import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  baseShadowPixels, contactShadowPixels, ContactShadows, createCampusLighting,
  finishPanorama, softenShadowBorder,
} from "../src/tycoon/art/campusLighting.ts";

test("WG8 · warm side, cool side and neutral pavement survive a change of quality",()=>{
  const scene=new THREE.Scene(),rig=createCampusLighting(scene),renderer={shadowMap:{}};
  const lamps=scene.children.filter(o=>o.isDirectionalLight);
  const sky=scene.children.find(o=>o.isHemisphereLight);
  // Incident diffuse light on a neutral face in linear space, before tone mapping.
  function incident(x,y,z,shade=false){
    const n=new THREE.Vector3(x,y,z);
    const color=sky.groundColor.clone().lerp(sky.color,.5*(y+1)).multiplyScalar(sky.intensity);
    for(const light of lamps){
      const direction=light.position.clone().sub(light.target.position).normalize();
      const transmission=shade&&light.castShadow?1-light.shadow.intensity:1;
      color.add(light.color.clone().multiplyScalar(light.intensity*transmission*Math.max(0,n.dot(direction))));
    }
    return color;
  }
  try{
    assert.equal(lamps.length,3);
    rig.setRegion({minX:-38.4,maxX:38.4,minZ:-28.8,maxZ:28.8});
    for(const tier of ["balanced","low","high"]){
      rig.configure(renderer,tier);
      assert.equal(lamps.filter(l=>l.castShadow).length,tier==="low"?0:1);
      const warm=incident(1,0,0),cool=incident(0,0,1);
      assert.ok(warm.r>warm.b && cool.b>cool.r && warm.g>1.3*cool.g);
      const sun=incident(0,1,0),shade=incident(0,1,0,true);
      assert.ok(Math.max(...sun.toArray())<1.09*Math.min(...sun.toArray()));
      if(tier==="low")assert.ok(sun.equals(shade));
      else assert.ok(shade.b>shade.r && shade.g>.4*sun.g && shade.g<.6*sun.g);
    }
  }finally{rig.dispose()}
});

test("WG8 · only the lawn attenuates the shadow border, without extra samples",()=>{
  const lawn=new THREE.MeshStandardMaterial(),other=new THREE.MeshStandardMaterial();
  const source=THREE.ShaderChunk.lights_fragment_begin;
  try{
    softenShadowBorder(lawn);
    const shader={fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    lawn.onBeforeCompile(shader);
    assert.notEqual(lawn.customProgramCacheKey(),other.customProgramCacheKey());
    assert.equal(THREE.ShaderChunk.lights_fragment_begin,source);
    const count=s=>s.match(/getShadow\s*\(/g)?.length;
    assert.equal(count(shader.fragmentShader),count(source));
    // Fail on a Three upgrade if the injection point goes away or escapes its guard.
    const guarded=shader.fragmentShader.match(/#if [^\n]*USE_SHADOWMAP[^\n]*NUM_DIR_LIGHT_SHADOWS[^\n]*\n[^#]*#endif/g);
    assert.ok(guarded?.some(block=>block.includes("shadowIntensity *= 1.0 - smoothstep")&&block.includes("vDirectionalShadowCoord")));
  }finally{lawn.dispose();other.dispose()}
});

test("WG8 · contacts on both batches follow the sun, with transparent borders",()=>{
  for(const pixels of [baseShadowPixels(),contactShadowPixels(32,1.3)]){
    const size=Math.sqrt(pixels.length/4);
    let u=0,v=0;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=pixels[4*(y*size+x)+3];
      if(x===0||y===0||x===size-1||y===size-1)assert.equal(a,0);
      u+=a*(x+.5-size/2);v+=a*(y+.5-size/2);
    }
    assert.ok(u<0&&v<0&&Math.abs(v/u-21/26)<.01);
  }
  const scene=new THREE.Scene(),batch=new ContactShadows(scene,{base:true});
  const p={x:1,y:.164,z:2,width:1,depth:2};
  try{
    batch.update([p,{...p,x:3}]);
    const mesh=scene.children[0];
    batch.update([p,...Array(20).fill({...p,depth:Infinity}),{...p,x:3}]);
    assert.equal(scene.children[0],mesh);
    assert.equal(mesh.count,2);assert.equal(batch.matrixWrites,0);
    batch.update([{...p,x:NaN},{...p,x:3}]);
    assert.equal(mesh.count,1);assert.equal(batch.matrixWrites,1);
  }finally{batch.dispose()}
});

test("WG8 · light strips reflect distinct warm and cool panes with a seamless wrap",()=>{
  const map=finishPanorama(),{width,height,data}=map.image;
  const pixel=(x,y)=>data.slice(4*(y*width+x),4*(y*width+x)+3);
  try{
    for(let y=0;y<height;y++)assert.deepEqual(pixel(0,y),pixel(width-1,y));
    const warm=pixel(18,41),cool=pixel(84,41);
    assert.ok(warm[0]>warm[2]&&cool[2]>cool[0]);
    assert.ok(pixel(90,41)[2]<cool[2]/2,"divider between the two cool panes");
    assert.ok(pixel(18,23)[0]>pixel(0,23)[0],"warm light bounced off the floor");
  }finally{map.dispose()}
});
