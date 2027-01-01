import test from "node:test";
import assert from "node:assert/strict";
import {Group,OrthographicCamera,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {staffIdentity,staffTorso,staffWalkStyle} from "../src/tycoon/art/staffIdentity.ts";
import {staffGlbVisibility} from "../src/tycoon/art/staffGlbConfig.ts";
import {createStaffRig,poseStaffRig,poseSeatedStaff} from "../src/tycoon/art/staffRig.ts";
import {ROOM_DOOR_WIDTH} from "../src/tycoon/engine/interiorGeometry.ts";
import {WELFARE_ASSET_SCALE} from "../src/tycoon/art/staffSeat.ts";
import {planTraffic} from "../src/tycoon/art/staffTraffic.ts";

const template=await loadAsset();
const builds=new Map();
for(let i=0;i<500;i++){
  const id="a"+i,key=[staffIdentity(id).body,staffTorso(id).waist,staffWalkStyle(id)].join("/");
  if(!builds.has(key))builds.set(key,id);
}

function actor(id,role){
  const rig=createStaffRig(role,id,"campus","",role==="operator");
  const group=new Group();
  group.add(rig.root);
  return {id,group,rig,role};
}

// StaffSkin merges the selected pieces in armature order. Inspect the
// actual deformed vertices of each item, not the wrist or the mesh bounds.
function vertices({id,role,rig}){
  const visible=staffGlbVisibility(role,id,"campus","",rig.root.userData.repairKit);
  let start=0;
  for(const part of template.scene.getObjectByName("StaffArmature").children){
    if(!part.isSkinnedMesh||!visible[part.name])continue;
    const end=start+part.geometry.attributes.position.count;
    if(part.name.startsWith("Prop_"))return {start,end};
    start=end;
  }
  assert.fail("Missing prop for "+role);
}

test("ANIM.3 · loaded hands keep all 36 builds inside the door on a straight passage",async t=>{
  assert.equal(builds.size,3*4*3);
  const a={x:0,z:0},b={x:0,z:2.4,room:"inside"};
  const route=planTraffic([{id:"lane",start:a,path:[a,b],end:b}]).get("lane");
  const sill=route.knots.find(k=>k.t===route.doors[0].t);
  const limit=ROOM_DOOR_WIDTH/2-Math.abs(sill.x)-.025;
  for(const role of ["qa","commercial","operator"]){
    const layer=new StaffGlbLayer(new Group());
    t.after(()=>layer.dispose());
    assert.ok(await layer.load());
    const people=Array.from(builds.values(),id=>actor(id,role));
    const ranges=people.map(vertices);
    const v=new Vector3(),sign=role==="operator"?-1:1;
    let min=Infinity,max=0;
    for(let i=0;i<36;i++){
      for(const p of people){
        poseStaffRig(p.rig,i<27?"walking":"idle",i/30,i*.1);
        if(i<27)p.group.position.z+=.02;
      }
      layer.update(people,1/30,false,1);
      for(const [j,p] of people.entries()){
        const inst=layer.instances.get(p.id);
        assert.equal(inst.occupiedHand,sign<0?"R":"L");
        inst.root.updateMatrixWorld(true);
        const mesh=inst.pickMeshes[0],{start,end}=ranges[j];
        for(let k=start;k<end;k++){
          const x=sign*mesh.getVertexPosition(k,v).applyMatrix4(mesh.matrixWorld).x;
          min=Math.min(min,x);max=Math.max(max,x);
        }
      }
    }
    assert.ok(max<limit,role+" through jamb "+max);
    assert.ok(min>.17,role+" too far into thigh "+min);
  }
});

test("ANIM.3 · a seated actor releases the prop, interrupted clips do not lift the hips on the next sit",async t=>{
  for(const [role,id] of [["commercial","a43"],["operator","a6"],["qa","a23"]]){
    const seat=async prior=>{
      const layer=new StaffGlbLayer(new Group());
      t.after(()=>layer.dispose());
      assert.ok(await layer.load());
      const a=actor(id,role);
      const frame=(b,dt)=>{
        poseSeatedStaff(a.rig,"tavolo-mensa",.32*WELFARE_ASSET_SCALE,b,1,false,.5);
        layer.update([a],dt,false,dt?1:0);
        const inst=layer.instances.get(id);
        assert.equal(inst.occupiedHand,null);
        return inst;
      };
      if(prior)assert.equal(frame(1,0).currentClip,"Sit_Work");
      frame(.24,0);
      const seated=frame(.48,.04);
      assert.equal(seated.currentClip,"Sit");
      const hips=seated.skeleton.getBoneByName("Hips").position.toArray();
      poseStaffRig(a.rig,"walking",2,0);
      layer.update([a],0,false,0);
      const inst=layer.instances.get(id);
      assert.equal(inst.occupiedHand,role==="operator"?"R":"L");
      const joints=["UpperArm","Forearm","Hand","Fingers"].map(s=>inst.skeleton.getBoneByName(s+inst.occupiedHand));
      const snapshot=()=>joints.flatMap(b=>b.quaternion.toArray());
      const paused=snapshot();
      const away=new OrthographicCamera(-1,1,1,-1,.1,10);
      away.position.set(45,0,3);away.updateMatrixWorld(true);
      layer.update([a],.5,false,0,away);
      assert.equal(layer.frameStats().posed,0);
      for(let i=0;i<6;i++)layer.update([a],.5,false,0);
      assert.deepEqual(snapshot(),paused);
      return hips;
    };
    assert.deepEqual(await seat(true),await seat(false));
  }
});

test("ANIM.3 · a paused one-handed gesture cannot accumulate twist on the loaded side",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const cast=[actor("a4","qa"),actor("a6","commercial"),actor("a23","operator")];
  const snapshot=()=>cast.flatMap(a=>{
    const inst=layer.instances.get(a.id);
    assert.ok(inst.occupiedHand);
    return ["UpperArm","Forearm","Hand","Fingers"].flatMap(s=>
      inst.skeleton.getBoneByName(s+inst.occupiedHand).quaternion.toArray());
  });
  for(const p of cast)poseStaffRig(p.rig,"idle",1,0,{
    gesture:"rest",strength:0,task:{activity:"point",phase:.7,strength:1},
  });
  layer.update(cast,.04,false,1);
  const before=snapshot();
  for(let i=0;i<8;i++)layer.update(cast,.1,false,0);
  assert.ok(snapshot().every((value,i)=>Math.abs(value-before[i])<1e-10));
});
