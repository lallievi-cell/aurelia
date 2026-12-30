import test from "node:test";
import assert from "node:assert/strict";
import {planSocialGroups,socialTurn} from "../src/tycoon/art/staffSocial.ts";
import {sampleRoutine} from "../src/tycoon/art/staffRoutine.ts";
import {life} from "./b13-life-fixture.mjs";

const rooms=(obstacles=[])=>new Map([["hq",{bounds:{minX:-8,maxX:8,minZ:-5,maxZ:5},obstacles}]]);
// Local coordinates of the three safe stances in the Riviera Tre office.
const homes={p2:{x:0,z:.54},p5:{x:0,z:-.54},p6:{x:-.98,z:0}};
const cast=life().trio.staff.filter(p=>!p.roomId).map(p=>({...p,roomId:"hq",point:homes[p.id]}));
const plan=(people=cast,blocks=[])=>planSocialGroups(people,rooms(blocks));
const gestures=(g,time)=>g.members.map(id=>({id,...socialTurn(g,time,id).beat?.gesture}));

test("B15 · three colleagues pass the floor to the person addressed, the other two turn and react",()=>{
 const [g]=plan();
 assert.ok(g.trio);
 assert.deepEqual(g,plan([...cast].reverse())[0]);
 for(const [age,count] of [[.28,1],[.42,2],[.62,3]]){
  assert.equal(gestures(g,age).filter(r=>r.kind==="greet").length,count);
 }
 const leads=[],exchanges=new Set();
 for(let cycle=0;cycle<3;cycle++){
  const order=[];
  for(let f=0;f<80;f++){
   const age=cycle*4*g.period+f/10;
   const frames=gestures(g,age);
   const speakers=frames.filter(r=>r.kind==="speak");
   for(const p of frames){
    if(!p.kind)continue;
    const turn=socialTurn(g,age,p.id);
    assert.ok(turn.trio&&turn.beat.hold&&!turn.beat.walking);
    assert.deepEqual(turn.beat.position,homes[p.id]);
    assert.deepEqual(turn.beat.face,homes[p.partnerId]);
    assert.ok(p.progress>=0&&p.progress<=1);
   }
   if(!speakers.length)continue;
   assert.equal(speakers.length,1);
   const speaker=speakers[0],listeners=frames.filter(r=>r.kind==="listen");
   assert.equal(listeners.length,2);
   assert.ok(listeners.every(l=>l.partnerId===speaker.id));
   if(speaker.progress>.2&&speaker.progress<.8)assert.notEqual(listeners[0].progress,listeners[1].progress);
   exchanges.add(speaker.id+speaker.partnerId);
   if(order.at(-1)?.id!==speaker.id)order.push(speaker);
  }
  assert.equal(order.length,3);
  assert.deepEqual(order.map(p=>p.partnerId),[order[1].id,order[2].id,order[0].id]);
  leads.push(order[0].id);
 }
 assert.equal(new Set(leads).size,3);
 assert.equal(exchanges.size,6);
});

test("B15 · initiative and timing vary with personality and the quiet colleague gets a solo slot",()=>{
 const [g]=plan(cast.map(p=>({...p,trait:({p2:"svelto",p5:"negoziatore",p6:"calmo"})[p.id]})));
 assert.equal(gestures(g,2).find(p=>p.kind==="speak").id,"p5");
 const lengths={p2:0,p5:0,p6:0};
 for(let f=0;f<80;f++){
  const speaker=gestures(g,f/10).find(p=>p.kind==="speak");
  if(!speaker)continue;
  lengths[speaker.id]++;
  if(speaker.id==="p6")assert.ok(speaker.strength<.75);
 }
 assert.ok(lengths.p2<lengths.p6&&lengths.p6<lengths.p5);
 for(const id of g.members){
  const home=homes[id],route=[home,{x:home.x,z:home.z+3.5}];
  let solo=0;
  for(let n=0;n<4;n++){
   if(!socialTurn(g,n*g.period+2,id).pair)solo++;
   const before=socialTurn(g,(n+1)*g.period-.001,id);
   const s=sampleRoutine([{route,length:3.5,kind:"view"}],before.age,.9,.72,30,before.window);
   assert.deepEqual(s.stop.point,home);
   assert.equal(s.direction,0);
   const after=socialTurn(g,(n+1)*g.period+.001,id);
   assert.ok(!after.beat||!after.beat.walking);
   if(after.beat)assert.deepEqual(after.beat.position,home);
  }
  assert.equal(solo,1);
 }
});

test("B15 · missing sightlines, waiting alone, a new order and distant homes prevent the triangle",()=>{
 const [blocked]=plan(cast,[{minX:-.03,maxX:.03,minZ:-.04,maxZ:.04}]);
 assert.ok(blocked&&!blocked.trio);
 for(const r of blocked.rounds)assert.ok(!r.has("p2")||!r.has("p5"));
 const spaced=cast.map(p=>({...p,point:{x:p.point.x*1.25,z:p.point.z*1.25}}));
 const passer={id:"guest",roomId:"hq",trait:"svelto",eligible:false,point:{x:2,z:0}};
 assert.ok(plan([...spaced,passer])[0].trio);
 const [crossing]=plan([...spaced,{...passer,outings:[[passer.point,{x:-.2,z:0}]]}]);
 assert.ok(!crossing.trio&&crossing.rounds.length===3);
 const [distant]=plan(cast.map(p=>p.id==="p6"?{...p,point:{x:-2.2,z:0}}:p));
 assert.ok(!distant.trio);
 for(const change of [{eligible:false},{energy:30},{morale:24}]){
  const [g]=plan(cast.map(p=>p.id==="p6"?{...p,...change}:p));
  assert.deepEqual(g.members,["p2","p5"]);
  assert.ok(!g.trio);
  assert.deepEqual(plan(cast.map(p=>({...p,...change}))),[]);
 }
 const [legacy]=plan(cast.map(p=>({...p,trait:undefined})));
 assert.ok(!legacy.trio&&!legacy.timed);
});

test("B15 · a distant pair keeps its own clock when another pair gets an order",()=>{
 const pair=(x,prefix)=>[0,1].map(n=>({id:prefix+n,roomId:"hq",trait:"curioso",point:{x,z:n}}));
 const a=pair(-3,"a"),b=pair(3,"b");
 const both=plan([...a,...b]);
 assert.equal(both.length,2);
 const [remaining]=plan([...a.map(p=>({...p,eligible:false})),...b]);
 assert.deepEqual(remaining,both.find(g=>g.members.includes("b0")));
 const kinds=new Set();
 for(let f=0;f<400;f++){
  const [first,second]=gestures(remaining,f/10);
  if(!first.kind)continue;
  kinds.add(first.kind);
  assert.ok(first.progress>=0&&first.progress<=1);
  assert.equal(first.progress,second.progress);
  assert.equal(first.partnerId,second.id);
 }
 assert.deepEqual(kinds,new Set(["greet","speak","listen","farewell"]));
});
