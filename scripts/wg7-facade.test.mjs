import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {doorwayLabelBounds,roomLabelAnchors} from "../src/tycoon/art/roomReadability.ts";
import {ROOM_ART} from "../src/tycoon/art/direction.ts";
import {createRoomEnvelope,DOOR_WIDTH,SHELL_SIDES} from "../src/tycoon/art/roomEnvelope.ts";
import {benchConsole} from "../src/tycoon/art/benchConsole.ts";
import {entranceAudit} from "../src/tycoon/engine/interiorGeometry.ts";
import {createRoomDecor} from "../src/tycoon/art/roomDecor.ts";

function release(root){
  const materials=new Set(),geometries=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    if(m.isInstancedMesh)m.dispose();
    materials.add(m.material);geometries.add(m.geometry);
  });
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
const down=new THREE.Vector3(0,-1,0),ray=new THREE.Raycaster();
const width=7.2,depth=4.8;
const room=(roomType,level,door,online=true)=>({
  roomType,level,width,depth,door,online,accent:ROOM_ART[roomType].trim,
  height:1.65+.32*(level-1),windows:true,occupied:[],
});

test("WG7 · every department leaves the entrance clear when raised or cut",()=>{
  let id=0;
  for(const type of Object.keys(ROOM_ART))for(const level of [1,2,3]){
    const side=SHELL_SIDES[id++%4],offset=(side==="N"||side==="S"?width:depth)/2-1.2;
    const plan=room(type,level,{side,offset});
    const {root,setViewAngle}=createRoomEnvelope(plan);
    try{
      const wall=root.getObjectByName("envelope-"+side);
      // Raycast the entire physical cross-section, including invisible upper
      // geometry. A gap in a cutaway alone would mask a blocked real door.
      for(const x of [-.649,0,.649])for(const y of [.03,.28,.7,1.42]){
        ray.set(new THREE.Vector3(offset+x,y,.2),new THREE.Vector3(0,0,-1));
        for(const group of wall.children)assert.equal(ray.intersectObjects(group.children,false).length,0,type+" "+side);
      }
      const panels=root.getObjectsByProperty("isMesh",true);
      for(const angle of [1,3,5,7]){
        setViewAngle(angle*Math.PI/4);
        const cuts=root.userData.cutaways;
        assert.equal(cuts.length,2);
        for(const s of SHELL_SIDES){
          const host=root.getObjectByName("envelope-"+s);
          const base=host.getObjectByName("cutaway");
          assert.ok(base.visible);
          assert.equal(host.getObjectByName("upper").visible,!cuts.includes(s));
          assert.ok(base.children.every(mesh=>mesh.geometry.boundingBox.max.y<=.34));
        }
      }
      assert.deepEqual(root.getObjectsByProperty("isMesh",true),panels);
    }finally{release(root)}
  }
});

test("WG7 · door status remains on both low posts and follows the actual operating state",()=>{
  for(const online of [true,false])for(const side of SHELL_SIDES){
    const {root}=createRoomEnvelope(room("pilot",1,{side,offset:-1.2},online));
    try{
      const base=root.getObjectByName("envelope-"+side).getObjectByName("cutaway");
      for(const k of [-1,1]){
        ray.set(new THREE.Vector3(-1.2+k*(DOOR_WIDTH/2+.119),.45,0),down);
        const hit=ray.intersectObjects(base.children,false)[0];
        assert.ok(hit&&hit.point.y>.32);
        const rgb=new THREE.Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a);
        assert.equal(rgb.g>rgb.r,online);
      }
    }finally{release(root)}
  }
});

test("WG7 · a hall with no corridor has no door sill or landing",()=>{
  for(const type of ["hq","pilot","qc","warehouse","gown","canteen"]){
    const plan=room(type,3,undefined,false);
    const {root}=createRoomEnvelope(plan);
    const decor=createRoomDecor(plan);
    try{
      assert.equal(decor.mat,null);
      for(const wall of root.children){
        const base=wall.getObjectByName("cutaway");
        ray.set(new THREE.Vector3(0,.5,0),down);
        const hit=ray.intersectObjects(base.children,false)[0];
        assert.ok(hit&&hit.point.y>.29);
      }
    }finally{release(root);decor.floorProps.forEach(release)}
  }
});

