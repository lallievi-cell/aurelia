import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {Group,Vector3} from "three";
import {StaffGlbLayer,loadStaffGlbTemplate} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig,poseSeatedStaff} from "../src/tycoon/art/staffRig.ts";
import {seatPhase} from "../src/tycoon/art/staffSeat.ts";
// Route the game's request to the actual local file. Keep the loader, clip
// processing and shared portrait cache intact. Node skips decoding atlas pixels
// which the staff layer replaces with a palette texture anyway.
async function loadAsset() {
  const bytes = await readFile(new URL("../public/models/staff_character.glb", import.meta.url));
  const asset = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
  const web = {
    window: {},
    self: globalThis,
    ProgressEvent: Event,
    createImageBitmap: async () => ({ width: 16, height: 1 }),
    Request: class extends Request {
      constructor(url, init) {
        super(String(url).split("?")[0] === "/models/staff_character.glb" ? asset : url, init);
      }
    },
  };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  try {
    Object.assign(globalThis, web);
    const template = await loadStaffGlbTemplate();
    assert.ok(template, "the deployed GLB must load");
    return template;
  } finally {
    URL.revokeObjectURL(asset);
    for (const key of Object.keys(web)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  }
}


await loadAsset();

function cast(){
 return ["operator","commercial","scientist","qa"].map((role,i)=>{
  const id="b9-test-"+i,group=new Group(),rig=createStaffRig(role,id,"campus");
  group.position.set(6+i,.161,-2);group.rotation.y=i*Math.PI/2;
  return {role,id,group,rig};
 });
}
const point=(actor,name)=>actor.root.worldToLocal(actor.clone.getObjectByName(name).getWorldPosition(new Vector3()));
const names=["seat-snack","seat-cup","seat-book","seat-pencil"];
const activities=["eat","drink","read","study"];
const seats=["tavolo-mensa","tavolo-mensa","angolo-lettura","lesson"];
function sit(people,t,progress,reduced=false){
 people.forEach((p,i)=>poseSeatedStaff(p.rig,seats[i],.32*.82,seatPhase(progress,reduced).sit,t,reduced,progress,i===1));
}

test("B9 · animated GLB, four rotated seats, food to lips, open book, pencil on paper and planted shoes",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());
 assert.ok(await layer.load());
 const people=cast();
 const sole=new Map(),initial=new Map(),travel=[0,0,0,0];
 for(let frame=0;frame<=60;frame++){
  const time=frame/24;
  sit(people,time,.3+.4*frame/60);
  layer.update(people,1/24,false,1);
  for(const [i,p] of people.entries()){
   const actor=layer.instances.get(p.id);
   actor.root.updateMatrixWorld(true);
   assert.equal(p.rig.root.userData.seatedActivity,activities[i]);
   assert.equal(actor.carry,null);
   const item=point(actor,names[i]),mouth=point(actor,"Mouth");
   for(const side of ["L","R"]){
    const foot=point(actor,"Foot"+side);
    const key=p.id+side;
    if(!frame)sole.set(key,foot);
    assert.ok(foot.distanceTo(sole.get(key))<.0001,key+" foot slides");
    assert.ok(Math.abs(foot.y-.086)<.001&&foot.z>.17);
    const finger=point(actor,"Fingers"+side);
    if(i===2)assert.ok(finger.distanceTo(item)<.18,"book grip");
    if(i===3&&side==="R")assert.ok(finger.distanceTo(item)<.11,"pencil grip");
    if(i===0&&side==="R"||i===1&&side==="L")assert.ok(finger.distanceTo(item)<.108,"meal grip");
   }
   if(!frame)initial.set(i,item);
   travel[i]=Math.max(travel[i],item.distanceTo(initial.get(i)));
   if(i===3)assert.ok(Math.abs(item.y-.6985*.82)<.001&&item.z>.285&&item.z<.39,"pencil tip");
   if(frame===30){
    if(i<2)assert.ok(item.distanceTo(mouth)<.106&&item.y-initial.get(i).y>.064,"meal lift");

   }
  }
 }
 assert.ok(travel[2]>.007,"book moves with the reader");
 assert.ok(travel[3]>.035,"pencil strokes");
});

test("B9 · pause, reduced motion, standing up, repeated seating and cleanup",async()=>{
 const layer=new StaffGlbLayer(new Group());
 assert.ok(await layer.load());
 const people=cast();
 function snapshot(){
  return people.map((p,i)=>{
   const a=layer.instances.get(p.id);
   a.root.updateMatrixWorld(true);
   return ["Mouth","FingersL","FingersR","Hips","FootR",names[i]].flatMap(n=>point(a,n).toArray());
  });
 }
 let releases=0;
 try{
  for(const reduced of [false,true]){
   sit(people,3,.5,reduced);
   layer.update(people,0,reduced,1);
   const before=snapshot();
   for(let f=0;f<18;f++)layer.update(people,.05,reduced,0);
   assert.deepEqual(snapshot(),before);
   for(const [i,p] of people.entries()){
    if(!reduced)layer.instances.get(p.id).clone.getObjectByName(names[i]).geometry.addEventListener("dispose",()=>releases++);
    poseStaffRig(p.rig,"walking",4,.3);
   }
   layer.update(people,.05,false,1);
   for(const p of people){
    const a=layer.instances.get(p.id);
    for(const n of names)assert.equal(a.clone.getObjectByName(n),undefined);
   }
   assert.equal(layer.instances.get(people[1].id).carry,"L");
  }
 }finally{layer.dispose()}
 assert.equal(releases,4);
});
