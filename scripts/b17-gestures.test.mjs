import assert from "node:assert/strict";
import test from "node:test";
import { Group, OrthographicCamera, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig, poseSeatedStaff } from "../src/tycoon/art/staffRig.ts";
import { poseServiceGesture } from "../src/tycoon/art/staffServiceGesture.ts";
import { createOfficeGuest } from "../src/tycoon/art/officeGuest.ts";
import { poseWorkContact, workContactApproach } from "../src/tycoon/art/staffWorkContact.ts";
import { EQUIPMENT_WORLD_SCALE } from "../src/tycoon/engine/interiorGeometry.ts";

await loadAsset();

const cue=(kind,side=1,progress=.46)=>({kind,side,progress});
const local=(frame,node)=>frame.worldToLocal(node.getWorldPosition(new Vector3()));
const bone=(a,name)=>a.skeleton.getBoneByName(name);
const joint=(a,name)=>local(a.root,bone(a,name));
const deskAt=angle=>{
  const desk=new Group();
  desk.scale.setScalar(EQUIPMENT_WORLD_SCALE);
  desk.position.set(-4,.32,6);
  desk.rotation.y=angle;
  return desk;
};

async function stage(t,rig,visitor=false){
  const group=new Group(),world=new Group(),layer=new StaffGlbLayer(world);
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  group.position.set(-3,.18,2);
  group.rotation.y=Math.PI*.7;
  group.add(rig.root);
  rig.root.userData.visitor=visitor;
  const actor={id:rig.root.userData.staffId,rig,group,role:rig.role};
  const frame=(action,dt=0,reduced=false,camera)=>{
    poseServiceGesture(rig,reduced?null:action);
    layer.update([actor],dt,reduced,dt?1:0,camera);
    world.updateMatrixWorld(true);
    return layer.instances.get(actor.id);
  };
  return {group,frame,layer};
}

test("B17 · approaching staff wave high, invite low, and keep their case and footing",async t=>{
  for(const [role,repair,free] of [["commercial",false,"R"],["qa",false,"R"],["operator",true,"L"]]){
    const rig=createStaffRig(role,"Host/"+role,"campus","",repair),{frame}=await stage(t,rig);
    poseStaffRig(rig,"working",1,0);
    const a=frame(null),loaded=free==="R"?"L":"R",side=free==="R"?1:-1;
    const hand=which=>joint(a,"Hand"+which);
    const fallback=which=>local(rig.root,rig.arms[which==="R"?0:1].end);
    const grip=hand(loaded),prop=fallback(loaded),foot=joint(a,"FootL");
    const verify=()=>{
      assert.equal(a.occupiedHand,loaded);
      assert.ok(hand(loaded).distanceTo(grip)<1e-6);
      assert.ok(fallback(loaded).distanceTo(prop)<1e-6);
      assert.ok(joint(a,"FootL").distanceTo(foot)<1e-6);
    };
    frame(cue("greet",side)); verify();
    const raised=hand(free),wave=fallback(free);
    frame(cue("invite",side)); verify();
    assert.ok(raised.y>hand(free).y+.06&&raised.z<hand(free).z-.04);
    assert.ok(wave.y>fallback(free).y+.06&&wave.z<fallback(free).z-.04);
    const wrist=hand(free);
    frame(cue("invite",side,.64)); verify();
    assert.ok(Math.abs(hand(free).x)>Math.abs(wrist.x)+.04,"outward sweep");
  }
});

