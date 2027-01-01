import test from "node:test";
import {campus} from "./b4-campus.mjs";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {packActivity}=load("src/tycoon/art/packActivity.ts");
const ok=result=>{
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
};
const room=(g,type)=>g.rooms.find(r=>r.type===type);
const active=(g,type)=>packActivity(g,room(g,type));

function releaseWeek(){
  const g=campus();
  const accepted=ok(model.acceptOffer(g,g.offers.find(o=>o.intro).id));
  const checking=model.tick(model.tick(accepted));
  assert.ok(checking.productionReport.qcUsed>0);
  assert.equal(checking.productionReport.deliveries.length,0);
  assert.deepEqual(active(checking,"pack"),[]);
  assert.deepEqual(active(checking,"stability"),["climatica"]);
  const released=model.tick(checking);
  assert.equal(released.productionReport.deliveries.length,1);
  return released;
}

test("B4 · a release, not a payment, animates the line for one week",()=>{
  const g=releaseWeek();
  const before=structuredClone(g);
  assert.deepEqual(active(g,"pack"),["blister","astuccio"]);
  assert.deepEqual(active(g,"stability"),["climatica"]);
  assert.deepEqual(active(g,"pilot"),[]);
  assert.deepEqual(g,before);
  const idle=model.tick(g);
  assert.deepEqual(active(idle,"pack"),[]);
  assert.deepEqual(active(idle,"stability"),[]);
  Object.assign(g.productionReport.deliveries[0],{amount:0,paidNow:false});
  assert.deepEqual(active(g,"pack"),["blister","astuccio"]);
  g.productionReport.week--;
  assert.deepEqual(active(g,"pack"),[]);
  assert.deepEqual(active(g,"stability"),[]);
});

test("B4 · a current release cannot override missing gear, outages or staff",()=>{
  const g=releaseWeek();
  const pack=room(g,"pack");
  room(g,"power").halt=1;
  assert.ok(model.powerReport(g).off.some(hit=>hit.roomId===pack.id&&hit.index===1));
  assert.deepEqual(active(g,"pack"),["blister"]);
  room(g,"power").halt=0;
  pack.slots[0].item=null;
  assert.deepEqual(active(g,"pack"),["astuccio"]);
  g.staff.find(s=>s.roomId===pack.id).roomId=null;
  assert.deepEqual(active(g,"pack"),[]);
  room(g,"stability").halt=1;
  assert.deepEqual(active(g,"stability"),[]);
});

test("B4 · serialization follows units sold and ignores stale sales",()=>{
  const g=campus();
  g.products=[{id:"prod1",code:"B4-1",indication:model.INDICATIONS[0],price:100,patented:true,patentLeft:40,
    stock:230,targetStock:64,productionMode:"inhouse",weeklyDemand:6,lastSold:0,stockoutWeeks:0,modality:"chimica"}];
  // UX8.7 ties demand to market share, even when shelves are full.
  const noCustomers=model.tick(g);
  assert.equal(noCustomers.products[0].lastSold,0);
  assert.deepEqual(active(noCustomers,"pack"),[]);
  g.playerShare=1;
  const sold=model.tick(g);
  assert.ok(sold.products[0].lastSold>0);
  assert.deepEqual(active(sold,"pack"),["serial"]);
  sold.products[0].stock=0;
  const empty=model.tick(sold);
  assert.equal(empty.products[0].lastSold,0);
  assert.deepEqual(active(empty,"pack"),[]);
  sold.productionReport.week--;
  assert.deepEqual(active(sold,"pack"),[]);
  delete sold.productionReport;
  assert.deepEqual(active(sold,"pack"),[]);
});

test("B4 · the stability archive tracks a live, unblocked dossier",()=>{
  const g=campus();
  g.pipeline=[{id:"d1",code:"B4-1",indication:model.INDICATIONS[0],stage:"dossier",progress:0,waiting:false,
    reviewLeft:0,authority:null,patented:true,modality:"chimica",heat:0,rivalId:null}];
  const started=model.tick(g);
  assert.ok(started.pipeline[0].progress>0);
  assert.deepEqual(active(started,"stability"),["archivio-stab"]);
  started.pipeline[0].waiting=true;
  assert.deepEqual(active(started,"stability"),[]);
  started.pipeline[0].waiting=false;
  started.staff.find(s=>s.role==="regulatory").roomId=null;
  assert.deepEqual(active(started,"stability"),[]);
});
