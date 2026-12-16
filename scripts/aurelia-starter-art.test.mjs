import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { STARTER_ASSETS, createStarterAsset, hasStarterAsset, auditStarterCoverage } from "../src/tycoon/art/starterAssets.ts";

for(const [id,meta] of Object.entries(STARTER_ASSETS)){
  test(id+" — bounds, owned resources and state across all levels",()=>{
    for(let n=1;n<=meta.maxLevel;n++){
      const asset=createStarterAsset(id,n);
      try{
        asset.root.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(asset.root);
        const size=box.getSize(new THREE.Vector3());
        assert.ok(size.x>0.6&&size.x<=1.85,id+" width "+size.x);
        assert.ok(size.z>0.5&&size.z<=1.55,id+" depth "+size.z);
        assert.ok(size.y>0.8&&size.y<=2.15,id+" height "+size.y);
        assert.ok(Math.abs(box.min.y)<.06,id+" floor pivot");
        assert.ok(box.min.x>=-.94&&box.max.x<=.94&&box.min.z>=-.8&&box.max.z<=.8);
        const materials=new Set(),geometries=new Set();let meshes=0,triangles=0;
        asset.root.traverse(m=>{if(m.isMesh){
          meshes++;geometries.add(m.geometry);materials.add(m.material);
          triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
        }});
        assert.ok(meshes>=15&&meshes<=95,id+" mesh count "+meshes);
        assert.ok(triangles<=85000,id+" triangle budget "+triangles);
        assert.ok(materials.size<=13,id+" material budget");
        assert.ok(geometries.size<meshes,id+" repeated components should reuse geometry");
        asset.pose("working",1.25);
        assert.ok([...materials].some(m=>m.emissiveIntensity>=.5),"active lamp");
        asset.pose("offline",2);
        assert.ok([...materials].some(m=>m.color.getHexString()==="b34b43"),"offline lamp");
        assert.ok(![...materials].some(m=>m.emissiveIntensity>=.5),"offline cannot glow as working");
        let gDisposals=0,mDisposals=0;
        for(const g of geometries)g.addEventListener("dispose",()=>gDisposals++);
        for(const m of materials)m.addEventListener("dispose",()=>mDisposals++);
        asset.dispose();asset.dispose();
        assert.equal(gDisposals,geometries.size);assert.equal(mDisposals,materials.size);
        assert.equal(asset.root.children.length,0);
      }finally{asset.dispose();}
    }
  });
}
test("asset lookup and honest coverage audit",()=>{
  assert.equal(hasStarterAsset("reattore"),true);
  assert.equal(hasStarterAsset("toString"),false);
  assert.equal(hasStarterAsset("unknown"),false);
  const c=auditStarterCoverage([...Object.entries(STARTER_ASSETS).map(([id,m])=>({id,room:m.room})),{id:"legacy",room:"warehouse"}]);
  assert.equal(c.prototypeIds.length,5);assert.deepEqual(c.remainingIds,["legacy"]);
  assert.deepEqual(c.orphanIds,[]);assert.deepEqual(c.wrongRoomIds,[]);
});
test("reactor motion respects supplied work state; instances do not share owned resources",()=>{
  const a=createStarterAsset("reattore",1),b=createStarterAsset("reattore",99);
  try{
    const rotor=a.root.children.find(x=>x.isGroup);
    assert.ok(rotor);
    a.pose("working",2);const angle=rotor.rotation.y;
    assert.ok(angle>0);
    a.pose("idle",20);assert.equal(rotor.rotation.y,angle);
    a.pose("offline",30);assert.equal(rotor.rotation.y,angle);
    const ma=a.root.children.find(x=>x.isMesh),mb=b.root.children.find(x=>x.isMesh);
    assert.notEqual(ma.geometry,mb.geometry);assert.notEqual(ma.material,mb.material);
    assert.ok(new THREE.Box3().setFromObject(b.root).max.y>new THREE.Box3().setFromObject(a.root).max.y);
  }finally{a.dispose();b.dispose();}
});

import { SAMPLE_LAYOUT, createSampleRoom } from "../src/tycoon/art/sampleRooms.ts";
for(const kind of ["pilot","qc"]){
  test(kind+" room — nonoverlapping stations, cutaway and owned resources",()=>{
    const room=createSampleRoom(kind);
    try{
      const layout=SAMPLE_LAYOUT[kind],shell=room.root.children[0];
      const stations=room.root.children.slice(1);
      assert.equal(stations.length,layout.stations.length);
      room.root.updateMatrixWorld(true);
      const bounds=stations.map(station=>new THREE.Box3().setFromObject(station));
      for(let i=0;i<bounds.length;i++){
        const a=bounds[i];
        assert.ok(a.min.x>=-layout.w*1.2+.18&&a.max.x<=layout.w*1.2-.18);
        assert.ok(a.min.z>=-layout.h*1.2+.18&&a.max.z<0,"front aisle stays unobstructed");
        for(let j=i+1;j<bounds.length;j++)assert.equal(a.intersectsBox(bounds[j]),false,"stations overlap");
      }
      const walls=shell.children.filter(o=>o.isGroup);
      assert.equal(walls.length,4);
      room.setViewAngle(Math.PI/4);const first=walls.map(w=>w.visible);
      assert.equal(first.filter(Boolean).length,2);
      room.setViewAngle(Math.PI*1.25);
      assert.deepEqual(walls.map(w=>w.visible),first.map(v=>!v));
      room.pose("working",1.25);room.pose("offline",2);
      const geometries=new Set(),materials=new Set();
      room.root.traverse(m=>{if(m.isMesh){geometries.add(m.geometry);materials.add(m.material);}});
      let gc=0,mc=0;
      geometries.forEach(g=>g.addEventListener("dispose",()=>gc++));
      materials.forEach(m=>m.addEventListener("dispose",()=>mc++));
      room.dispose();room.dispose();
      assert.equal(gc,geometries.size);assert.equal(mc,materials.size);
    }finally{room.dispose();}
  });
}
