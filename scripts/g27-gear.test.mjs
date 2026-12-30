import test from "node:test";
import assert from "node:assert/strict";
import {Box3, Raycaster, Vector3} from "three";
import {atelierGeometry} from "../src/tycoon/art/atelierGeometry.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {levelParts} from "../src/tycoon/art/equipmentLevels.generated.ts";
import {levelRelief} from "../src/tycoon/art/equipmentLevels.ts";
import {createStarterAsset,hasStarterAsset,STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";

// Measured on 21b9b46, after batching. Include each material and hidden signal.
const draws={
  reattore:[22,24,26],bilancia:[19,20],hplc:[24,26,27],
  "reattore-gmp":[20,21,22],bioreattore:[22,25,29],
  lcms:[17,17,17],micro:[14,14,14],saggi:[12,13,14],
  scaffale:[17,17,17],freezer:[11,12,12],trasformatore:[12,13,14],
  generatore:[12,13,14],blister:[14,15,16],
  "monitor-1":[12,13,14],"monitor-2":[12,13,14],dossier:[12,13,14],
};
const catalog={...STARTER_ASSETS,...PRODUCTION_ASSETS};

test("G2.7 · reliefs cover precisely the 31 improvements offered on 16 instruments",()=>{
  const upgraded=Object.keys(catalog).filter(id=>catalog[id].maxLevel>1).sort();
  assert.equal(upgraded.length,16);
  assert.deepEqual(Object.keys(levelParts).sort(),upgraded);
  assert.deepEqual(Object.keys(draws).sort(),upgraded);
  let count=0;
  for(const [id,{maxLevel}] of Object.entries(catalog)){
    assert.equal(levelRelief(id,1),undefined);
    assert.equal(levelRelief(id,maxLevel+1),undefined);
    for(let n=2;n<=maxLevel;n++){
      const level=levelRelief(id,n);
      assert.ok(level?.host);
      assert.ok(level.mesh.paint.length>=60&&level.mesh.paint.length<=720,id);
      if(n===3)assert.notDeepEqual(level.mesh.xyz,levelRelief(id,2).mesh.xyz,id);
      count++;
    }
  }
  assert.equal(count,31);
});

// Look at actual triangles on the baked surface, even on an instanced shelf.
// A frame on the far side of the cabinet must not count as a visible upgrade.
const eye=new Vector3(.44,.55,.80).normalize();
function visibleRelief(mesh,start,root){
  const pos=mesh.geometry.attributes.position;
  const point=new Vector3(),v=new Vector3();
  const ray=new Raycaster(new Vector3(),eye.clone().negate(),0,5);
  for(let i=start;i<pos.count;i+=3){
    point.set(0,0,0);
    for(let j=0;j<3;j++)point.add(v.fromBufferAttribute(pos,i+j));
    point.multiplyScalar(1/3);
    if(mesh.isInstancedMesh){
      const matrix=mesh.matrixWorld.clone();
      mesh.getMatrixAt(0,matrix);
      point.applyMatrix4(matrix);
    }
    point.applyMatrix4(mesh.matrixWorld);
    ray.ray.origin.copy(point).addScaledVector(eye,4);
    const hit=ray.intersectObject(root,true).find(h=>h.object.parent?.visible);
    if(hit?.object===mesh&&hit.faceIndex>=start/3)return true;
  }
  return false;
}

test("G2.7 · upgraded parts survive batching, remain visible and use the same draw count",()=>{
  for(const [id,limits] of Object.entries(draws))for(const [i,limit] of limits.entries()){
    const make=hasStarterAsset(id)?createStarterAsset:createProductionAsset;
    const {asset,stats}=batchEquipment(make(id,i+1));
    const {root}=asset;
    const detail=levelRelief(id,i+1);
    const expected=detail&&atelierGeometry(detail.mesh);
    try{
      assert.ok(stats.drawParts<=limit,id+" L"+(i+1));
      if(!expected)continue;
      const ref=expected.attributes.position;
      const matches=[];
      asset.pose("working",.62);
      root.updateMatrixWorld(true);
      root.traverseVisible(node=>{
        if(!node.isMesh||!node.material.vertexColors)return;
        const geo=node.geometry;
        const pos=geo.attributes.position;
        if(pos.count<=ref.count)return;
        const tail=pos.array.subarray(-ref.array.length);
        if(!tail.every((v,k)=>v===ref.array[k]))return;
        assert.deepEqual(geo.attributes.color.array.subarray(-ref.array.length),expected.attributes.color.array);
        matches.push(node);
      });
      const name=id+" L"+(i+1);
      assert.ok(matches.length,name);
      for(const mesh of matches){
        const full=new Box3().setFromObject(root);
        assert.ok(full.max.x<=.851&&full.min.x>=-.851&&full.max.z<=.591&&full.min.z>=-.591,name);
        assert.ok(visibleRelief(mesh,mesh.geometry.attributes.position.count-ref.count,root),name+" occluded");
      }
    }finally{
      expected?.dispose();
      asset.dispose();
    }
  }
});
