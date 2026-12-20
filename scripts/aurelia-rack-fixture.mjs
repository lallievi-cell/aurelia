import { accessCampus } from "./aurelia-access-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts");

// Stage a simultaneous arrival at the end of two connected lines.
export function peakCampus(){
  let {g,plant}=accessCampus();
  const lab=g.rooms.find(r=>r.type==="qc").id;
  g.tech.push("analitica","utilities");
  g.stats.batches=3;
  g.guideHidden=true;
  for(let c=4;c<=11;c++)g=m.placeCorridor(g,c,14);
  g=m.acceptOffer(g,g.offers.find(o=>!o.intro).id);
  const first=g.jobs[0];
  Object.assign(first,{status:"active",step:"rilascio",progress:0,materialsReserved:true,roomId:plant,batches:1});
  for(const [type,c,r,gear] of [["power",1,9,"trasformatore"],["pilot",4,0,"reattore"]]){
    g=m.placeRoom(g,type,c,r);
    g=m.installGear(g,g.rooms.at(-1).id,0,gear);
  }
  const pilot=g.rooms.at(-1).id;
  g=m.assign(g,"zz",pilot);
  g.jobs.push({...g.jobs[0],id:"o21",client:"Riviera",roomId:pilot,batches:3,due:99,tier:"pilota"});
  g.staff.push({...g.staff.find(s=>s.id==="analyst"),id:"extra",roomId:lab});
  return {g:m.normalize(g),plant,pilot,lab};
}
