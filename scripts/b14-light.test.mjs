import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createCampusLighting,contactShadowPixels,SHADOW_BUDGET} from "../src/tycoon/art/campusLighting.ts";
import {addInteriorDaylight} from "../src/tycoon/art/interiorDaylight.ts";

test("B14 · pause catches a skipped shadow pose once, within the existing tier budget",()=>{
  const rig=createCampusLighting(new THREE.Scene()),renderer={shadowMap:{}};
  const frame=(now,moving)=>{
    renderer.shadowMap.needsUpdate=false;
    rig.beforeRender(renderer,now,moving);
    return renderer.shadowMap.needsUpdate;
  };
  try{
    for(const tier of ["balanced","high"]){
      const interval=SHADOW_BUDGET[tier].intervalMs;
      rig.configure(renderer,tier);
      assert.equal(frame(0,true),true);
      assert.equal(frame(10,true),false);
      assert.equal(frame(20,false),true,"last pose before sleep");
      assert.equal(frame(25,false),false,"stationary view reuses the map");
      assert.equal(frame(interval,true),false,"new interval begins at the correction");
      assert.equal(frame(interval+20,true),true);
      assert.equal(frame(interval+21,false),false,"last moving pose was already rendered");
    }
    rig.configure(renderer,"low");
    assert.equal(frame(0,true),false);
    assert.equal(frame(10,false),false);
  }finally{rig.dispose()}
});

test("B14 · contact stays under both shoes in the single 60 × 49 cm decal",()=>{
  const pixels=contactShadowPixels(32,1.3);
  const alpha=(x,z)=>pixels[4*(32*Math.floor((.5-z/.49)*32)+Math.floor((.5+x/.6)*32))+3];
  for(let turn=0;turn<16;turn++){
    const a=turn*Math.PI/8;
    assert.ok(alpha(.1*Math.cos(a),.1*Math.sin(a))>=100);
  }
  assert.ok(alpha(-.15,.12)>alpha(.15,-.12));
});

test("B14 · counter blocks direct sunlight while the coloured glow reaches behind it",()=>{
  const sideLength=4.704;
  function sample(side,bounds){
    const geometry=new THREE.BoxGeometry(sideLength,.16,sideLength);
    const material=new THREE.MeshStandardMaterial();
    const glazing={side,center:side==="N"?1.2:-1.2,width:1.5,sill:.65,head:1.25,mullion:0};
    try{
      addInteriorDaylight(material,geometry,"qc",4.8,4.8,[glazing],bounds?{side,bounds}:null);
      const {data,width,height}=material.lightMap.image;
      return ([x,z])=>data[4*(Math.floor((.5-z/sideLength)*height)*width+Math.floor((.5+x/sideLength)*width))+2];
    }finally{geometry.dispose();material.dispose()}
  }
  for(const [side,bounds,behind,clear] of [
    ["N",{x:0,z:-1.94,width:1.42,depth:.46},[-.55,-1.21],[.4,-1.21]],
    ["E",{x:1.94,z:0,width:.46,depth:1.42},[1.1,.2],[1.1,-.55]],
  ]){
    const bare=sample(side,null),fitted=sample(side,bounds);
    assert.ok(fitted(behind)>0&&fitted(behind)<bare(behind)*.35);
    assert.ok(fitted(clear)>150&&Math.abs(fitted(clear)-bare(clear))<5);
  }
});
