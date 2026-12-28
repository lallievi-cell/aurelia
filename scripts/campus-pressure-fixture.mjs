import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {accessCampus} from "./aurelia-access-fixture.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts"),guide=load("src/tycoon/engine/guidance.ts");
export function scenario(mode){
 let g=["door","cold"].includes(mode)?accessCampus().g:sim.setupPilot(m.newGame("Aurora","sintesi",2)).game;
 const update=next=>{if(typeof next==="string")throw new Error(next);g=next};
 const room=type=>g.rooms.find(r=>r.type===type);
 const build=(type,c,r,gear=[])=>{
   update(m.placeRoom(g,type,c,r));
   const id=g.rooms.at(-1).id;
   gear.forEach((key,i)=>update(m.installGear(g,id,i,key)));
   return id;
 };
 g.guideHidden=true;g.stats.batches=12;g.cash=1e7;
 g.tech.push("utilities","acquisti","freddo","monitoraggio","acque","riserva","formazione","benessere","recupero","reattore50","analitica");
 if(mode==="course"||mode==="rest"){
   const type=mode==="course"?"classroom":"wellness";
   const site=guide.loungeBuildCell(g,type);
   const id=build(type,site.c,site.r,type==="classroom"?["docente","lavagna-aula"]:["postazione-recupero","console-appuntamenti"]);
   const op=g.staff.find(s=>s.role==="operator");
   op.energy=20;
   update(mode==="course"?m.startCourse(g,id,op.id):m.bookRecovery(g,id,op.id,2));
   return g;
 }
 update(m.buyParcel(g,"logistica"));
 if(mode==="grid"){
   for(let c=4;c<=13;c++)update(m.placeCorridor(g,c,5));
   build("power",8,3,["quadro-consumi","accumulatore"]);
   const cold=build("cold",12,3,["freezer","allarme"]);
   update(m.installGear(g,room("qc").id,1,"hplc"));
   update(m.installGear(g,room("pilot").id,1,"filtro-pilota"));
   update(m.upgradeGear(g,room("pilot").id,0));
   update(m.prioritizeRoom(g,room("pilot").id));
   room("power").reserveCharge=1;
   update(m.setReserveTarget(g,cold));
   return g;
 }
 if(mode==="cold"){
   for(let c=4;c<=12;c++)update(m.placeCorridor(g,c,5));
   build("cold",10,3,["freezer","allarme"]);
   const p=build("power",1,8,["trasformatore","generatore"]);
   update(m.upgradeGear(g,p,0));
   build("water",1,10,["pw"]);
   const id=build("sterile",4,13,["bioreattore"]);
   update(m.assign(g,"zz",id));
   const offer=g.offers.find(o=>!o.intro);
   Object.assign(offer,{tier:"sterile",api:1,solvent:1,eccipient:0,vials:4,batches:2});
   update(m.acceptOffer(g,offer.id));
   g.autoBuy=false;g.vials=1;
   for(let i=0;i<3;i++)update(m.tick(g));
   assert.equal(m.productionStatus(g,g.jobs[0]).issue,"manual");
   return g;
 }
 assert.equal(mode,"door");
 for(let c=4;c<=12;c++)update(m.placeCorridor(g,c,5));
 for(let c=4;c<=9;c++)update(m.placeCorridor(g,c,9));
 update(m.placeCorridor(g,9,8));
 for(const [x,y] of [[0,3],[9,6]]){
   const id=build("warehouse",x,y);
   update(m.installGear(g,id,0,"scaffale","api"));
 }
 return g;
}
