import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createStarterAsset,hasStarterAsset,STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";
import {createCampusLighting} from "../src/tycoon/art/campusLighting.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {steelFinish} from "../src/tycoon/art/equipmentSurfaces.ts";

const create=(id,level=1)=>batchEquipment((hasStarterAsset(id)?createStarterAsset:createProductionAsset)(id,level)).asset;
function compile(material){
  const shader={...T.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test("G2.9 · glass and fittings share the campus panorama and leave the sample visible in both tiers",()=>{
  const rig=createCampusLighting(new T.Scene());
  const renderer={shadowMap:{},extensions:{has:s=>s==="EXT_color_buffer_float"}};
  const assets=["cappa","bilancia","analizzatore-rapido","imp"].map(id=>create(id));
  const steel=new Set(),glass=new Set(),panels=new Set();
  try{
    for(const {root} of assets){
      let visiblePanes=0;
      root.traverseVisible(o=>{
        if(!o.isMesh)return;
        const m=o.material;
        if(m.transparent&&m.roughness<.18){
          assert.equal(m.depthWrite,false);
          assert.equal(o.castShadow,false);
          assert.ok(!o.isInstancedMesh&&o.geometry.attributes.uv);
          assert.ok(m.metalness<.08&&m.opacity<=.4&&m.opacity>.15);
          const shader=compile(m);
          assert.match(shader.vertexShader,/paneUV=uv/);
          assert.match(shader.fragmentShader,/fwidth\(paneLine\)/);
          assert.match(shader.fragmentShader,/diffuseColor\.a=min/);
          glass.add(m);
          visiblePanes++;
        }else if(m.color.getHex()===new T.Color(steelFinish.color).getHex()){
          assert.ok(m.metalness>.55&&m.roughness>.18&&m.roughness<.3);
          steel.add(m);
        }else if(m.vertexColors)panels.add(m);
      });
      assert.ok(visiblePanes,root.name);
    }
    assert.ok(steel.size>=2&&panels.size>=4);
    assert.equal(glass.size,assets.length);
    rig.setEquipment(assets.map(a=>a.root));
    for(const tier of ["low","balanced","high","low"]){
      rig.configure(renderer,tier);
      const ref=[...steel][0].envMap;
      assert.equal(!!ref,tier!=="low");
      for(const m of [...steel,...glass])assert.equal(m.envMap,ref);
      for(const m of panels)assert.equal(m.envMap,null);
    }
  }finally{rig.dispose();assets.forEach(a=>a.dispose())}
});

test("G2.9 · the Blender steel paint remains in the same shader pass as the body and controls",()=>{
  const definitions={...STARTER_ASSETS,...PRODUCTION_ASSETS};
  const steelRGB=new Set(["91b2b7","9bbbc2","9ab6be"]);
  const observed=new Set(),palette=new Set();
  const color=new T.Color();
  let covered=0;
  for(const [id,d] of Object.entries(definitions)){
    const asset=create(id,d.maxLevel);
    try{
      const body=new Set();
      let hasSteel=false;
      asset.root.traverse(o=>{
        if(!o.isMesh||o.material.customProgramCacheKey()!=="aurelia-equipment-enamel-v1")return;
        body.add(o.material);
        assert.equal(o.geometry.attributes.color.itemSize,3);
        // Status glyphs can use indexed ShapeGeometry. The painted Blender
        // surfaces have one colour per triangle and no material groups.
        if(o.geometry.index)return;
        assert.equal(o.geometry.groups.length,0);
        const col=o.geometry.attributes.color;
        for(let i=0;i<col.count;i+=3){
          const key=color.fromBufferAttribute(col,i).getHexString();
          if(!palette.has(key)){
            palette.add(key);
            const steel=Math.abs(color.r-.305)<.025&&Math.abs(color.g-.471)<.03&&Math.abs(color.b-.505)<.037;
            const brass=Math.abs(color.r-.930)<.002&&Math.abs(color.g-.376)<.002&&Math.abs(color.b-.030)<.002;
            assert.equal(steel,steelRGB.has(key),key);
            assert.equal(brass,key==="f7a530",key);
          }
          if(steelRGB.has(key)){observed.add(key);hasSteel=true}
        }
      });
      assert.equal(body.size,1,id);
      const {fragmentShader}=compile([...body][0]);
      assert.match(fragmentShader,/steelFace/);
      assert.match(fragmentShader,/metalnessFactor=/);
      assert.match(fragmentShader,/gearMode/);
      assert.ok(fragmentShader.indexOf("steelFace")<fragmentShader.indexOf("#include <lights_physical_fragment>"));
      if(hasSteel)covered++;
    }finally{asset.dispose()}
  }
  assert.ok(covered>20);
  assert.ok(palette.has("f7a530"));
  console.log(covered+" units with painted steel across "+palette.size+" colours");
  assert.deepEqual(observed,steelRGB);
});
