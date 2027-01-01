import test from "node:test";
import assert from "node:assert/strict";
import {Group,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {coffee} from "./b19-fixture.mjs";
import {CafeVisit} from "../src/tycoon/art/cafeVisit.ts";
import {poseCafe} from "../src/tycoon/art/cafeGesture.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {sampleCafe,cafeTiming} from "../src/tycoon/art/cafeTiming.ts";

const {cafeOrders}=load("src/tycoon/art/cafeOrders.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const games=coffee();
const orders=g=>cafeOrders(g,staffPresentation(g));

test("B19 · real quick bookings come first, even with two free staff, without altering the save",()=>{
  for(const name of ["serving","crowd","dual","free","pair"]){
    const game=games[name],copy=structuredClone(game);
    const list=orders(game);
    assert.deepEqual(game,copy);
    assert.equal(list.length,name==="dual"?2:1);
    assert.equal(new Set(list.map(o=>o.hostId)).size,list.length);
    assert.equal(new Set(list.map(o=>o.guestId)).size,list.length);
    for(const o of list){
      const guest=game.staff.find(s=>s.id===o.guestId);
      assert.equal(o.quick,!["free","pair"].includes(name));
      if(o.quick)assert.equal(game.productionReport.staffLoungeVisits[guest.id].roomId,o.roomId);
      else assert.equal(guest.roomId,null);
    }
    copy.staff.reverse();
    assert.deepEqual(orders(copy),list);
  }
});
test("B19 · a blocked counter, absent server, power loss or fault clears the service",()=>{
  for(const name of ["closed","unassigned","freeClosed","off","before"])assert.deepEqual(orders(games[name]),[]);
  const broken=structuredClone(games.free);
  broken.rooms.find(r=>r.type==="cafe").fault=1;
  assert.deepEqual(orders(broken),[]);
});
const p=(x,z)=>new Vector3(x,.16,z);
const start=p(2,1.5),brew=p(-1.6,0),hand=p(-.35,0),order=p(.35,0);
const route={entry:[start,order],service:[brew,hand],onward:[order,p(.65,1.1)],exit:[p(.65,1.1),start],
  order,hand,exchange:true,chair:p(.05,1.1),table:p(.05,1.64),angle:0};

function person(id,at){
  const rig=createStaffRig("operator",id),group=new Group();
  group.position.copy(at);group.add(rig.root);
  return {id,group,rig,currentPos:at.clone()};
}
function run(quick=true,path=route){
  const guest=person("guest",start),host=person("host",brew);
  const make=old=>new CafeVisit("coffee",guest,host,quick,path,Math.PI,0,undefined,undefined,old);
  const visit=make();
  function frame(dt,stop,reduced=false,scene=visit){
    for(const who of [guest,host])poseCafe(who.rig,who.group,null);
    scene.update(dt,stop,reduced);
    assert.ok(scene.cup.position.toArray().every(Number.isFinite));
    assert.deepEqual(guest.currentPos,start);
    assert.deepEqual(host.currentPos,brew);
  }
  return {visit,frame,guest,host,make};
}

test("B19 · a single cup passes hands once and the customer returns within the actual reservation",()=>{
  for(const speed of [1,2,4]){
    const {visit,frame,guest,host}=run(),holders=[],phases=new Set();
    for(let i=0;i<90;i+=speed){
      frame(speed/30,i/90);
      assert.ok(host.group.position.distanceTo(guest.group.position)>=.55);
      const owner=visit.cup.userData.holder;
      if(owner&&holders.at(-1)!==owner)holders.push(owner);
      if(visit.phase==="sip")assert.equal(guest.rig.root.userData.seatBlend,1);
      if(["order","brew","deliver"].includes(visit.phase))assert.equal(guest.rig.root.userData.cafeGesture?.kind,"order");
      phases.add(visit.phase);
    }
    assert.deepEqual(holders,["barista","guest"]);
    for(const phase of ["approach","order","brew","handoff","carry","sip","exit"])assert.ok(phases.has(phase),phase);
    frame(speed/30,null);
    assert.equal(visit.cup.visible,false);
    assert.equal(visit.phase,"done");
    assert.ok(!host.rig.root.userData.cafeGesture&&!guest.rig.root.userData.cafeGesture);
  }
});

test("B19 · late arrival, selection and rebuilding do not restart a free outing",()=>{
  const {visit,guest,host,make,frame}=run(false);
  guest.routePlayback={pending:[{}]};
  for(let f=0;f<82;f++)frame(1/30,null);
  assert.equal(visit.progress,0);
  guest.routePlayback=undefined;
  let scene=visit;
  for(let f=82;f<300;f++){
    frame(1/30,null,false,scene);
    if(f===173||f===234){
      const at=guest.group.position.clone(),other=host.group.position.clone();
      const prev=scene;
      scene=make(prev);
      frame(0,null,false,scene);
      assert.equal(scene.phase,prev.phase);
      assert.ok(guest.group.position.distanceTo(at)<1e-6&&host.group.position.distanceTo(other)<1e-6);
    }
  }
  assert.equal(scene.phase,"done");
  assert.equal(scene.cup.visible,false);
});
test("ANIM.3 · rebuilding a paused café keeps the actors, handoff and cup on exactly the same frame",()=>{
  for(const quick of [false,true]){
    const {visit,guest,host,frame,make}=run(quick);
    let scene=visit;
    const pose=g=>[...g.position,...g.quaternion];
    const snapshot=()=>({
      phase:scene.phase,progress:scene.progress,guest:pose(guest.group),host:pose(host.group),
      cup:scene.cup.visible?[scene.cup.userData.holder,...pose(scene.cup)]:null,
    });
    const phases=new Set();
    for(let i=1;i<300;i++){
      const stop=quick?i/300:null;
      frame(1/30,stop,false,scene);
      if(scene.phase==="done")break;
      const before=snapshot();
      phases.add(before.phase);
      scene.stop();
      scene=make(scene);
      frame(0,stop,false,scene);
      assert.deepEqual(snapshot(),before,`${before.phase} at frame ${i} (quick=${quick})`);
    }
    for(const phase of ["approach","order","deliver","handoff","carry","sit","sip","rise","exit"]){
      assert.ok(phases.has(phase),phase);
    }
  }
});

test("B19 · low motion holds a safe seat or a standing place with no cup in flight",()=>{
  for(const path of [route,{...route,chair:null,table:null,onward:[order],exit:[order,start]}]){
    const {visit,guest,frame}=run(true,path);
    for(const stop of [.1,.45,.72,.95]){
      frame(1/30,stop,true);
      assert.equal(visit.cup.visible,false);
      assert.deepEqual(guest.group.position,path.chair??path.order);
      assert.equal(guest.rig.root.userData.seatBlend,path.chair?1:0);
    }
  }
});
test("B19 · narrow counters omit unavailable movements and every valid instant has a pose",()=>{
  const path={...route,exchange:false,service:[brew],onward:[order],exit:[order,start],chair:null,table:null};
  const timeline=cafeTiming(path,true);
  assert.deepEqual(timeline.beats.map(b=>b.phase),["approach","order","brew","handoff","sip","exit"]);
  for(let i=0;i<=100;i++){
    const {t}=sampleCafe(timeline,i/100);
    assert.ok(t>=0&&t<=1);
  }
});

test("B19 · serving in place keeps one continuous cup when the brewer and the guest face different directions",()=>{
  for(const exchange of [true,false]){
    const path={...route,service:[brew],hand:brew,exchange,chair:null,table:null,
      entry:[start,brew.clone().setX(brew.x+.7)],onward:[],exit:[]};
    path.order=path.entry.at(-1);
    path.onward=[path.order];
    path.exit=[path.order,start];
    const {visit,frame,guest}=run(true,path);
    for(const phase of exchange?["brew","handoff"]:["handoff"]){
      const edge=visit.timeline.beats.find(b=>b.phase===phase).end;
      frame(1/120,edge-.000001);
      assert.ok(visit.cup.visible);
      assert.equal(guest.rig.root.userData.counterKind,null,"no generic second cup at the pass");
      const at=visit.cup.position.clone();
      frame(1/120,edge+.000001);
      assert.ok(visit.cup.visible);
      assert.ok(at.distanceTo(visit.cup.position)<.001,phase);
    }
  }
});

test("B19 · only counter pickup uses the tray and an interrupted drink parks the moving part",()=>{
  const station=()=>({mode:"idle",at:0,pose(mode,t){this.mode=mode;if(mode==="working")this.at=t;}});
  for(const exchange of [true,false]){
    const counter=station(),machine=station(),path=exchange?route:{...route,exchange,service:[brew]};
    const guest=person("guest",start),host=person("host",brew);
    const visit=new CafeVisit("coffee",guest,host,true,path,Math.PI,0,machine,counter);
    const sample=phase=>{
      const beat=visit.timeline.beats.find(b=>b.phase===phase);
      for(const actor of [guest,host])poseCafe(actor.rig,actor.group,null);
      visit.update(1/30,(beat.start+beat.end)*.5,false);
    };
    sample("brew");
    assert.ok(machine.at>0);
    sample("handoff");
    assert.equal(machine.at,0);
    assert.equal(counter.at>0,!exchange);
    visit.stop();
    assert.equal(counter.at,0);
    assert.equal(visit.cup.visible,false);
    assert.ok(!guest.rig.root.userData.cafeGesture&&!host.rig.root.userData.cafeGesture);
  }
});
