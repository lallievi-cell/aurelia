import assert from "node:assert/strict";
import test from "node:test";
import { Group,OrthographicCamera,Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig,poseStaffRig,poseCounterStaff,poseSeatedStaff } from "../src/tycoon/art/staffRig.ts";
import { createCafeCup,CUP_RADIUS,CUP_RIM,CUP_BASE } from "../src/tycoon/art/cafeCup.ts";
import { poseCafe } from "../src/tycoon/art/cafeGesture.ts";

await loadAsset();
const position=node=>node.getWorldPosition(new Vector3());
function actor(id,role,x,yaw){
  const rig=createStaffRig(role,id,"campus",""),group=new Group();
  group.add(rig.root);
  group.position.set(x,.16,-14);
  group.rotation.y=yaw;
  return {id,role,group,rig};
}
async function cafe(t,guest=actor("p6","commercial",-34.65,-Math.PI/2)){
  const bar=actor("p5","operator",-35.35,Math.PI/2);
  const stage=new Group(),cup=createCafeCup(),layer=new StaffGlbLayer(stage);
  const target=new Vector3(-35,.86,-14);
  stage.add(cup);
  assert.ok(await layer.load());
  t.after(()=>{layer.dispose();cup.geometry.dispose();cup.material.dispose()});
  const idle=()=>{
    for(const a of [bar,guest]){
      poseCafe(a.rig,a.group,null);
      poseStaffRig(a.rig,"idle",1,0);
    }
  };
  const pose=(a,kind,progress,side=1,point=target)=>poseCafe(a.rig,a.group,{
    kind,role:a===bar?"barista":"guest",progress,cup,target:point,side,
  });
  const update=(reverse=false,dt=1/30,camera)=>{
    layer.update(reverse?[guest,bar]:[bar,guest],dt,false,dt?1:0,camera);
    stage.updateMatrixWorld(true);
  };
  const bone=(a,name)=>layer.instances.get(a.id).skeleton.getBoneByName(name);
  const grip=(a,side=1,fallback=position(cup))=>{
    const palm=a.rig.arms[side>0?1:0].end.children[0];
    assert.ok(position(palm).distanceTo(fallback)<.122,"procedural palm touches the bowl");
    assert.ok(position(bone(a,side>0?"FingersL":"FingersR")).distanceTo(position(cup))<.094,"GLB fingers touch the bowl");
  };
  return {bar,guest,stage,cup,layer,target,idle,pose,update,bone,grip};
}

test("B19 · one cup between two pairs of hands, independent of render order and handedness",async t=>{
  const {bar,guest,stage,cup,target,idle,pose,update,grip}=await cafe(t);
  assert.equal(cup.visible,false);
  assert.ok(cup.geometry.index.count/3<=1000);
  assert.ok(cup.material.vertexColors&&cup.geometry.attributes.color.count===cup.geometry.attributes.position.count);
  for(const side of [-1,1]){
    let before;
    for(let i=0;i<=40;i++){
      idle();
      const p=i/40,owner=i<20?bar:guest;
      for(const a of i%2?[bar,guest]:[guest,bar])pose(a,"handoff",p,side);
      update(Boolean(i%2));
      assert.ok(cup.visible);
      assert.equal(cup.userData.holder,owner===bar?"barista":"guest");
      assert.deepEqual(stage.getObjectsByProperty("name",cup.name),[cup]);
      grip(owner,side);
      if(before)assert.ok(before.distanceTo(position(cup))<.021);
      before=position(cup);
      if(p>=.42&&p<=.58){
        grip(owner===bar?guest:bar,side);
        assert.ok(before.distanceTo(target)<1e-6);
      }
    }
  }
});

test("B19 · shorter reach at the two real exchange samples keeps fingers and wrists on the cup",async t=>{
  for(const [id,role,name,beats] of [
    ["p4","qa","Marco Vitale",[.4809068,.5654412]],
    ["p2","scientist","Chiara Leone",[.49,.5237562]],
  ]){
    const {bar,guest,cup,idle,pose,update,bone,grip}=await cafe(t,actor(id,role,-34.65,-Math.PI/2));
    guest.name=name;
    bar.name="Davide Leone";
    for(const beat of beats){
      idle();
      for(const a of [guest,bar])pose(a,"handoff",beat);
      for(let j=0;j<3;j++){
        update(false,0);
        for(const a of [guest,bar]){
          grip(a);
          assert.ok(position(bone(a,"HandL")).distanceTo(position(cup))<.13);
        }
      }
    }
  }
});

