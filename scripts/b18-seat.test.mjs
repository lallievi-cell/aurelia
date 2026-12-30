import assert from "node:assert/strict";
import test from "node:test";
import {Box3,Group,Raycaster,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig} from "../src/tycoon/art/staffRig.ts";
import {poseServiceGesture} from "../src/tycoon/art/staffServiceGesture.ts";
import {createInterviewSeat,poseInterviewSeat} from "../src/tycoon/art/interviewSeat.ts";

await loadAsset();

function dispose(seat){
  seat.geometry.dispose();
  seat.material.dispose();
}

test("B18 · the temporary HR chair renders in one draw and stays inside its route footprint",t=>{
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const center=new Vector3(-34,.16,-14);
    const seat=createInterviewSeat(center,angle);
    t.after(()=>dispose(seat));
    assert.equal(seat.children.length,0);
    assert.ok(!Array.isArray(seat.material)&&seat.material.vertexColors);
    const g=seat.geometry;
    assert.ok(g.index.count/3<=1300);
    assert.equal(g.attributes.color.count,g.attributes.position.count);
    assert.ok([...g.attributes.normal.array].every(Number.isFinite));
    const box=new Box3().setFromObject(seat);
    assert.ok(Math.abs(box.min.y-center.y)<1e-6);
    assert.ok(box.max.y-center.y<.57);
    const front=new Vector3(Math.sin(angle),0,Math.cos(angle));
    for(let i=0;i<g.attributes.position.count;i++){
      const v=seat.localToWorld(new Vector3().fromBufferAttribute(g.attributes.position,i)).sub(center);
      assert.ok(Math.abs(v.dot(front))<.23);
      assert.ok(Math.abs(v.x*front.z-v.z*front.x)<.25);
    }
  }
});

async function candidate(t,id){
  const rig=createStaffRig("commercial",id,"campus","",false,"",false);
  rig.root.userData.visitor=true;
  const group=new Group(),stage=new Group(),layer=new StaffGlbLayer(stage);
  group.add(rig.root);
  group.position.set(-34,.16,-14);
  group.rotation.y=Math.PI/2;
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const frame=(call,side=1,reduced=false,blend=1,dt=0)=>{
    poseInterviewSeat(rig,blend,.9,reduced,call,side);
    layer.update([{id,rig,role:rig.role,group}],dt,reduced,dt?1:0);
    stage.updateMatrixWorld(true);
    return layer.instances.get(id);
  };
  return {rig,group,frame,layer};
}

test("B18 · the seated guest rests on the cushion and keeps both soles on the floor",async t=>{
  for(const id of ["p5","p26","p27"]){
    const {rig,group,frame}=await candidate(t,id);
    const seat=createInterviewSeat(group.position,group.rotation.y);
    t.after(()=>dispose(seat));
    const a=frame(0);
    assert.equal(a.currentClip,"Sit");
    assert.equal(a.marker.visible,false);
    seat.updateMatrixWorld(true);
    const p=new Vector3(),ray=new Raycaster(group.position.clone().add(new Vector3(0,1,0)),new Vector3(0,-1,0));
    const top=seat.worldToLocal(ray.intersectObject(seat)[0].point).y;
    const mesh=a.pickMeshes[0],soles=[Infinity,Infinity];
    let bottom=Infinity;
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      seat.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,p)));
      if(Math.abs(p.z)<.10)bottom=Math.min(bottom,p.y);
      const side=p.x>0?1:0;
      soles[side]=Math.min(soles[side],p.y);
    }
    assert.ok(Math.abs(bottom-top)<.005,"seat contact for "+id);
    assert.ok(soles.every(y=>Math.abs(y)<.005));
    for(const sole of rig.root.getObjectsByProperty("name","staff-shoe-sole")){
      const y=seat.worldToLocal(sole.localToWorld(new Vector3(0,-.5,0))).y;
      assert.ok(Math.abs(y)<.005);
    }
  }
});

test("B18 · answer the call without moving hands to the desk, changing the seat or sliding feet",async t=>{
  const {rig,frame}=await candidate(t,"p27");
  const a=frame(0),bone=name=>a.skeleton.getBoneByName(name);
  const position=node=>node.getWorldPosition(new Vector3());
  const still=["HandL","HandR","FootL","FootR","Hips"].map(bone)
    .concat(rig.arms.map(a=>a.end),rig.legs.map(l=>l.end));
  const initial=still.map(position),head=bone("Head"),home=head.quaternion.clone();
  for(const side of [-1,1]){
    frame(.23,side);
    const chin=head.rotation.x,tilt=rig.head.rotation.x;
    assert.ok(a.gaze.position.x*side>.004);
    frame(.55,side);
    assert.ok(head.rotation.y*side>.44&&rig.head.rotation.y*side>.44);
    assert.ok(head.rotation.x>chin+.22&&rig.head.rotation.x>tilt+.22);
    assert.equal(rig.root.userData.serviceGesture.kind,"confirm");
    for(let i=0;i<10;i++)frame(.55,side);
    still.forEach((node,i)=>assert.ok(position(node).distanceTo(initial[i])<1e-6));
    frame(1,side);
    assert.ok(home.angleTo(head.quaternion)<1e-6);
    assert.equal(rig.root.userData.serviceGesture,null);
  }
  frame(.5,-1,true);
  assert.equal(rig.root.userData.serviceGesture,null);
  assert.ok(home.angleTo(head.quaternion)<1e-6);
  frame(.5,1,false,.05);
  assert.equal(rig.root.userData.serviceGesture,null);
  assert.notEqual(a.currentClip,"Sit");
});

test("B18 · the call cannot interrupt staff taking a break or follow a guest out",()=>{
  const rig=createStaffRig("operator","p2","campus");
  poseInterviewSeat(rig,1,1,false,.5,1);
  assert.equal(rig.root.userData.serviceGesture,null);
  rig.root.userData.visitor=true;
  poseInterviewSeat(rig,1,1,false,.50,1);
  assert.equal(rig.root.userData.serviceGesture.kind,"confirm");
  poseServiceGesture(rig,{kind:"greet",progress:.5,side:1});
  assert.equal(rig.root.userData.serviceGesture,null);
  poseStaffRig(rig,"walking",.3,.1);
  poseServiceGesture(rig,{kind:"confirm",progress:.5,side:1});
  assert.equal(rig.root.userData.serviceGesture,null);
  assert.equal(rig.root.userData.seatKind,null);
});
