import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { poseStaffRig, createStaffRig } from "../src/tycoon/art/staffRig.ts";
import { SHOE_SPAN } from "../src/tycoon/art/shoeContacts.ts";
import { createCampusLighting, ContactShadows, SHADOW_BUDGET, floorContact, finishPanorama } from "../src/tycoon/art/campusLighting.ts";

test("G2.9 · a pose advanced between renders reaches the last paused shadow once",()=>{
  const rig=createCampusLighting(new T.Scene()), renderer={shadowMap:{}};
  const frame=(time,moving)=>{
    renderer.shadowMap.needsUpdate=false;
    rig.beforeRender(renderer,time,moving);
    return renderer.shadowMap.needsUpdate;
  };
  try {
    for(const tier of ["balanced","high","low"]){
      const on=tier!=="low";
      rig.configure(renderer,tier);
      assert.equal(frame(0,false),on);
      for(let i=0;i<30;i++)rig.poseChanged();
      assert.equal(frame(1,false),on);
      assert.equal(frame(2,false),false);
      rig.poseChanged();
      assert.equal(frame(3,true),false);
      assert.equal(frame(1+SHADOW_BUDGET[tier].intervalMs,true),on);
      assert.equal(frame(200,false),false);
    }
  } finally { rig.dispose(); }
});

test("G2.9 · reflection strips reach nested glass and metal once, without touching paint or a private map",()=>{
  const rig=createCampusLighting(new T.Scene()),root=new T.Group();
  const metal=new T.MeshStandardMaterial({metalness:.7,envMapIntensity:.35});
  const glass=new T.MeshStandardMaterial({transparent:true,roughness:.13});
  const paint=new T.MeshStandardMaterial(), privateMap=new T.Texture();
  const bespoke=new T.MeshStandardMaterial({metalness:.75,envMap:privateMap,envMapIntensity:.46});
  const geo=new T.BoxGeometry();
  root.add(new T.Group().add(new T.Mesh(geo,[metal,glass,paint,metal,bespoke])));
  const renderer={shadowMap:{},extensions:{has:()=>true}};
  try {
    rig.setEquipment([root]);
    rig.configure(renderer,"balanced");
    const shared=metal.envMap;
    assert.ok(shared?.isDataTexture);
    assert.equal(glass.envMap,shared);
    assert.ok(metal.envMapIntensity>glass.envMapIntensity);
    assert.equal(paint.envMap,null);
    assert.equal(bespoke.envMap,privateMap);
    const version=metal.version;
    rig.setEquipment([root,root]);
    assert.equal(version,metal.version);
    rig.configure(renderer,"low");
    assert.equal(metal.envMap,null);
    assert.equal(metal.envMapIntensity,.35);
    rig.configure(renderer,"high");
    assert.equal(metal.envMap,shared);
    rig.setEquipment([]);
    assert.equal(metal.envMap,null);
    assert.equal(glass.envMap,null);
    assert.equal(metal.envMapIntensity,.35);
    assert.equal(bespoke.envMapIntensity,.46);
  } finally {
    rig.dispose(); geo.dispose(); privateMap.dispose();
    for(const m of [metal,glass,paint,bespoke])m.dispose();
  }
});

test("G2.9 · narrow highlights are distinct from the wall without extra samples or a larger map",()=>{
  const map=finishPanorama();
  const {width,height,data}=map.image;
  try {
    assert.equal(width*height,8192);
    const color=(x,y)=>data.slice(4*(y*width+x),4*(y*width+x)+3);
    const high=color(54,53),wall=color(54,43),sill=color(84,31);
    assert.ok(high.every((c,i)=>c>wall[i]+90));
    assert.ok(sill[2]>color(84,28)[2]+85);
    for(let i=0;i<3;i++)assert.ok(color(18,41)[i]>wall[i]);
  } finally {map.dispose();}
});

test("G2.9 · compact instruments and long worktops retain separate penumbras inside the room",()=>{
  const room={minX:-3,maxX:3,minZ:-3,maxZ:3};
  const p=floorContact(room,{minX:-.23,maxX:.23,minZ:-1.35,maxZ:1.35},true);
  assert.ok(p.width<1 && p.depth>3.4 && p.depth<3.7);
  const clipped=floorContact(room,{minX:2.48,maxX:3,minZ:-3,maxZ:-2.3},true);
  assert.ok(clipped.x+clipped.width/2<3 && clipped.z-clipped.depth/2>-3);
});