test("WG7 · accessible bench stays in the reserved slot at every door position",()=>{
  let kept=0,shortened=0,omitted=0;
  for(const width of [4.8,7.2,9.6])for(const side of SHELL_SIDES){
    const length=side==="N"||side==="S"?width:depth;
    for(let offset=1.2-length/2;offset<length/2;offset+=2.4){
      const site={minX:-width/2,maxX:width/2,minZ:-depth/2,maxZ:depth/2};
      const bench={x:-width*.22,z:-depth/2+.37,width:Math.min(1.4,width*.45),depth:.38};
      const group=benchConsole({width,depth,door:{side,offset},roomType:"gown"},bench,true);
      if(!group){omitted++;continue}
      try{
        const bounds=new THREE.Box3().setFromObject(group);
        const b={minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z};
        assert.ok(entranceAudit(site,side,offset,[b]).clear);
        assert.ok(b.minX>=bench.x-bench.width/2-1e-6&&b.maxX<=bench.x+bench.width/2+1e-6);
        assert.ok(b.minZ>=bench.z-bench.depth/2-1e-6&&b.maxZ<=bench.z+bench.depth/2+1e-6);
        assert.ok(bounds.max.y>.93&&bounds.min.y<.161);
        assert.equal(group.children.length,1);
        if(b.maxX-b.minX<bench.width-.01)shortened++;
        else kept++;
      }finally{release(group)}
    }
  }
  assert.ok(kept&&shortened&&omitted);
});


test("WG7 · labels reserve only the real door and move clear of its screen projection",()=>{
  for(const side of SHELL_SIDES){
    const ns=side==="N"||side==="S",dir=side==="W"||side==="N"?-1:1;
    const floor=doorwayLabelBounds(12,9,width,depth,{side,offset:1.2});
    const pivot=()=>new THREE.Vector3(12+(ns?1.2:dir*width/2),.17,9+(ns?dir*depth/2:1.2));
    assert.ok(floor.containsPoint(pivot()));
    assert.ok(!floor.containsPoint(new THREE.Vector3(12,.17,9)));
    for(let i=0;i<4;i++){
      const view=new THREE.OrthographicCamera(-12,12,10,-10,.1,100);
      const heading=(2*i+1)*Math.PI/4;
      view.position.set(12+30*Math.sin(heading),27,9+30*Math.cos(heading));
      view.lookAt(12,0,9);view.updateMatrixWorld(true);
      const bounds=floor.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
      const d={x:360+180*(bounds.min.x+bounds.max.x),y:300-150*(bounds.min.y+bounds.max.y),
        width:(bounds.max.x-bounds.min.x)*360,height:(bounds.max.y-bounds.min.y)*300};
      const anchors=roomLabelAnchors({...d,width:110,height:27.5},{x:360,y:300,width:238,height:185},{x:360,y:300,width:720,height:600},[d]);
      assert.ok(anchors.length>0);
      for(const a of anchors)assert.ok(Math.abs(a.x-d.x)>=55+d.width/2||Math.abs(a.y-d.y)>=13.75+d.height/2);
    }
  }
});

test("WG7 · a busy room keeps its status below the near wall when the door blocks the far wall",()=>{
  const area={x:170,y:210,width:190,height:120};
  const label={x:170,y:172,width:108,height:26};
  const safe={x:170,y:210,width:320,height:400};
  const blocked=[{...area,height:182}];
  const positions=roomLabelAnchors(label,area,safe,blocked);
  assert.equal(positions.length,0);
  blocked[0].height=120;
  assert.deepEqual(roomLabelAnchors(label,area,safe,blocked)[0],{x:170,y:132});
  blocked.push({x:170,y:140,width:80,height:30});
  assert.deepEqual(roomLabelAnchors(label,area,safe,blocked)[0],{x:170,y:288});
});
