import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { load } from "./aurelia-test-loader.mjs";
import { frameModel, previewPedestal, previewReflections, silhouette } from "../src/tycoon/art/previewStudio.ts";
import { createStarterAsset, hasStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { glossaryEntry } from "../src/tycoon/engine/glossary.ts";
import { DECOR_CATALOG } from "../src/tycoon/engine/roomComfort.ts";

test("G2.11 · hidden geometry stays out of the frame and transformed instances stay in",()=>{
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);
  const root=new THREE.Group(),hidden=new THREE.Group();
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),3);
  mesh.count=2;
  for(const [i,x] of [-3,2,21].entries())mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,1,0));
  hidden.add(new THREE.Mesh(new THREE.BoxGeometry(50,50,50)));
  hidden.visible=false;
  root.position.set(1,-1,0);
  root.add(mesh,hidden);
  const box=silhouette(camera,root);
  assert.deepEqual(box.min.toArray(),[-2.5,-.5]);
  assert.deepEqual(box.max.toArray(),[3.5,.5]);
});

test("G2.11 · shop and study crops keep a margin around every level and its pedestal",()=>{
  const {GEAR}=load("src/tycoon/model.ts");
  const base=previewPedestal(false);
  for(const item of GEAR)for(let level=1;level<=item.maxLevel;level++){
    const asset=hasStarterAsset(item.id)?createStarterAsset(item.id,level):createProductionAsset(item.id,level);
    try{
      asset.pose("idle",0);
      const box=new THREE.Box3().setFromObject(asset.root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
      const radius=Math.max(.46,Math.hypot(size.x,size.z)*.485);
      base.position.set(center.x,Math.min(0,box.min.y),center.z);
      base.scale.set(radius,1,radius);
      for(const ratio of [4/3,1]){
        const camera=new THREE.OrthographicCamera(-ratio,ratio,1,-1,.1,30);
        camera.position.copy(center).add(new THREE.Vector3(3.55,3.25,5.6));
        camera.lookAt(center);
        frameModel(camera,asset.root,base);
        const outline=silhouette(camera,asset.root);
        assert.ok(!outline.isEmpty(),item.id);
        outline.union(silhouette(camera,base));
        const w=camera.right-camera.left,h=camera.top-camera.bottom;
        assert.ok(Math.abs(w/h-ratio)<1e-6);
        for(const margin of [(outline.min.x-camera.left)/w,(camera.right-outline.max.x)/w,
          (outline.min.y-camera.bottom)/h,(camera.top-outline.max.y)/h])assert.ok(margin>=.039,item.id+" "+level);
      }
    }finally{asset.dispose()}
  }
  base.geometry.dispose();
  base.material.dispose();
});

test("G2.11 · share one reflection map, preserve explicit maps, dispose only the studio's own map",()=>{
  const studio=previewReflections();
  const custom=new THREE.Texture(),fixed=new THREE.MeshStandardMaterial({envMap:custom,metalness:1});
  const metal=new THREE.MeshStandardMaterial({metalness:.7});
  const glass=new THREE.MeshStandardMaterial({roughness:.1,transparent:true});
  const matte=new THREE.MeshStandardMaterial();
  const root=new THREE.Mesh(new THREE.BoxGeometry(),[fixed,metal,matte]);
  studio.apply(root);
  studio.apply(new THREE.Mesh(root.geometry,glass));
  assert.ok(metal.envMap);
  assert.equal(glass.envMap,metal.envMap);
  assert.equal(matte.envMap,null);
  assert.equal(fixed.envMap,custom);
  let count=0;
  custom.addEventListener("dispose",()=>assert.fail("disposed a caller texture"));
  metal.envMap.addEventListener("dispose",()=>count++);
  studio.dispose();
  studio.dispose();
  assert.equal(count,1);
});

test("G2.11 · the glossary and all the bundled quality control portraits reflect the catalog",()=>{
  const amounts=[DECOR_CATALOG.length,...[item=>item.weight>0,item=>item.weight===0&&item.category==="ordine",
    item=>item.weight===0&&item.category!=="ordine"].map(match=>DECOR_CATALOG.filter(match).length)];
  assert.deepEqual(amounts,[57,9,23,25]);
  const numbers=glossaryEntry("arredi-supporti").numbers;
  for(const [i,unit] of ["oggetti","arredi di comfort","supporti e indicatori","decori estetici"].entries())
    assert.ok(numbers.includes(amounts[i]+" "+unit));
  const folder="src/tycoon/art/qc-catalog/";
  const png=readdirSync(folder).filter(n=>n.endsWith(".png")).sort();
  assert.deepEqual(png,["analizzatore-rapido","autoverifica","bilancia","hplc","micro","portacampioni","smistatore"].map(n=>n+".png"));
  for(const n of png){
    const data=readFileSync(folder+n);
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[240,180]);
  }
});
