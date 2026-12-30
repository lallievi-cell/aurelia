import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import {createRoomEnvelope, cutawaySide, SHELL_SIDES} from "../src/tycoon/art/roomEnvelope.ts";
import {foundingFloor, isFoundingRoom} from "../src/tycoon/art/foundingFloor.ts";
import {attachWallDecor,wallDecorCandidates} from "../src/tycoon/art/roomDecor.ts";
import {DECOR_CATALOG,decorZoneBlock} from "../src/tycoon/engine/roomComfort.ts";
import * as badges from "../src/tycoon/art/foundingBadges.generated.ts";

const types=["hq","pilot","qc","plant","discovery","warehouse"];
test("B12 · six distinct enamel designs keep their layers and outward face",()=>{
  assert.equal(Object.keys(badges).length,6);
  for(const [key,{xyz,index,paint,palette}] of Object.entries(badges)){
    assert.equal(index.length,paint.length*3);
    assert.ok(paint.length>12&&paint.length<=175,key);
    assert.ok(new Set(paint).size>=3&&paint.every(i=>palette[i]),key);
    const v=i=>new T.Vector3().fromArray(xyz,index[i]*3);
    for(let i=0;i<index.length;i+=3){
      const cross=v(i+1).sub(v(i)).cross(v(i+2).sub(v(i)));
      assert.ok(cross.lengthSq()>0&&cross.z>=0,key+" has an inward or collapsed surface");
    }
  }
});
test("B12 · one floor mesh, six patterns and a clear threshold on all four sides",()=>{
  const patterns=new Set();
  for(const type of types){
    assert.ok(isFoundingRoom(type));
    for(const [width,depth] of [[4.8,4.8],[7.2,9.6],[12,7.2]]){
      for(const side of [...SHELL_SIDES,undefined]){
        const floor=foundingFloor(type,width,depth,side);
        const {position:p,color}=floor.geometry.attributes;
        assert.ok(floor.isMesh&&floor.children.length===0&&floor.material.vertexColors);
        assert.equal(color.count,p.count);
        assert.ok(p.count>0&&p.count/3<=760);
        if(!side&&width===4.8)patterns.add(p.array.join());
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),z=p.getZ(i);
          const inset={N:z+depth/2,S:depth/2-z,E:width/2-x,W:width/2+x};
          assert.ok(Math.abs(p.getY(i)-.164)<1e-6);
          assert.ok(Math.min(...Object.values(inset))>.26);
          if(side)assert.ok(inset[side]>.69,type+" "+side);
        }
        floor.geometry.dispose();
        floor.material.dispose();
      }
    }
  }
  assert.equal(patterns.size,6);
  for(const other of ["cold","arcade","constructor"])assert.equal(isFoundingRoom(other),false);
});
test("B12 · six wings keep doorways clear and hide mounted objects with their host wall",()=>{
  const ray=new T.Raycaster();
  for(const roomType of types)for(const level of [1,2,3])for(const [i,side] of SHELL_SIDES.entries()){
    const width=level===1?4.8:9.6,depth=level===1?4.8:7.2;
    const offset=((side==="N"||side==="S"?width:depth)/2-1.2)*(i%2?1:-1);
    const item=DECOR_CATALOG.find(d=>d.placement==="wall"&&!decorZoneBlock(roomType,d));
    const o={roomType,width,depth,level,door:{side,offset},height:1.65+.32*(level-1),online:true,
      windows:roomType!=="warehouse",occupied:[],accent:0x84b0cc,extraDecor:[item.id]};
    const host=SHELL_SIDES[(i+1)%4];
    const slot=wallDecorCandidates(o,item.id).find(p=>p.side===host);
    assert.ok(slot,roomType+" level "+level);
    const {root,setViewAngle}=createRoomEnvelope(o);
    const wall=root.getObjectByName("envelope-"+side);
    for(const y of [.35,.51,.95,1.3])for(const dx of [-.64,0,.64]){
      ray.set(new T.Vector3(offset+dx,y,.25),new T.Vector3(0,0,-1));
      assert.equal(ray.intersectObject(wall,true).length,0,roomType+" doorway "+side);
    }
    for(const mesh of root.getObjectsByProperty("isMesh",true)){
      if(mesh.isInstancedMesh)continue;
      const n=mesh.geometry.attributes.normal;
      const vec=new T.Vector3();
      for(let j=0;j<n.count;j++)assert.ok(Math.abs(vec.fromBufferAttribute(n,j).length()-1)<1e-5,roomType);
    }
    attachWallDecor(root,{...o,manualPoses:{0:{side:host,x:slot.x}}});
    const mounted=root.getObjectsByProperty("type","Group").find(g=>g.userData.ownedIndex===0);
    assert.equal(mounted.parent.parent.name,"envelope-"+host);
    for(const octant of [1,3,5,7]){
      const angle=octant*Math.PI/4;
      setViewAngle(angle);
      assert.equal(mounted.parent.visible,!cutawaySide(host,angle));
      assert.equal(root.userData.cutaways.length,2);
    }
    const materials=new Set(),geometries=new Set();
    root.traverse(m=>{
      if(!m.isMesh)return;
      if(m.isInstancedMesh)m.dispose();
      materials.add(m.material);
      geometries.add(m.geometry);
    });
    for(const m of [...materials,...geometries])m.dispose();
  }
});
