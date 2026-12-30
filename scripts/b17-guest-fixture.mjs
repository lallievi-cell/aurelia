import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {life,office} from "./b13-life-fixture.mjs";
import {ok} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");

// Continue the same connected save as B13.2. The commercial candidate
// interviewed by HR is hired to welcome a client in the meeting room.
export function guests(){
  const {delivered,booked,receiving}=life();
  const warehouse=office(booked,"warehouse").id;
  const cancelled=ok(model.cancelReceipt(booked,warehouse));
  const skipped=model.tick(cancelled);
  const failed=model.tick(ok(model.removeGear(booked,warehouse,1)));
  const received=model.tick(receiving);
  assert.equal(office(skipped,"warehouse").receipt,undefined);
  assert.ok(office(failed,"warehouse").receipt.issue);
  assert.equal(office(receiving,"warehouse").receipt.issue,null);

  // Release two circuits and supply just the research points required
  // by these five unlocks. Ordinary game actions handle all other costs.
  let g=ok(model.removeGear(receiving,office(receiving,"qc").id,1));
  g=ok(model.removeGear(g,office(g,"pilot").id,1));
  const unlocks=["formazione","selezione","commerciale","rinnovi","partnership"];
  g.science=unlocks.reduce((sum,id)=>sum+model.techDef(id).sci,0);
  for(const id of unlocks)g=ok(model.buyTech(g,id));
  g=ok(model.placeRoom(g,"hr",0,5));
  g=ok(model.placeRoom(g,"meeting",4,5,{w:2,h:3}));
  const hr=office(g,"hr").id,meeting=office(g,"meeting").id;
  for(const [id,items] of [[hr,["colloqui","candidature"]],[meeting,["tavolo-negoziale","terminale-accordi"]]]){
    for(const [i,item] of items.entries())g=ok(model.installGear(g,id,i,item));
  }
  g=ok(model.moveEquipment(g,hr,0,{x:2.4,z:2.4,turn:0}));
  g=ok(model.moveEquipment(g,meeting,0,{x:2.4,z:3.6,turn:0}));
  const recruiter=g.staff.find(s=>s.role==="commercial").id;
  const ready=model.tick(ok(model.assign(g,recruiter,hr)));
  assert.deepEqual(model.powerReport(ready).off,[]);
  const requested=ok(model.requestCandidates(ready,hr,"commercial"));
  const absent=model.tick(ok(model.assign(requested,recruiter,null)));
  assert.ok(model.serviceBlock(absent,office(absent,"hr")));
  assert.equal(office(absent,"hr").interviewWeek,undefined);
  const interview=model.tick(requested);
  assert.equal(office(interview,"hr").interviewWeek,interview.week);
  const shortlist=interview.candidates.filter(c=>c.shortlist);
  assert.equal(shortlist.length,2);
  const interviewBlocked=ok(model.removeGear(interview,hr,1));
  assert.ok(model.serviceBlock(interviewBlocked,office(interviewBlocked,"hr")));

  const hired=ok(model.hire(interview,shortlist[0].id));
  const assigned=ok(model.assign(hired,shortlist[0].id,meeting));
  const meetingReady=model.tick(assigned);
  assert.equal(model.meetingService(meetingReady,office(meetingReady,"meeting")).ready,true);
  const [proposal]=model.partnershipProposals(meetingReady,meeting);
  const signed=ok(model.signPartnership(meetingReady,meeting,proposal.client.id));
  const later=model.tick(signed);
  const meetingBlocked=ok(model.assign(signed,shortlist[0].id,null));
  assert.equal(model.meetingService(meetingBlocked,office(meetingBlocked,"meeting")).ready,false);
  assert.equal(signed.partnership.status,"active");
  return {delivered,booked,cancelled,skipped,failed,receiving,received,ready,requested,absent,
    interview,interviewBlocked,hired,assigned,meetingReady,signed,later,meetingBlocked};
}