test("B19 · the cup leaves the press, crosses the room level and returns from offscreen",async t=>{
  const {bar,guest,cup,idle,pose,update,grip,bone,layer}=await cafe(t);
  idle();
  pose(guest,"order",.43);
  pose(bar,"order",.43);
  update();
  assert.equal(cup.visible,false);
  const ask=position(bone(guest,"HandL"));
  idle();
  update();
  assert.ok(ask.y-position(bone(guest,"HandL")).y>.19);
  for(let i=0;i<=20;i++){
    idle();
    poseCounterStaff(bar.rig,"espresso",1,i/20);
    pose(bar,"prepare",i/20);
    update();
    assert.ok(position(bone(bar,"Mouth")).distanceTo(position(cup))>.115);
    if(i<=10){
      const local=bar.group.worldToLocal(position(cup));
      assert.ok(Math.abs(local.y-CUP_BASE-.826*.82)<1e-6,"the cup sits on the enamel lip");
      assert.ok(.83-local.z/.82<.465,"the centre of the base stays on the serving side");
    }
    if(i>=10)grip(bar);
  }
  const start=position(cup);
  const camera=new OrthographicCamera(-1,1,1,-1,.1,10);
  camera.updateMatrixWorld(true);
  for(let i=0;i<=15;i++){
    idle();
    bar.group.position.x=-35.35+i*.035;
    poseStaffRig(bar.rig,"walking",.4,i*.13,{gesture:"walk",strength:0,gait:1});
    pose(bar,"carry",i/15);
    update(false,1/30,i===8?camera:undefined);
    assert.equal(layer.instances.get(bar.id).currentClip,"Walk");
    assert.ok(Math.abs(position(cup).y-start.y)<1e-6);
    if(i!==8)grip(bar);
    if(!i)assert.ok(position(cup).distanceTo(start)<1e-6);
  }
  const last=position(cup);
  for(let i=0;i<5;i++)update(false,0);
  assert.ok(last.distanceTo(position(cup))<1e-6);
  grip(bar);
});

test("B19 · cup base touches the table, tipped rim follows the mouth seated and standing",async t=>{
  const {guest,cup,idle,pose,update,grip,bone}=await cafe(t);
  const top=new Vector3(-35.19,.67,-14);
  for(const seated of [true,false])for(const side of [-1,1])for(let i=0;i<=20;i++){
    idle();
    if(seated)poseSeatedStaff(guest.rig,"poltrona",.231,1,.5);
    const progress=i===17?.86:i/20; // Also sample the exact end of the descent.
    pose(guest,"drink",progress,side,top);
    const fallback=position(cup);
    const rim=()=>cup.localToWorld(new Vector3(0,CUP_RIM,-CUP_RADIUS*side));
    if(i>=9&&i<=12)assert.ok(position(guest.rig.face.mouth[0]).distanceTo(rim())<.015);
    update(false,0);
    if(i>=9&&i<=12)assert.ok(position(bone(guest,"Mouth")).distanceTo(rim())<.015);
    if(seated&&(i===3||i===17))assert.ok(Math.abs(position(cup).y-CUP_BASE-top.y)<1e-6);
    grip(guest,side,fallback);
  }
});

test("B19 · cancellation restores the held prop, hand and facial pose, work contacts win",async t=>{
  const {guest,cup,idle,pose,update}=await cafe(t);
  idle();
  const {rig,group}=guest,prop=rig.arms[1].end.children[2];
  const home=prop.scale.clone(),hand=rig.arms[1].end.quaternion.clone(),head=rig.head.quaternion.clone();
  pose(guest,"drink",.55);
  update();
  assert.ok(cup.visible&&prop.scale.lengthSq()===0);
  poseCafe(rig,group,null);
  assert.ok(!cup.visible&&prop.scale.equals(home));
  assert.ok(hand.equals(rig.arms[1].end.quaternion)&&head.equals(rig.head.quaternion));
  for(const data of [{workContact:{}},{visitor:true},{seatKind:"lesson"}]){
    Object.assign(rig.root.userData,data);
    pose(guest,"carry",.4);
    assert.ok(!cup.visible&&!rig.root.userData.cafeGesture);
    delete rig.root.userData[Object.keys(data)[0]];
  }
});
