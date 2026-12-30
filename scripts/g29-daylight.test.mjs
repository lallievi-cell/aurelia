import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { addInteriorDaylight } from "../src/tycoon/art/interiorDaylight.ts";
import { applyRoomInlay } from "../src/tycoon/art/roomInlay.ts";
import { WALL_THICKNESS, DOOR_WIDTH } from "../src/tycoon/engine/wallPlan.ts";

test("G2.9 · grazing skylight and a grounded counter share the same light map",()=>{
  const length=4.8, slab=.98*length;
  const geometry=new T.BoxGeometry(slab,.16,slab);
  const empty=new T.MeshStandardMaterial(),fitted=new T.MeshStandardMaterial();
  const panes=[{side:"N",center:0,width:1.55,sill:.65,head:1.25}];
  const bounds={x:0,z:-1.94,width:1.42,depth:.46};
  try{
    addInteriorDaylight(empty,geometry,"pilot",length,length,panes,null);
    addInteriorDaylight(fitted,geometry,"pilot",length,length,panes,{side:"N",bounds});
    function sample(material,x,z) {
      const {data,width,height}=material.lightMap.image;
      const i=Math.floor((.5+x/slab)*width),j=Math.floor((.5-z/slab)*height);
      return [...data.slice(4*(j*width+i),4*(j*width+i+1))];
    }
    const sky=sample(empty,0,-1.84);
    assert.ok(sky[1]>sky[0]&&sky[1]>20,"the opening returns cool trim light before the direct beam");
    assert.equal(sky[3],255);
    const under=sample(fitted,0,-1.84);
    assert.deepEqual(under.slice(0,3),[0,0,0]);
    assert.ok(under[3]>120&&under[3]<150);
    const fringe=sample(fitted,0,-1.52)[3];
    assert.ok(fringe>under[3]&&fringe<255);
    assert.ok(sample(fitted,.88,-1.52)[3]>fringe,"contact fades around the corner");
    assert.deepEqual(sample(fitted,0,.7),[0,0,0,255],"clear centre");
    assert.deepEqual(sample(fitted,-1.94,-1.12),sample(empty,-1.94,-1.12),"clear lit pane");
    assert.equal(fitted.lightMap.image.data.length,empty.lightMap.image.data.length);
    assert.deepEqual([...fitted.lightMap.image.data.slice(0,4)],[0,0,0,255]);
  }finally{empty.dispose();fitted.dispose();geometry.dispose()}
});

test("G2.9 · skirting follows four entrance directions without colouring the cut face",t=>{
  const original=Object.getOwnPropertyDescriptors(globalThis);
  globalThis.Path2D=class {};
  globalThis.document={createElement:()=>({getContext:()=>({
    save(){},restore(){},translate(){},scale(){},rotate(){},fill(){},stroke(){}
  })})};
  t.after(()=>{
    for(const key of ["document","Path2D"]){
      if(original[key])Object.defineProperty(globalThis,key,original[key]);
      else delete globalThis[key];
    }
  });
  assert.match(T.ShaderChunk.lights_fragment_maps,/vec4 lightMapTexel/);
  for(const [w,d] of [[4.8,7.2],[12,4.8]])for(const level of [1,2,3]){
    for(const side of ["N","E","S","W",null]){
      const door=side?{side,offset:1.2}:undefined;
      const material=new T.MeshStandardMaterial(),geometry=new T.BoxGeometry(.98*w,.16,.98*d);
      try{
        applyRoomInlay(material,geometry,"pilot",w,d,level,door);
        const shader={...T.ShaderLib.standard,uniforms:{}};
        material.onBeforeCompile(shader);
        const crosswise=side==="E"||side==="W";
        const span=((crosswise?d:w)-WALL_THICKNESS)/2;
        const reach=((crosswise?w:d)-WALL_THICKNESS)/2;
        const opening=shader.uniforms.openingCenter.value;
        assert.equal(opening,door?span+door.offset:-DOOR_WIDTH);
        assert.match(shader.fragmentShader,/#include <aomap_fragment>\s*\{/,
          "isolate contact variables from level 2 and 3 border declarations");
        assert.ok(shader.fragmentShader.indexOf("lightMapTexel.a")>shader.fragmentShader.indexOf("#include <lights_fragment_maps>"));
        const {normal,position,wallDistances}=geometry.attributes;
        for(let i=0;i<position.count;i++){
          const [a,b,c,e]=new T.Vector4().fromBufferAttribute(wallDistances,i).toArray();
          if(normal.getY(i)<.99){
            assert.deepEqual([a,b,c,e],[1,1,1,1]);
            continue;
          }
          assert.ok(Math.abs(a+b-span*2)<1e-5&&Math.abs(c+e-reach*2)<1e-5);
          const x=position.getX(i),z=position.getZ(i);
          const inward={N:z,E:-x,S:-z,W:x}[side]??z;
          assert.ok(Math.abs(c-inward-reach)<1e-5);
          if(door)assert.ok(Math.abs(a-opening+door.offset-(crosswise?z:x))<1e-5);
        }
      }finally{material.dispose();geometry.dispose()}
    }
  }
});
