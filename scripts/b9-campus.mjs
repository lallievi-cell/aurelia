import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
export const rooms=["canteen","lounge","classroom"];
export const office=(game,type)=>game.rooms.find(r=>r.type===type);
export const variants=[
  ["banco-coppie","divano"],
  ["postazione-tutor","angolo-lettura"],
  ["simulatore","poltrona"],
  ["banco-qualifiche","divano"]
];

export function ok(result){
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
}

// Start from an actual pilot line with a connected aisle. Extra QA staff and
// operators cover their colleagues while they attend a course or take a break.
export function campus(desk="banco-coppie",lounge="divano",warmup=0){
  const initial=setupPilot(model.newGame("B9","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=model.tick(model.tick(initial.game));
  g.guideHidden=true;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","formazione","benessere","didattica","tutoraggio","specializzazione","gmp");
  g=ok(model.placeCorridor(g,5,2));
  g=ok(model.placeCorridors(g,[{c:3,r:6},{c:3,r:7},{c:3,r:8}]));
  for(const [type,c,r,ids] of [
    ["power",1,7,["trasformatore"]],
    ["canteen",6,2,["bancone-mensa","tavolo-mensa"]],
    ["lounge",4,5,[lounge,"caffe"]],
    ["classroom",0,5,["docente","lavagna-aula",desk]]
  ]){
    g=ok(model.placeRoom(g,type,c,r));
    const {id}=office(g,type);
    for(const [index,item] of ids.entries())g=ok(model.installGear(g,id,index,item));
  }
  // Keep the trainees' places free for their return and use normal capacity
  // checks for all six employees, including the second QC department.
  const pilot=office(g,"pilot").id,qc=office(g,"qc").id;
  g=ok(model.resizeRoom(g,pilot,{c:4,r:0,w:4,h:2}));
  g=ok(model.installGear(g,pilot,1,"cappa"));
  g=ok(model.placeRoom(g,"qc",4,8,{w:4,h:2}));
  const annex=g.rooms.at(-1).id;
  g=ok(model.installGear(g,annex,0,"bilancia"));
  for(const id of [pilot,qc,annex])g=ok(model.upgradeRoom(ok(model.upgradeRoom(g,id)),id));
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  qa.skill=5;
  const homes=[pilot,qc,pilot,annex,annex,annex];
  for(const [index,name] of ["Ada","Dario","Lia","Mara","Nico","Ugo"].entries()){
    const id="b9-"+index,home=homes[index];
    g.staff.push({...(home===pilot?op:qa),id,name,roomId:null,energy:99});
    g=ok(model.assign(g,id,home));
  }
  // Distinct weeks give each visit a fresh route token in the same scene.
  for(let i=0;i<=warmup;i++)g=model.tick(g);
  assert.deepEqual(model.powerReport(g).off,[]);
  for(const s of g.staff)if(s.id.startsWith("b9-")){
    assert.equal(g.staffMotion[s.id].state,"arrived");
    s.energy=s.roomId===pilot?20:44;
  }
  const {id}=office(g,"classroom");
  if(desk==="simulatore")return ok(model.startCourse(g,id,op.id));
  if(desk==="banco-qualifiche")return ok(model.startQualification(g,id,op.id,"pilot"));
  return ok(model.startJointCourse(g,id,op.id,qa.id,desk==="banco-coppie"?"pair":"tutor"));
}