test("B17 · seated candidates and clients keep both palms above the actual desk on quarter turns",async t=>{
  for(const [kind,id,angle] of [["interview","p26",Math.PI/2],["meeting","partner",Math.PI]]){
    const desk=deskAt(angle),guest=createOfficeGuest(desk,kind,"commercial",id,"Ada",id);
    const {rig}=guest,{frame,group}=await stage(t,rig,true);
    group.rotation.y=angle+Math.PI;
    const sample=(n,reduced=false)=>{
      poseServiceGesture(rig,null);
      guest.serve(group,new Vector3(),n/12,reduced,1);
      const action=cue(["greet","invite","wait","confirm"][Math.floor(n/12)%4],1,(n%12)/12);
      const a=frame(action,n?1/12:0,reduced);
      assert.equal(a.marker.visible,false);
      assert.equal(a.occupiedHand,null);
      assert.equal(a.clone.getObjectByName("seat-pencil"),undefined);
      assert.equal(a.currentClip,"Sit");
      for(const node of [...rig.root.getObjectsByProperty("name","staff-hand-palm"),
        ...["HandL","HandR","FingersL","FingersR"].map(name=>bone(a,name))]){
        const v=local(desk,node);
        assert.ok(v.y>=.78&&Math.abs(v.x)<=.32&&Math.abs(v.z)<=.255,
          kind+" "+node.name+" at "+v.toArray());
      }
      return a;
    };
    sample(0,true);
    for(let i=0;i<60;i++)sample(i);
    const a=sample(0),head=bone(a,"Head"),hand=joint(a,"HandL"),sole=joint(a,"FootL");
    frame(cue("greet",-1));
    const pitch=head.rotation.x,tilt=rig.head.rotation.x;
    frame(cue("confirm",-1));
    assert.ok(head.rotation.x>pitch+.23&&rig.head.rotation.x>tilt+.23);
    assert.ok(joint(a,"HandL").distanceTo(hand)<1e-6&&joint(a,"FootL").distanceTo(sole)<1e-6);
  }
});

test("B17 · a courier looks up without releasing the reader, package or terminal",async t=>{
  const rig=createStaffRig("operator","Courier","campus"),desk=deskAt(-Math.PI/2);
  const {frame,group}=await stage(t,rig,true);
  assert.ok(poseWorkContact(rig,group,workContactApproach("accettazione",desk),desk,"accettazione",.38,false));
  const a=frame(null);
  const hands=[...rig.root.getObjectsByProperty("name","staff-hand-palm"),
    ...["HandL","HandR","FingersL","FingersR"].map(name=>bone(a,name))];
  const grip=hands.map(h=>local(desk,h));
  for(const kind of ["wait","greet","confirm","invite"]){
    for(const side of [-1,1]){
      frame(cue(kind,side));
      assert.ok(side*bone(a,"Head").rotation.y>.24&&side*rig.head.rotation.y>.24);
      hands.forEach((h,i)=>assert.ok(local(desk,h).distanceTo(grip[i])<1e-6));
    }
  }
  poseServiceGesture(rig,null);
  assert.ok(poseWorkContact(rig,group,workContactApproach("bilancia",desk),desk,"bilancia",1,false));
  frame(cue("invite"));
  assert.equal(rig.root.userData.serviceGesture,null);
});

test("B17 · a guest anticipates the host, with stable pause, culling, reduced motion and exit",async t=>{
  const rig=createStaffRig("commercial","Visitor","campus","",false,"",false);
  const {frame,layer}=await stage(t,rig,true);
  poseStaffRig(rig,"waiting",.4,0);
  const a=frame(null),head=bone(a,"Head");
  const palm=joint(a,"HandR"),start=head.quaternion.clone(),fallback=rig.head.quaternion.clone();
  const eye=a.gaze.position.x;
  frame(cue("wait",-1,.12));
  assert.ok(a.gaze.position.x<eye-.001&&head.rotation.y>-.18);
  frame(cue("wait",-1));
  assert.ok(head.rotation.y<-.31&&rig.head.rotation.y<-.31);
  assert.ok(palm.distanceTo(joint(a,"HandR"))<1e-6);
  const hello=cue("greet",-1);
  frame(hello);
  const raised=joint(a,"HandR"),hand=rig.arms[0].end.quaternion.clone();
  assert.ok(raised.y>palm.y+.18);
  for(let i=0;i<5;i++){
    frame(hello);
    assert.ok(raised.distanceTo(joint(a,"HandR"))<1e-6);
    assert.ok(hand.angleTo(rig.arms[0].end.quaternion)<1e-6);
  }
  const away=new OrthographicCamera(-2,2,2,-2,.1,80);
  away.position.set(45,0,0);away.lookAt(45,0,2);away.updateMatrixWorld(true);
  frame(hello,0,false,away);
  assert.equal(layer.frameStats().posed,0);
  frame(hello);
  assert.ok(raised.distanceTo(joint(a,"HandR"))<1e-6);
  frame(hello,0,true);
  assert.ok(start.angleTo(head.quaternion)<1e-6&&fallback.angleTo(rig.head.quaternion)<1e-6);
  for(const p of [0,1,NaN,Infinity]){
    frame(hello);
    frame(cue("greet",1,p));
    assert.equal(rig.root.userData.serviceGesture,null);
    assert.ok(palm.distanceTo(joint(a,"HandR"))<1e-6);
  }
  poseStaffRig(rig,"walking",.5,.1);
  frame(hello);
  assert.equal(rig.root.userData.serviceGesture,null);
  assert.equal(a.currentClip,"Walk");
});

