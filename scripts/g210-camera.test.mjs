import test from "node:test";
import assert from "node:assert/strict";
import { OrthographicCamera, Vector3 } from "three";
import { composeView, orbitFrame, cameraOffset, decayPan, panTravel } from "../src/tycoon/art/cameraMath.ts";
import { pinchPair, pinchSpan, wheelFactor, releaseVelocity, trackingStep } from "../src/tycoon/art/cameraDirection.ts";

const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,`${x} ≠ ${y}`);
const rect={left:.035,right:.91,top:.09,bottom:.52};
const center={x:-8,y:1,z:5};
const subject={width:12,depth:4.8,height:2.7,aspect:390/844,margin:1.35,limit:300,rect,center};
const startAngle=Math.PI/4;

test("pinch is invariant to event coalescing, translation and touch order",()=>{
  const a={x:12,y:350},b={x:72,y:430};
  assert.deepEqual(pinchPair(a,b),{x:42,y:390,distance:100});
  assert.deepEqual(pinchPair(b,a),pinchPair(a,b));
  near(pinchSpan(26,100,260),10);
  near(pinchSpan(pinchSpan(26,100,110),110,260),10);
  near(pinchSpan(26,100,4),26);
  near(pinchSpan(26,0,50),26);
});

test("precise wheel events are reciprocal, bounded and proportional",()=>{
  for(const mode of [0,1,2])for(const amount of [0,.5,20,500,1e5]){
    const f=wheelFactor(amount,mode,650);
    near(f*wheelFactor(-amount,mode,650),1);
    assert.ok(f>=1&&f<1.5);
  }
  near(wheelFactor(16,0,400),wheelFactor(1,1,400));
  near(wheelFactor(.1,0,400)**100,wheelFactor(10,0,400));
});

test("release suppresses stale momentum and motion with accessibility preference",()=>{
  assert.deepEqual(releaseVelocity(1,2,91,26,false),{x:0,z:0});
  assert.deepEqual(releaseVelocity(1,2,0,26,true),{x:0,z:0});
  const v=releaseVelocity(100,-100,1,26,false);
  near(Math.hypot(v.x,v.z),30);
  const close=releaseVelocity(100,-100,1,6.5,false);
  assert.ok(Math.hypot(close.x,close.z)<9);
});

test("inertia covers the same world distance at 30, 60 and 120 fps",()=>{
  for(const fps of [30,60,120]){
    let v=30,x=0;
    for(let i=0;i<fps;i++){x+=v*panTravel(1/fps);v*=decayPan(1/fps);}
    near(x,30*panTravel(1));
    near(v,30*decayPan(1));
  }
});

for(const [w,h,view] of [[390,844,rect],[844,390,{...rect,right:.54,bottom:.91}],[1280,800,{...rect,right:.74,bottom:.88}]]){
  test(`off-centre orbit keeps every corner and the pivot clear at ${w}×${h}`,()=>{
    for(const [width,depth] of [[2.4,2.4],[7.2,4.8],[16.8,4.8],[4.8,14.4]]){
      const s={...subject,aspect:w/h,width,depth,rect:view};
      const start=composeView(s,startAngle);
      for(let i=0;i<=120;i++){
        const u=i/120,angle=startAngle-2*Math.PI*u;
        const {target,span}=orbitFrame(s,startAngle,angle,start.target,start.span,u);
        const camera=new OrthographicCamera(-span*w/h/2,span*w/h/2,span/2,-span/2,.01,500);
        const p=new Vector3().copy(target);
        camera.position.copy(p).addScaledVector(cameraOffset(angle),3);
        camera.lookAt(p);camera.updateMatrixWorld(true);
        const middle=new Vector3().copy(center).project(camera);
        near(middle.x,view.left+view.right-1);
        near(middle.y,1-view.top-view.bottom);
        for(const x of [-width/2,width/2])for(const z of [-depth/2,depth/2])for(const y of [-s.height/2,s.height/2]){
          const q=new Vector3(x,y,z).add(center).project(camera);
          assert.ok((1+q.x)/2>=view.left&&(1+q.x)/2<=view.right&&(1-q.y)/2>=view.top&&(1-q.y)/2<=view.bottom);
        }
      }
    }
  });
}

test("restarting midway through a rotation has continuous endpoints",()=>{
  const from={x:-4,y:.1,z:12},endAngle=2.3,span=42;
  const start=orbitFrame(subject,.21,.21,from,span,0);
  near(start.span,span);
  for(const k of Object.keys(from))near(start.target[k],from[k]);
  assert.deepEqual(orbitFrame(subject,.21,endAngle,from,span,1),composeView(subject,endAngle));
});

test("follow damping has a bounded lag in screen coordinates, no overshoot or residual drift",()=>{
  let x=0,z=0;
  for(let i=0;i<80;i++){
    const dx=16-x,dz=-8-z;
    const d=trackingStep(dx,dz,.016,6.5,false);
    x+=d.x;z+=d.z;
    assert.ok(x<=16&&z>=-8&&Math.hypot(16-x,8+z)<=6.5*.045+1e-8);
  }
  near(x,16);near(z,-8);
  assert.deepEqual(trackingStep(12,-5,.016,6.5,true),{x:12,z:-5});
  assert.deepEqual(trackingStep(0,0,.016,6.5,false),{x:0,z:0});
});
