import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Color,Raycaster,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {ROOM_ART} from "../src/tycoon/art/direction.ts";
import {createRoomEnvelope,DOOR_WIDTH,SHELL_SIDES} from "../src/tycoon/art/roomEnvelope.ts";
import {ROOM_TILE_SIZE} from "../src/tycoon/engine/interiorGeometry.ts";

const {ROOMS}=load("src/tycoon/model.ts");
const ray=new Raycaster(),down=new Vector3(0,-1,0);
function top(meshes,x){
  ray.set(new Vector3(x,.48,0),down);
  return ray.intersectObjects(meshes,false)[0];
}
function release(root){
  const materials=new Set(),geometries=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    if(m.isInstancedMesh)m.dispose();
    materials.add(m.material);
    geometries.add(m.geometry);
  });
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
}
test("G2.7 · both door marks and wall caps show the actual upgrade after a cut, without new draws",t=>{
  let cases=0;
  for(const [index,{type,w,h}] of ROOMS.entries()){
    const width=w*ROOM_TILE_SIZE,depth=h*ROOM_TILE_SIZE;
    const side=SHELL_SIDES[index%4];
    const tiles=index%2?h:w;
    const offset=tiles%2?0:ROOM_TILE_SIZE/2;
    const maxLevel=type==="verification"||type==="automation"||type==="energycenter"?1:3;
    const finishes=new Set(),counts=new Set();
    for(let level=1;level<=maxLevel;level++){
      const tag=type+" L"+level;
      const door={side,offset},height=1.65+.32*(level-1),online=level!==2;
      const shell=createRoomEnvelope({level,roomType:type,width,depth,door,height,windows:true,online,accent:ROOM_ART[type].trim});
      const {root}=shell;
      try{
        const wall=root.getObjectByName("envelope-"+side);
        const plinth=wall.getObjectByName("cutaway");
        const opposite=root.getObjectByName("envelope-"+SHELL_SIDES[(index+2)%4]);
        // Wall-local rays before updating world transforms, including the hidden upper part.
        for(const k of [-1,1]){
          const signal=top(plinth.children,offset+k*(DOOR_WIDTH/2+.119));
          assert.ok(signal&&signal.point.y>.32,tag);
          const paint=new Color().fromBufferAttribute(signal.object.geometry.attributes.color,signal.face.a);
          assert.equal(paint.g>paint.r,online,tag+" status");
          for(let i=0;i<3;i++){
            const x=offset+k*(.54-i*.128),threshold=top(plinth.children,x);
            assert.ok(threshold&&threshold.point.y<=.01,tag+" flush threshold");
            const expected=i<level?.010:.008;
            assert.ok(Math.abs(threshold.point.y-expected)<1e-7,tag+" visible stripes");
          }
        }
        // Uninterrupted runs must still be identifiable in the absence of a portal.
        const cap=top(opposite.getObjectByName("cutaway").children,0);
        const tint=new Color().fromBufferAttribute(cap.object.geometry.attributes.color,cap.face.a);
        finishes.add(tint.getHex());
        for(const x of [offset-.649,offset,offset+.649])for(const y of [.015,.33,1.43]){
          ray.set(new Vector3(x,y,.23),new Vector3(0,0,-1));
          assert.equal(ray.intersectObject(wall,true).length,0,tag+" opening");
        }
        counts.add(root.getObjectsByProperty("isMesh",true).length);
        root.updateMatrixWorld(true);
        for(const heading of [1,3,5,7]){
          shell.setViewAngle(heading*Math.PI/4);
          assert.equal(root.userData.cutaways.length,2,tag);
          assert.equal(plinth.visible,true);
          root.traverseVisible(mesh=>{
            if(!mesh.isMesh)return;
            const b=new Box3().setFromObject(mesh);
            assert.ok(b.max.y<=.5||mesh.parent.name==="upper",tag+" cut");
            assert.ok(b.min.x>=width/2-.28||b.max.x<=-width/2+.28||
              b.min.z>=depth/2-.28||b.max.z<=-depth/2+.28,tag+" no overhead geometry");
          });
        }
        cases++;
      }finally{release(root);}
    }
    assert.equal(finishes.size,maxLevel,type+" cap finishes");
    assert.equal(counts.size,1,type+" shared materials");
  }
  t.diagnostic(cases+" room/level combinations in four views");
});