test("B17 · a candidate keeps their hair, palette, silhouette and gait when hired",async t=>{
  const stage=new Group(),layer=new StaffGlbLayer(stage);
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const role="commercial",name="Ada",person="p26";
  const make=id=>{
    const rig=createStaffRig(role,person,"campus",name,false,"",false);
    // Compare the same outfit with both hands free in each rendering.
    poseSeatedStaff(rig,"lesson",.277*EQUIPMENT_WORLD_SCALE,1,0,true);
    return {id,group:new Group(),role,name,rig};
  };
  const host=make(person),candidate=make("interview/"+person);
  Object.assign(candidate.rig.root.userData,{visitor:true,visitorIdentity:person,seatedActivity:"interview"});
  layer.update([candidate,host],0,false,0);
  const a=layer.instances.get(candidate.id),b=layer.instances.get(host.id);
  assert.notEqual(a.id,b.id);
  assert.equal(a.marker.visible,false);
  assert.equal(b.marker.visible,true);
  assert.deepEqual(a.texture.image.data,b.texture.image.data);
  assert.deepEqual(a.clone.scale,b.clone.scale);
  assert.deepEqual(a.walkStyle,b.walkStyle);
  assert.deepEqual(a.pickMeshes[0].geometry.attributes.position.array,b.pickMeshes[0].geometry.attributes.position.array);
});

test("B17 · visitors clear the tabletop and padded back through the whole sit and rise",async t=>{
  const p=new Vector3();
  for(const [kind,id,angle,x,z] of [["interview","p26",Math.PI/2,.62,.51],["meeting","partner",Math.PI,-.62,.43]]){
    const desk=deskAt(angle),guest=createOfficeGuest(desk,kind,"commercial",id,"Ada",id);
    const {frame,group}=await stage(t,guest.rig,true);
    group.rotation.y=angle+Math.PI;
    const mount=desk.localToWorld(new Vector3(x,0,z));
    const hr=kind==="interview";
    for(let i=0;i<=125;i++){
      const u=Math.min(1,i/60/(hr?.63:.82),(125-i)/60/.63);
      guest.serve(group,mount,i/60,false,u*u*(3-2*u));
      const inst=frame(null,1/60);
      const mesh=inst.clone.getObjectByName("Staff_Body");
      const local=desk.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      // Back pad and tabletop interiors in conversations.py, excluding bevels.
      for(let k=0;k<mesh.geometry.attributes.position.count;k++){
        const v=mesh.getVertexPosition(k,p).applyMatrix4(local);
        if(Math.abs(v.x)<.19&&v.y>.415&&v.y<.665&&v.z>(hr?.585:.592)&&v.z<.615)
          assert.fail(kind+" back pad at frame "+i);
        if(Math.abs(v.x)<.775&&v.y>.63&&v.y<.73&&Math.abs(v.z)<.23)
          assert.fail(kind+" tabletop at frame "+i);
      }
    }
  }
});
