import test from "node:test";
import assert from "node:assert/strict";
import {bookTransfer,joinTraffic,planTraffic,sampleTraffic} from "../src/tycoon/art/staffTraffic.ts";
import {ROOM_TILE_SIZE as tile} from "../src/tycoon/engine/interiorGeometry.ts";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";

const p=(x,z=0,room)=>({x:x*tile,z:z*tile,room});
const trip=(id,path)=>({id,path,start:path[0],end:path.at(-1)});
const lane=[-2,-1,0,1,2].map(x=>p(x)),back=lane.toReversed();
const left=p(-2,1,"A"),right=p(2,1,"B");
const vertical=[p(0,-2,"C"),p(0,-1),p(0),p(0,1),p(0,2,"D")];
const vehicle=clock=>({...bookTransfer("cart",lane,[],[]),clock});

// Check closest approach between samples as well as at both endpoints.
// Clocks count tile times. At 4x and 30 frames/s a single step spans .32.
function measure(plan,{plan:other,clock},minimum,offstage=false){
  const show=offstage?plan.holds.find(h=>h.at===0)?.duration??0:0;
  const start=Math.max(-clock,show);
  const end=Math.min(plan.duration,other.duration-clock);
  for(const dt of [.025,.08,.32]){
    let distance=Infinity;
    for(let t=start;t<end;t+=dt){
      const next=Math.min(t+dt,end);
      const a=sampleTraffic(plan,t),b=sampleTraffic(other,t+clock);
      const u=sampleTraffic(plan,next),v=sampleTraffic(other,next+clock);
      const x=a.x-b.x,z=a.z-b.z,dx=u.x-v.x-x,dz=u.z-v.z-z;
      const f=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
      distance=Math.min(distance,Math.hypot(x+dx*f,z+dz*f));
    }
    assert.ok(distance>=minimum-1e-6,`${plan.id}, start ${clock}, step ${dt}, clearance ${distance}`);
  }
}

test("ANIM.3 · new orders respect moving and queued carts without replaying a delivery",()=>{
  const staff=[
    vertical,[right,...back,left],[left,...lane,right],[p(3,0,"B"),...back,p(-3,0,"A")],
    [p(1,1,"A"),p(1),p(0),p(-1),p(-1,-1,"B")],
    [...vertical.slice(0,3),p(-1),p(-2),left],[...vertical.slice(0,3),p(1),p(2),right],
  ];
  const arrivals=[[...back.slice(0,4),p(-1,-1,"B")],[...lane.slice(0,4),p(1,-1,"A")],[p(0,-2),...vertical.slice(1)]];
  for(let n=-30;n<50;n++){
    const cart=vehicle(n/10),before=structuredClone(cart);
    for(const [i,path] of [...staff,...arrivals].entries()){
      const guest=i>=staff.length,order=trip("person"+i,path);
      const plan=guest?joinTraffic(order,[cart]):planTraffic([order],[cart]).get(order.id);
      measure(plan,cart,.82,guest);
      assert.ok(plan.duration<18);
      assert.deepEqual(plan.encounters,[]);
      const last=sampleTraffic(plan,plan.duration);
      assert.ok(Math.abs(last.travel-path.length+1)<1e-6);
      for(const h of plan.holds){
        const hold=sampleTraffic(plan,h.at);
        assert.equal(hold.waiting,true);
        assert.ok(Math.abs(hold.travel-sampleTraffic(plan,h.at+h.duration).travel)<1e-6);
      }
    }
    assert.deepEqual(cart,before);
  }
});

test("ANIM.3 · adjacent rooms exchanging staff wait inside when neither can yield in the lane",()=>{
  const a=trip("a",[left,...lane,right]),b=trip("b",[right,...back,left]);
  const far=trip("c",[p(0,5,"E"),p(0,6),p(0,7,"F")]);
  for(const clock of [-3,-1.7,-.5,0,.2,1.8,4.9]){
    const cart=vehicle(clock);
    const plans=planTraffic([b,far,a],[cart]);
    assert.deepEqual(plans.get("c"),planTraffic([far]).get("c"));
    assert.deepEqual(plans,planTraffic([a,b,far],[cart]));
    for(const id of ["a","b"])measure(plans.get(id),cart,.82);
    measure(plans.get("a"),{plan:plans.get("b"),clock:0},STAFF_SEPARATION);
  }
});

test("ANIM.3 · a live visitor keeps the crossing and a replanned employee keeps the current lane",()=>{
  const guest=trip("visitor",[...lane,p(2,1,"F")]);
  const live={plan:joinTraffic(guest,[]),clock:.25};
  const before=structuredClone(live);
  const source=trip("a",[p(0,-1.75),...vertical.slice(1)]);
  source.offset={x:-.34,z:0};
  source.start={x:-.34,z:source.start.z};
  const plans=planTraffic([source],[live]);
  const a=plans.get("a");
  assert.equal(plans.size,1);
  assert.ok(a.holds.some(h=>h.peer==="visitor"));
  assert.equal(sampleTraffic(a,0).x,source.start.x);
  measure(a,live,STAFF_SEPARATION);
  assert.deepEqual(live,before);
  assert.deepEqual(planTraffic([source],[{plan:a,clock:.1},{...live,clock:30}]),planTraffic([source]));
});