test("G2.9 · shoe channel growth, fallback, stationary frames and disposal stay in one draw",()=>{
  const scene=new T.Scene(), batch=new ContactShadows(scene,{shoes:true});
  const p={x:1,y:.164,z:2,width:SHOE_SPAN,depth:SHOE_SPAN};
  const posed={...p,soles:[new T.Vector4(-.1,.04,.2,.9),new T.Vector4(.1,.04,.1,.7)]};
  try {
    batch.update([posed]);
    const old=scene.children[0];
    const channel=old.geometry.attributes.soleLeft;
    const version=channel.version;
    batch.update([posed]);
    assert.equal(channel.version,version);
    assert.equal(batch.matrixWrites,0);
    posed.soles[0].x+=.02;
    batch.update([posed]);
    assert.equal(batch.matrixWrites,0);
    assert.equal(channel.version,version+1);
    let freed=0;
    old.geometry.addEventListener("dispose",()=>freed++);
    batch.update(Array(35).fill(posed));
    assert.equal(freed,1);
    assert.equal(scene.children.length,1);
    assert.equal(scene.children[0].geometry.index.count,6);
    batch.update([p]);
    const a=scene.children[0].geometry.attributes.soleLeft;
    assert.deepEqual([...a.array.slice(0,4)],[0,0,0,0]);
    assert.equal(batch.count,1);
  } finally {batch.dispose()}
  assert.equal(scene.children.length,0);
});

test("G2.9 · the two projected lobes follow the actual skinned soles around a corner and fade on lift",async t=>{
  await loadAsset();
  const scene=new T.Group(),layer=new StaffGlbLayer(scene);
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const id="g20-16", role="operator",group=new T.Group(),rig=createStaffRig(role,id,"campus");
  const cast=[{id,role,group,rig,gait:1}];
  group.position.set(-5,.16,4);
  const dt=1/60;
  let soles, min=1,max=0;
  for(let i=0;i<64;i++){
    const angle=Math.min(Math.PI/2,Math.max(0,i-24)*.1);
    group.position.x+=Math.sin(angle)*dt;
    group.position.z+=Math.cos(angle)*dt;
    group.rotation.y=angle;
    poseStaffRig(rig,"walking",i*dt,0);
    layer.update(cast,dt,false,1);
    const pair=layer.soleContact(id,.16);
    assert.ok(pair);
    scene.updateMatrixWorld(true);
    const mesh=layer.instances.get(id).clone.getObjectByName("Staff_Body");
    if(!soles){
      const {position,skinIndex}=mesh.geometry.attributes;
      // The subdivided rubber cap has one bottom centre vertex per shoe.
      soles=["FootL","FootR"].map(name=>{
        const indices=[];
        for(let j=0;j<position.count;j++){
          if(mesh.skeleton.bones[skinIndex.getX(j)]?.name===name && Math.abs(position.getY(j))<.0005)indices.push(j);
        }
        assert.equal(indices.length,1);
        return indices[0];
      });
    }
    for(let side=0;side<2;side++){
      const center=mesh.localToWorld(mesh.getVertexPosition(soles[side],new T.Vector3())).sub(group.position);
      const foot=pair[side];
      const distance=Math.hypot(center.x-foot.x,center.z-foot.y);
      assert.ok(distance<.002,"sole deviation "+distance);
      const weight=Math.hypot(foot.z,foot.w);
      if(center.y<.012)assert.ok(weight>.94);
      min=Math.min(min,weight);max=Math.max(max,weight);
    }
  }
  assert.ok(max>.99 && min<.72,"support range "+min+" to "+max);
  const last=layer.soleContact(id,.16).map(p=>p.toArray());
  layer.update(cast,0,false,0);
  assert.deepEqual(layer.soleContact(id,.16).map(p=>p.toArray()),last);
  layer.update([],0,false,0);
  assert.equal(layer.soleContact(id,.16),undefined);
});
