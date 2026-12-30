import assert from "node:assert/strict";
import test from "node:test";
import {Group,Vector3} from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig,poseCounterStaff,poseSeatedStaff} from "../src/tycoon/art/staffRig.ts";
import {arcadePress,arcadeSteer,boardMove} from "../src/tycoon/art/arcadeMotion.ts";
import {WELFARE_ASSET_SCALE as scale} from "../src/tycoon/art/staffSeat.ts";
import {loadAsset} from "./b10-staff-fixture.mjs";

await loadAsset();
const cast=()=>["operator","qa","commercial","scientist","operator","qa"].map((role,i)=>{
 const id=["b10-op","b10-qa","b10-extra","b10-guest","b10-bar","p4"][i];
 const group=new Group(),rig=createStaffRig(role,id,"campus");
 group.position.set(6+i,.16,-2);group.rotation.y=i*Math.PI/2;
 return {role,id,group,rig};
});
const joint=(a,name)=>a.root.worldToLocal(a.clone.getObjectByName(name).getWorldPosition(new Vector3()));
test("B10 · GLB hand contacts use the same clock as both controllers, the board and the barista",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());
 assert.ok(await layer.load());
 const actors=cast();
 const worst={};
 for(const kind of ["cabinato","tavolo-gioco","espresso","banco-rapido","recovery"]){
  const standing=kind!=="tavolo-gioco"&&kind!=="recovery";
  for(let n=0;n<=96;n++){
   const time=n/24;
   for(const [i,p] of actors.entries()){
    if(standing)poseCounterStaff(p.rig,kind,1,time,false,.3+.4*n/96,i%2);
    else poseSeatedStaff(p.rig,kind,.32*scale,1,time,false,.5,false,i%2);
   }
   layer.update(actors,1/24,false,1);
   for(const [i,p] of actors.entries()){
    const a=layer.instances.get(p.id);
    a.root.updateMatrixWorld(true);
    assert.equal(a.carry,null);
    const point=(key,side,x,y,z)=>{
     const pos=joint(a,"Fingers"+side).multiplyScalar(1/scale);
     const d=pos.distanceTo(new Vector3(x,y,z));
     // Allow the incoming walk clip to finish blending into the task.
     if(n>=12&&d>(worst[key]?.d??0))worst[key]={d,id:p.id,n,pos:pos.toArray(),aim:[x,y,z]};
    };
    if(kind==="cabinato"){
     point("stick","L",.168-.034*arcadeSteer(time,i%2),1.142,.345);
     point("button","R",-.162,1.061-.021*arcadePress(time,i%2),.345);
    }
    if(kind==="tavolo-gioco")point("pawn","R",-.112*(1+boardMove(time,i%2)),.764,.4);
    if(kind==="espresso"){
     point("brew","L",.23+.046*Math.sin(time*5.2),1.022+.033*Math.sin(time*5.2),.455);
     point("handle","R",-.215,.945+.033*Math.sin(time*5.2),.451);
    }
    if(kind==="banco-rapido"){
     const cup=joint(a,"seat-cup");
     assert.ok(cup.distanceTo(joint(a,"FingersL"))<.116);
     if(n===48)assert.ok(cup.distanceTo(joint(a,"Mouth"))<.105);
    }
    if(kind==="recovery"&&n>=12)assert.ok(Math.abs(joint(a,"FootL").y-.086)<.001);
   }
  }
  for(const p of actors)poseStaffRig(p.rig,"walking",4,.3);
  layer.update(actors,.05,false,1);
  for(const p of actors)assert.equal(layer.instances.get(p.id).clone.getObjectByName("seat-cup"),undefined);
 }
 assert.equal(Object.keys(worst).length,5);
 for(const [k,v] of Object.entries(worst))assert.ok(v.d<.06,k+" off by "+v.d);
});
