import test from "node:test";
import assert from "node:assert/strict";
import {Box3} from "three";
import {atelierGeometry} from "../src/tycoon/art/atelierGeometry.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createStarterAsset, STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import * as parts from "../src/tycoon/art/starterFittings.generated.ts";

// Per-level G2.3 measurements. Count the triangles of every instance, not
// only its shared geometry. Bounds are the *unscaled* model in the gallery.
const benches={
  reattore:["reactorDial","impeller","rotorVanes",[-.79,-.51,.79,.51],[9360,9596,9768],[22,24,26]],
  "filtro-pilota":["filterValves","manifold","pointer",[-.74,-.48,.74,.48],[8492],[15]],
  cappa:["canopy","sash","sashTrim",[-.82,-.54,.82,.623],[8612],[17]],
  bilancia:["scaleDial","probe","probeGrip",[-.8,-.51,.8,.51],[5444,6012],[19,20]],
  portacampioni:["dispatchPocket","bin","drawerGrips",[-.61,-.422,.708,.517],[6936],[17]],
  hplc:["bottles","sampler","rackGuides",[-.825,-.515,.825,.515],[10496,10928,11108],[28,30,31]],
};

function checkFitting(mesh,name){
  assert.ok(mesh?.isMesh && mesh.material.vertexColors,name);
  const fitting=atelierGeometry(parts[name]);
  try{
    for(const key of ["position","normal","color"]){
      const ref=fitting.attributes[key].array;
      const actual=mesh.geometry.attributes[key].array;
      assert.ok(actual.length>ref.length && ref.length>0,name+" missing base or fittings");
      assert.deepEqual(actual.subarray(-ref.length),ref,name+" "+key);
    }
  }finally{fitting.dispose();}
}

for(const [id,meta] of Object.entries(STARTER_ASSETS)){
  test("G2.4 · "+id+" keeps the enamel attached throughout its stroke at every level",()=>{
    const [frame,drive,trim,limits,triangles,draws]=benches[id];
    for(let i=0;i<meta.maxLevel;i++){
      const {asset,stats}=batchEquipment(createStarterAsset(id,i+1));
      const {root}=asset;
      try{
        const moving=root.getObjectByName("starter-"+drive);
        checkFitting(root.getObjectByName("atelier-"+id),frame);
        checkFitting(moving.children.find(m=>m.material?.vertexColors),trim);
        let count=0;
        root.traverse(m=>{
          if(m.isMesh)count+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
        });
        assert.ok(count<triangles[i],id+" triangles "+count);
        assert.ok(stats.drawParts<=draws[i],id+" draws "+stats.drawParts);
        const box=new Box3(),eps=.00002;
        for(let f=0;f<=32;f++){
          asset.pose("working",f/32*Math.PI*2/(moving.userData.slide?2.9:3.4));
          box.setFromObject(root);
          const extents=[box.min.x,box.min.z,box.max.x,box.max.z];
          assert.ok(extents.every((v,n)=>Math.abs(v-limits[n])<eps),id+" swept extents "+extents);
          if(f===16){
            const slide=moving.userData.slide;
            if(slide)assert.deepEqual(moving.position.toArray(),slide.delta);
            else assert.ok(Math.abs(moving.rotation.y-Math.PI)<eps);
            const stop=moving.matrix.clone();
            for(const state of ["idle","offline"]){
              asset.pose(state,12);
              moving.updateMatrix();
              assert.ok(moving.matrix.equals(stop),state+" must freeze "+drive);
            }
          }
        }
      }finally{asset.dispose();}
    }
  });
}
