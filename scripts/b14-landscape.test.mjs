import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {campusLayout} from "../src/tycoon/engine/campusLayout.ts";
import {createLandscape,fieldLayout,landscapeVisibility} from "../src/tycoon/art/landscape.ts";

const {cols,rows,parcels}=campusLayout(2);
const fields=parcels.filter(p=>p.id!=="fondazione").map(p=>({
  x:(p.c0+p.c1-cols)*1.2,z:(p.r0+p.r1-rows)*1.2,
  width:(p.c1-p.c0)*2.4,depth:(p.r1-p.r0)*2.4,
}));

test("B14 · meadow groups stay inside their survey lines, leaving plot signs clear after purchases",()=>{
  const palettes=new Set();
  for(const field of fields){
    const grove=fieldLayout([field]);
    palettes.add([...new Set(grove.filter(p=>p.part==="spires").map(p=>p.color))].sort().join("/"));
    const root=createLandscape(grove,"plot");
    const matrix=new THREE.Matrix4(),v=new THREE.Vector3();
    for(const mesh of root.children){
      const pos=mesh.geometry.getAttribute("position");
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        for(let j=0;j<pos.count;j++){
          v.fromBufferAttribute(pos,j).applyMatrix4(matrix);
          const dx=Math.abs(v.x-field.x),dz=Math.abs(v.z-field.z);
          assert.ok(dx<field.width/2-.24&&dz<field.depth/2-.24);
          assert.ok(Math.hypot(dx,dz)>3);
        }
      }
      mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
    }
    const remaining=fields.filter(p=>p!==field);
    assert.deepEqual(fieldLayout(remaining),remaining.flatMap(p=>fieldLayout([p])));
  }
  assert.equal(palettes.size,3);
  assert.deepEqual(fieldLayout([]),[]);
});

test("B14 · meadow geometry stays within the starter cost and restores the overview on zoom",()=>{
  const root=createLandscape(fieldLayout(fields),"meadows");
  const cull=landscapeVisibility(root);
  const camera=new THREE.OrthographicCamera(-12,12,8,-8,.1,500);
  function frame(x,z,zoom){
    camera.position.set(x+52,70,z+52);camera.lookAt(x,0,z);camera.zoom=zoom;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    cull(camera);
    let calls=0,triangles=0,casters=0;
    for(const mesh of root.children.filter(m=>m.visible)){
      const n=mesh.geometry.index.count*mesh.count/3;
      calls++;triangles+=n;
      if(mesh.castShadow)casters+=n;
    }
    return {calls,triangles,casters};
  }
  const full=frame(0,0,.15);
  assert.ok(full.calls<=7&&full.triangles<=18128&&full.casters<=12752);
  assert.equal(frame(-26,-17,2).calls,0);
  const flowers=frame(-6,-8,2);
  assert.ok(flowers.triangles>0&&flowers.triangles<full.triangles/3);
  assert.deepEqual(frame(0,0,.15),full);
  for(const m of root.children){m.geometry.dispose();m.material.dispose();m.dispose();}
});
