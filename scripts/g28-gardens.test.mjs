import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import {campusLayout} from "../src/tycoon/engine/campusLayout.ts";
import {createLandscape,fieldLayout,perimeterLayout} from "../src/tycoon/art/landscape.ts";
import {createLandBoundary} from "../src/tycoon/art/parcelLandscape.ts";

function measure(group,inspect){
  let triangles=0,casters=0;
  const point=new T.Vector3(),pose=new T.Matrix4();
  for(const mesh of group.children){
    const geometry=mesh.geometry;
    const cost=mesh.count*geometry.index.count/3;
    triangles+=cost;
    if(mesh.castShadow)casters+=cost;
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      const positions=geometry.getAttribute("position");
      for(let j=0;j<positions.count;j++)inspect(point.fromBufferAttribute(positions,j).applyMatrix4(pose),mesh.name);
    }
    mesh.dispose();mesh.material.dispose();geometry.dispose();
  }
  return {calls:group.children.length,triangles,casters};
}

test("G2.8 · perimeter canopies join their stems, leave all road termini clear and stay below the old triangle budgets",t=>{
  for(const n of [1,2]){
    const {cols,rows}=campusLayout(n);
    const w=cols*1.2,d=rows*1.2;
    const pieces=perimeterLayout(w*2,d*2);
    const group=createLandscape(pieces,"perimeter");
    const species=new Set(["canopy","pinus","cypress"]);
    const crowns=pieces.filter(p=>species.has(p.part));
    const bases=pieces.filter(p=>p.part==="bed");
    assert.equal(bases.length,crowns.length);
    assert.deepEqual(new Set(crowns.map(p=>p.part)),species);
    // At the trunk axis the lowest lobe of the baked broadleaf sits at
    // -0.403. The pine branches and cypress reach lower than this.
    for(const crown of crowns){
      const stem=pieces.find(p=>p.part==="trunk"&&p.x===crown.x&&p.z===crown.z);
      assert.ok(stem&&stem.y+stem.sy/2>=crown.y-.402*crown.sy,crown.part);
    }
    const ends=[[w+12,d+4.2],[-w-12,d+4.2],[w+4.2,d+12],[w+4.2,-d-12]];
    const totals=measure(group,({x,z},name)=>{
      if(name.includes(":shade:"))return;
      for(const [u,v] of ends)assert.ok(Math.hypot(u-x,v-z)>3.15,name+" at road end");
      assert.ok(x>-w-16.5||Math.abs(z)>2.1,name+" at west pier");
    });
    t.diagnostic("Layout "+n+" · "+JSON.stringify(totals));
    assert.ok(totals.calls<=11);
    assert.ok(totals.triangles<=[0,57264,84608][n]);
    assert.ok(totals.casters<=[0,44128,64648][n]);
  }
});

test("G2.8 · every purchasable meadow leaves its central sign and complete survey border clear",t=>{
  for(const n of [1,2]){
    const {cols,rows,parcels}=campusLayout(n);
    const fields=parcels.filter(p=>p.id!=="fondazione").map(({c0,c1,r0,r1})=>({
      x:(c0+c1-cols)*1.2,z:(r0+r1-rows)*1.2,width:(c1-c0)*2.4,depth:(r1-r0)*2.4
    }));
    for(const f of fields){
      const {x,z,width,depth}=f;
      const frame=createLandBoundary(x,z,width,depth);
      const pos=frame.geometry.getAttribute("position"),index=frame.geometry.index;
      assert.ok(index.count<=144*3);
      assert.equal(frame.geometry.getAttribute("color").count,pos.count);
      for(let j=0;j<pos.count;j++){
        const edge=Math.min(width/2-Math.abs(x-pos.getX(j)),depth/2-Math.abs(z-pos.getZ(j)));
        assert.ok(edge>.239&&edge<.561);
      }
      frame.geometry.dispose();frame.material.dispose();
      const parts=fieldLayout([f]);
      assert.ok(parts.length>0);
      measure(createLandscape(parts,"field"),p=>{
        const dx=Math.abs(p.x-x),dz=Math.abs(p.z-z);
        assert.ok(dx<width/2-.56&&dz<depth/2-.56);
        assert.ok(Math.hypot(dx,dz)>3);
      });
    }
    const group=createLandscape(fieldLayout(fields),"meadows");
    const totals=measure(group,()=>{});
    t.diagnostic("Layout "+n+" · "+JSON.stringify(totals));
    assert.ok(totals.calls<=7);
    assert.ok(totals.triangles<=[0,11004,17364][n]);
  }
});
