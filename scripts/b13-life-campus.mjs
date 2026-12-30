import assert from "node:assert/strict";
import {life,office} from "./b13-life-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";

export async function testLife({step,report,capture,page,has}){
 const states=life(),model=load("src/tycoon/model.ts");
 const empty=model.removeGear(states.idle,office(states.idle,"qc").id,1);
 assert.equal(typeof empty,"object");
 const summary=async()=>page.evaluate(()=>{
   const c=window.probe;
   const groups=[...new Set(c.socialGroups.values())].map(g=>g.rounds.map(r=>[...r].map(([id,p])=>[id,p.a,p.b])));
   const stances=[...c.staffStances].map(([id,s])=>[id,s.roomId,s.point.x,s.point.z,s.clear]);
   const guests=c.couriers.map(a=>[a.id,a.group.position.x,a.group.position.z,a.rig.root.userData.workContact?.id]);
   return {groups,stances,guests,visits:window.plan()};
 });
 const history={};
 for(const [name,n] of [["trio",960],["idle",40],["working",150],["checking",150],["delivered",50],["booked",5],["receiving",40]]){
   const frames=await step(n,states[name],name==="working"||name==="checking"||name==="delivered");
   const info=await summary();
   console.log(name+"-info",JSON.stringify(info));
   report(name,frames);
   history[name]={frames,info};
 }
 const {trio,working,checking,booked,receiving}=history;
 const partners=new Set(trio.frames.flatMap(rows=>rows.filter(r=>r[5]==="speak").map(r=>[r[0],r[3]].sort().join("/"))));
 console.log("partners",Array.from(partners));
 assert.deepEqual([...partners].sort(),["p2/p5","p2/p6","p5/p6"]);
 for(const frame of trio.frames){
   for(const a of frame.filter(r=>r[5]==="speak")){
     assert.ok(frame.some(r=>r[0]===a[3]&&r[3]===a[0]&&r[5]==="listen"));
   }
 }
 assert.ok(has(trio.frames,r=>r[0]==="p4"&&r[2]==="wait"&&r[3]==="orders"&&r[6]==="wrist"));
 assert.ok(has(working.frames,r=>r[2]==="handoff"&&r[4]==="reattore"&&Math.abs(r[9])>.6));
 assert.ok(has(checking.frames,r=>r[1]==="working"&&r[4]==="hplc"));
 const watches=checking.frames.findIndex(rows=>rows.some(r=>r[0]==="p3"&&r[2]==="wait"&&r[3]==="quality"&&r[6]==="wrist"));
 const answers=checking.frames.findIndex(rows=>rows.some(r=>r[0]==="p5"&&r[2]==="wait"&&r[3]==="quality"&&r[6]==="seek"));
 assert.ok(watches>=0&&answers>watches,JSON.stringify({watches,answers}));
 assert.equal(booked.info.guests.length,0);
 assert.equal(receiving.info.guests.length,1);
 assert.equal(receiving.info.guests[0][3],"accettazione");
 const interrupted=structuredClone(states.receiving);
 office(interrupted,"warehouse").receipt.issue="sospeso";
 await step(5,interrupted);
 assert.equal((await summary()).guests.length,0);
 await step(10,states.receiving);
 assert.equal((await summary()).guests.length,1);
 if(!process.argv.includes("--audit")){
   await capture("390-receiving","warehouse",1);
   await page.setViewportSize({width:1280,height:800});
   for(const side of [0,1,2,3])await capture("1280-arrival-"+side,"warehouse",side);
   const one=async(game,id,intent,subject,gesture,contact,minStrength=0)=>{
     const frame=await page.evaluate(([g,id,intent,subject,gesture,contact,minStrength])=>{
       const ok=rows=>rows.some(r=>r[0]===id&&r[2]===intent&&(!subject||r[3]===subject)&&
         (!gesture||r[6]===gesture)&&(!contact||r[4]===contact)&&r[10]>=minStrength);
       const rows=window.step(440,g,false,ok).at(-1);
       return ok(rows)?rows:null;
     },[game,id,intent,subject,gesture,contact,minStrength]);
     assert.ok(frame,JSON.stringify({id,intent,subject,gesture,contact}));
     return frame;
   };
   await one(empty,"p4","wait","help","seek",null,.96);
   await capture("1280-help","qc",0);
   await one(states.trio,"p2","conversation","p5","point",null,.94);
   await capture("1280-first","hq",2);
   await one(null,"p2","conversation","p6","point",null,.94);
   await capture("1280-second","hq",2);
   await one(null,"p5","conversation","p6","point",null,.94);
   await capture("1280-third","hq",2);
   await one(states.working,"p3","handoff","p5",null,"reattore");
   await step(5);
   for(const side of [1,3])await capture("1280-signal-"+side,"pilot",side);
   await one(states.checking,"p3","wait","quality","wrist",null,.96);
   await step(4);
   await capture("1280-wait","pilot",0);
   await one(null,"p5","wait","quality","seek",null,.96);
   await step(4);
   await capture("1280-response","pilot",0);
   await step(11);
   for(const side of [0,1,2,3])await capture("1280-check-"+side,"qc",side);
   await page.setViewportSize({width:390,height:844});
   await capture("390-check","qc",0);
   await page.emulateMedia({reducedMotion:"reduce"});
   const rest=await step(45,empty);
   assert.ok(!has(rest,r=>r[5]||r[6]||r[2]==="wait"||r[2]==="conversation"));
   await capture("390-reduced","qc");
 }
 await page.emulateMedia({reducedMotion:"no-preference"});
 await step(5,states.booked);
 const help=await step(30,empty);
 const gone=await summary();
 assert.equal(gone.guests.length,0);
 assert.ok(has(help,r=>r[0]==="p4"&&r[2]==="wait"&&r[6]==="seek"));
}
