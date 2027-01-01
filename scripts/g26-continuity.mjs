import assert from "node:assert/strict";
import { beforeVisits, office, ok } from "./b13-free-fixture.mjs";
import { campus } from "./b10-campus.mjs";
import { load } from "./aurelia-test-loader.mjs";

// Exercise scene replacement while the chair is out, not just at the
// endpoints of the clip. Orders go through the ordinary assign/tick API.
export async function verifyContinuity(page,game){
  const m=load("src/tycoon/model.ts"),start=beforeVisits(),orders={};
  for(const s of start.staff)if(["b13-nina","b13-elia"].includes(s.id))s.role="operator";
  const meal=m.tick(start);
  for(const a of meal.staff)if(!a.roomId){
    const order=ok(m.assign(meal,a.id,office(meal,"pilot").id));
    orders[a.id]=[order,m.tick(order)];
  }
  const booked=campus(),arrived=m.tick(booked);
  const arcade=office(arrived,"arcade");
  const sold=ok(m.removeGear(arrived,arcade.id,arcade.slots.findIndex(s=>s.item?.defId==="tavolo-gioco")));
  const report=await page.evaluate(({game,meal,orders,booked,arrived,sold})=>{
    const c=window.probe;
    c.stopCameraMotion();
    const advance=(dt=1/30)=>c.updateAnimations(dt,c.workTime+dt);
    const reset=g=>{c.setPlayback(false,1);c.update(structuredClone(g),null,null);c.setPlayback(true,1);};
    const until=(find,dt)=>{
      for(let i=0;i<700;i++){advance(dt);const a=find();if(a)return a;}
      throw Error("No intermediate pose");
    };
    reset(game);
    const boss=until(()=>c.staffAgents.find(a=>{
      const w=a.rig.root.userData.workContact;
      return w?.id==="scrivania"&&w.weight>.48&&w.weight<.64;
    }),.075);
    const chair=()=>{
      const seat=c.officeDesks[0].getObjectByName("executive-chair");
      return [boss.rig.root.userData.workContact.weight,seat.position.z,seat.rotation.y,...boss.group.position];
    };
    c.setPlayback(false,1);
    const desk=[chair()];
    c.setOverlayMode("power");desk.push(chair());
    c.update(structuredClone(game),null,null);desk.push(chair());
    c.setOverlayMode("normal");
    const cases=[];
    for(const speed of [1,4]){
      reset(meal);
      const worker=until(()=>c.staffAgents.find(a=>a.leisure?.seat.kind==="tavolo-mensa"&&a.leisure.weight>.47),.06);
      const {key,seat:{index}}=worker.leisure;
      const snapshot=()=>{
        const model=c.stationModels.get(key);
        const batch=model.children.find(x=>x.isInstancedMesh&&x.count===4);
        const s=worker.withdraw??worker.leisure;
        if(s&&s.seat?.model!==model)throw Error("Stale table");
        if(!worker.group.visible)throw Error("Hidden worker");
        return [s?.weight,...worker.group.position,batch.instanceMatrix.array[index*16+14]];
      };
      const paused=[snapshot()];
      c.setPlayback(false,speed);
      c.setOverlayMode("quality");paused.push(snapshot());
      const [order,next]=orders[worker.id];
      if(speed===1)c.setPlayback(true,speed);
      c.update(order,null,null);paused.push(snapshot());
      c.setPlayback(true,speed);
      let max=0,steps=0,first;
      for(let i=0;i<42;i++){
        const point=worker.group.position.clone();
        if(i===2){
          c.setPlayback(false,speed);
          const before=snapshot();
          c.setOverlayMode("normal");
          if(JSON.stringify(before)!==JSON.stringify(snapshot()))throw Error("Discontinuity during release");
          c.setPlayback(true,speed);c.update(next,null,null);
        }
        advance();
        const d=point.distanceTo(worker.group.position);
        if(!i)first=d;
        max=Math.max(max,d);
        if(worker.withdraw)steps++;
        snapshot();
      }
      cases.push({speed,paused,first,max,steps,released:!worker.withdraw,rail:snapshot().at(-1)});
      c.setPlayback(false,speed);
      reset(game);
    }
    reset(booked);
    c.update(arrived,null,null);
    const guest=until(()=>c.staffAgents.find(a=>a.assignedSeat?.kind==="recovery"&&
      a.assignedSeat.elapsed>a.assignedSeat.travel+.30&&a.assignedSeat.elapsed<a.assignedSeat.travel+.50),.06);
    c.setPlayback(false,1);
    const pose=()=>[guest.assignedSeat?.elapsed,...guest.group.position,guest.group.rotation.y];
    const recovery=[pose()];
    c.setOverlayMode("staff");recovery.push(pose());
    c.setOverlayMode("normal");recovery.push(pose());
    reset(booked);
    c.setPlayback(false,1);
    c.update(arrived,null,null);
    const replay=c.staffAgents.filter(a=>a.presentation.loungeVisit).map(a=>a.routePlayback.pending.length);
    reset(booked);
    c.update(arrived,null,null);
    const player=until(()=>c.staffAgents.find(a=>a.seatApproach?.spot?.kind==="tavolo-gioco"&&a.rig.root.userData.seatBlend>.8),.05);
    const pending=player.routePlayback.pending.length;
    c.setPlayback(false,1);
    c.update(sold,null,null);
    const cleared=!player.seatApproach&&!player.rig.root.userData.seatBlend&&player.group.position.equals(player.currentPos)
      &&pending>0&&player.routePlayback.pending.length===pending;
    return {desk,cases,recovery,replay,cleared};
  },{game,meal,orders,booked,arrived,sold});
  console.log("continuity",JSON.stringify(report));
  assert.ok(report.cleared,"Player still seated after sale");
  assert.ok(report.replay.length&&report.replay.every(n=>n===0));
  for(const snapshot of report.recovery.slice(1))assert.deepEqual(snapshot,report.recovery[0]);
  const [before,...after]=report.desk;
  assert.ok(Math.abs(before[2])>.5);
  for(const pose of after)assert.deepEqual(pose,before);
  for(const {speed,paused,first,max,steps,released,rail} of report.cases){
    for(const pose of paused.slice(1))assert.deepEqual(pose,paused[0]);
    assert.ok(steps>1&&released);
    assert.ok(first<.1*speed&&max<.25*speed);
    assert.ok(Math.abs(rail)<.65);
  }
}
