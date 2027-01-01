import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { bookTransfer,planTraffic,sampleTraffic } from "../src/tycoon/art/staffTraffic.ts";
import { sampleTransfer } from "../src/tycoon/art/productionEffects.ts";
import { ROOM_TILE_SIZE as tile } from "../src/tycoon/engine/interiorGeometry.ts";

const p=(x,z)=>new Vector3(x*tile,.13,z*tile);
const lane=[p(-1,0),p(0,0),p(1,0)];
const vertical=[p(0,-1),p(0,0),p(0,1)];
const trip={id:"agent",path:vertical,start:vertical[0],end:vertical[2]};
const employee={plan:planTraffic([trip]).get("agent"),clock:0};
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);

test("ANIM.2 · the chassis steers through a right angle without cutting through the inside wall",()=>{
  for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const points=[p(-x,0),p(0,0),p(0,z)];
    const {position,angle}=sampleTransfer(points,.5);
    near(position.distanceTo(points[1]),0);
    near(Math.abs(delta(angle,Math.atan2(x,0))),Math.PI/4);
    let last=sampleTransfer(points,0).angle;
    for(let i=1;i<=200;i++){
      const s=sampleTransfer(points,i/200);
      assert.ok(s.position.x===0||s.position.z===0);
      assert.ok(Math.abs(delta(s.angle,last))<.055);
      last=s.angle;
    }
  }
});

test("ANIM.2 · book the complete crossing before dispatch, including another cart waiting to start",()=>{
  const first=bookTransfer("A",lane,[employee],[]);
  assert.ok(first&&first.clock<0);
  const second=bookTransfer("B",lane.toReversed(),[employee,first],[]);
  assert.ok(second&&second.clock<first.clock);
  for(const [i,a] of [first,second].entries()){
    for(const b of [employee,first].slice(0,i+1)){
      const until=Math.min(a.plan.duration-a.clock,b.plan.duration-b.clock);
      for(let t=Math.max(-a.clock,-b.clock);t<until;t+=.005){
        const x=sampleTraffic(a.plan,a.clock+t),y=sampleTraffic(b.plan,b.clock+t);
        assert.ok(Math.hypot(x.x-y.x,x.z-y.z)>=.82-1e-6);
      }
    }
  }
  assert.equal(employee.clock,0);
  assert.equal(bookTransfer("C",lane,[{...employee,clock:3}],[]).clock+0,0);
});

test("ANIM.2 · shared threshold, long blockage or staff standing in the lane use the destination cue",()=>{
  assert.equal(bookTransfer("D",[p(0,0)],[],[]),undefined);
  assert.equal(bookTransfer("D",lane,[],[p(.5,.2)]),undefined);
  assert.equal(bookTransfer("D",lane,[],[p(1,0)]),undefined);
  const hold={...trip,path:[p(0,0),p(0,1)],start:p(0,0),release:12};
  assert.equal(bookTransfer("D",lane,[{plan:planTraffic([hold]).get("agent"),clock:0}],[]),undefined);
  assert.ok(bookTransfer("D",lane,[],[p(.5,.6)]));
});
