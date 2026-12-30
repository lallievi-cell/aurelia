import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {office,ok} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
export const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
export {office};

// One connected save. Only research points are seeded. All purchases, people,
// reservations, reports and paths come from the same actions as in the game.
export function life(){
  const {game,errors}=setupPilot(model.newGame("Riviera Tre","sintesi",2));
  assert.deepEqual(errors,[]);
  let g=game;
  g.guideHidden=true;
  const research=["gmp","analitica","acquisti","movimentazione","ricevimento"];
  g.science=research.reduce((n,id)=>n+model.techDef(id).sci,0);
  for(const id of research)g=ok(model.buyTech(g,id));

  const pilot=office(g,"pilot").id,qc=office(g,"qc").id,warehouse=office(g,"warehouse").id;
  const partner=g.candidates.find(s=>s.role==="operator").id;
  for(const person of g.candidates)g=ok(model.hire(g,person.id));
  // The spare tile for slot 0 backs onto the wall. Slot 1 leaves the controls
  // accessible from the entrance and is the only active QC workstation.
  g=ok(model.removeGear(g,qc,0));
  g=ok(model.installGear(g,qc,1,"hplc"));
  g=ok(model.installGear(g,pilot,1,"cappa"));
  g=ok(model.installGear(g,warehouse,1,"accettazione"));
  g=ok(model.installGear(g,warehouse,2,"pianificatore"));
  g=ok(model.upgradeRoom(g,pilot));
  g=ok(model.upgradeRoom(g,pilot));

  const trio=model.tick(g);
  const idle=model.tick(ok(model.assign(trio,partner,pilot)));
  // The short introductory contract finishes within the first QC week.
  // A subsequent two-lot order keeps the second lot on screen during QC.
  const intro=ok(model.acceptOffer(idle,idle.offers.find(o=>o.intro).id));
  const open=model.tick(model.tick(intro));
  const offer=open.offers.find(o=>!o.intro&&o.tier==="pilota"&&o.batches===2);
  assert.ok(offer);
  const starting=model.tick(ok(model.acceptOffer(open,offer.id)));
  const working=model.tick(starting);
  const checking=model.tick(working);
  const delivered=model.tick(checking);
  // Receiving is automated. The warehouse has no assignable staff role.
  const booked=ok(model.bookReceipt(delivered,warehouse,"api",2,1));
  const receiving=model.tick(booked);
  return {trio,idle,starting,working,checking,delivered,booked,receiving};
}
