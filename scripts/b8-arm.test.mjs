import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import {createStaffRig,poseStaffRig} from "../src/tycoon/art/staffRig.ts";

// Sample the exported skeleton, including parent transforms and clip interpolation.
// B7 (eb83c49), every half second, L/R position + quaternion in scene coordinates.
const baseline={
  Sit_Work: [
    [[0.177332,0.458539,0.100968,0.555241,-0.11675,0.0224,0.82315],[-0.177323,0.464149,0.11986,0.57072,0.125941,0.014354,0.811302]],
    [[0.162152,0.444064,0.117785,0.605438,-0.139897,0.059447,0.781242],[-0.184637,0.429361,0.10656,0.686122,0.096381,0.012378,0.720967]],
    [[0.178179,0.458102,0.099903,0.565922,-0.109941,0.020092,0.816848],[-0.178104,0.451594,0.119083,0.619342,0.132882,0.009553,0.773735]],
    [[0.192119,0.484314,0.080724,0.465684,-0.105788,-0.019674,0.878385],[-0.185792,0.50154,0.109787,0.431332,0.156409,0.05367,0.88691]],
    [[0.177332,0.458539,0.100968,0.555241,-0.11675,0.0224,0.82315],[-0.177323,0.464149,0.11986,0.57072,0.125941,0.014354,0.811302]],
  ],
  Work: [
    [[0.190023,0.659521,0.10937,0.482676,-0.216186,-0.016907,0.848529],[-0.190725,0.628057,0.125642,0.630076,0.156218,-0.067181,0.757685]],
    [[0.145329,0.638345,0.128656,0.5657,-0.242607,0.029151,0.787576],[-0.226809,0.628278,0.131527,0.683323,0.13838,-0.137071,0.703656]],
    [[0.158778,0.65414,0.113853,0.511234,-0.227295,-0.008322,0.828799],[-0.22387,0.640818,0.124862,0.594057,0.173351,-0.106016,0.778335]],
    [[0.1975,0.660518,0.102628,0.484835,-0.199041,-0.025402,0.851277],[-0.183065,0.637431,0.131353,0.605558,0.174014,-0.075647,0.77285]],
    [[0.190023,0.659521,0.10937,0.482676,-0.216186,-0.016907,0.848529],[-0.190725,0.628057,0.125642,0.630076,0.156218,-0.067181,0.757685]],
  ],
  Work_Inspect: [
    [[0.123072,0.648287,0.137743,0.437922,-0.175685,0.105785,0.875311],[-0.250094,0.623948,0.108484,0.694044,-0.064112,0.044947,0.715662]],
    [[0.111738,0.695496,0.165651,0.286028,-0.244446,0.175385,0.909766],[-0.129928,0.680509,0.165981,0.467204,0.349947,-0.05932,0.809777]],
    [[0.119548,0.695703,0.164354,0.279132,-0.246721,0.171143,0.912099],[-0.048753,0.69906,0.182162,0.38607,0.544303,-0.129045,0.733506]],
    [[0.118964,0.652519,0.142146,0.431477,-0.18501,0.124814,0.874082],[-0.231358,0.635071,0.123778,0.66217,-0.000427,0.019074,0.749111]],
    [[0.123072,0.648287,0.137743,0.437921,-0.175685,0.105785,0.875311],[-0.250094,0.623948,0.108484,0.694044,-0.064112,0.044947,0.715662]],
  ],
};
async function sample(path) {
 const g=await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(path)).buffer,"");
 const mixer=new T.AnimationMixer(g.scene), out={};
 const bone=name=>g.scene.getObjectByName(name);
 const pos=name=>bone(name).getWorldPosition(new T.Vector3());
 const lengths=["L","R"].map(side=>pos("UpperArm"+side).distanceTo(pos("Forearm"+side))+pos("Forearm"+side).distanceTo(pos("Hand"+side)));
 for (const name of Object.keys(baseline)){
   const clip=T.AnimationClip.findByName(g.animations,name);
   assert.equal(clip.duration,2);
   mixer.stopAllAction();
   const a=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
   a.clampWhenFinished=true;a.play();
   const track=out[name]=[];
   for (let frame=0; frame<=48; frame++){
     mixer.setTime(frame/24);g.scene.updateMatrixWorld(true);
     for(const side of ["L","R"]){
       const hand="Hand"+side;
       track.push([...pos(hand).toArray(),...bone(hand).getWorldQuaternion(new T.Quaternion()).toArray()]);
     }
   }
 }
 return {lengths,out};
}
test("B8 · shorter arms preserve B7 wrist positions and rotations in all three working clips", async()=>{
 // Texture pixels have no bearing on the skeletal transforms in Node.
 globalThis.self=globalThis;
 globalThis.createImageBitmap=async()=>({width:16,height:1});
 globalThis.ProgressEvent??=Event;
 const current=await sample("public/models/staff_character.glb");
 for(const length of current.lengths)assert.ok(Math.abs(length-.26605)<.0001);
 const ref=process.env.B8_REFERENCE_GLB?await sample(process.env.B8_REFERENCE_GLB):null;
 if(ref)for(const length of ref.lengths)assert.ok(Math.abs(length-.29663)<.0001);
 for(const [clip,pairs] of Object.entries(baseline)){
   const frames=ref?ref.out[clip]:pairs.flat();
   for(const [i,p] of frames.entries()){
     const index=ref?i:Math.floor(i/2)*24+i%2;
     const n=current.out[clip][index];
     const delta=new T.Vector3().fromArray(p).distanceTo(new T.Vector3().fromArray(n));
     const angle=new T.Quaternion().fromArray(p,3).normalize().angleTo(new T.Quaternion().fromArray(n,3).normalize());
     assert.ok(delta<.0005&&angle<.003,clip+" sample "+index+" position "+delta+" rotation "+angle);
   }
 }
});

test("B8 · fallback hands keep the previous instrument depth and reset after work",()=>{
 const rig=createStaffRig("operator","fallback");
 for(const work of ["reactor","filtration","aseptic","filling","weighing","analysis","bench","console","support"]){
  for(let f=0;f<=48;f++){
   poseStaffRig(rig,work==="support"?"support":"working",f/24,0,{gesture:"rest",strength:0,work});
   for(const {pivot,joint,end} of rig.arms){
    const ref=new T.Vector3(0,-.172,0).applyEuler(joint.rotation).add(new T.Vector3(0,-.19,0)).applyEuler(pivot.rotation);
    assert.ok(Math.abs(end.getWorldPosition(new T.Vector3()).z-ref.z)<1e-6);
    assert.ok(pivot.position.z>=0&&pivot.position.z<.06);
   }
  }
 }
 poseStaffRig(rig,"idle",0,0);
 for(const arm of rig.arms)assert.equal(arm.pivot.position.z,0);
});
