import assert from "node:assert/strict";
import {life,office,staffPresentation} from "./b13-life-fixture.mjs";
import {ok} from "./b13-free-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";

// Exercise real scene updates and the GLB renderer using ordinary saved games.
// Run via scripts/b13-campus.mjs <output> --people [--audit].
export async function testPeople({step,capture,page,has,free,checkTransition}){
  const show=!process.argv.includes("--audit"),states=life(),model=load("src/tycoon/model.ts");
  await page.evaluate(()=>{
    const snap=window.snap;
    window.snap=()=>snap().map((row,i)=>{
      const a=window.probe.staffAgents[i],d=a.rig.root.userData;
      return [...row,a.leisure?.seat.kind??null,a.leisure?.weight??0,d.coordination??null,
        d.seatedActivity??d.counterKind??null,a.leisure?.seat.index??null,!!a.routePlayback?.pending.length,
        d.cafeGesture?.role==="guest"?d.cafeGesture.kind:null];
    });
  });
  const start=await step(19,states.trio);
  if(show)await capture("390-trio","hq",1);
  const speakers=new Set();
  for(const rows of [...start,...await step(52)]){
    const who=rows.find(r=>r[5]==="speak");
    if(!who)continue;
    speakers.add(who[0]);
    const listeners=rows.filter(r=>r[5]==="listen"&&r[3]===who[0]);
    assert.equal(listeners.length,2,JSON.stringify(rows));
    assert.ok(listeners.some(r=>r[0]===who[3]));
  }
  console.log("trio",Array.from(speakers));
  assert.equal(speakers.size,3);
  const reading=await page.evaluate(g=>window.step(285,g,false,rows=>
    rows.some(r=>r[0]==="b13-leo"&&r[11]==="angolo-lettura"&&r[12]>.999)),free);
  const reader=reading.at(-1).find(r=>r[0]==="b13-leo");
  console.log("reading",reader);
  assert.equal(reader[11],"angolo-lettura");
  assert.equal(reader[1],"idle");
  assert.equal(reader[2],"rest");
  assert.ok(reader[12]>.999);
  if(show)await capture("390-lettura","lounge");
  const order=ok(model.assign(free,"b13-leo",office(free,"pilot").id));
  const next=model.tick(order);
  await checkTransition(order,["b13-leo"]);
  const rise=(await step(10)).map(rows=>rows.find(r=>r[0]==="b13-leo"));
  assert.equal(rise[0][2],"withdraw");
  assert.ok(rise.every(r=>!r[11]));
  assert.ok(!rise.at(-1)[14]&&!rise.at(-1)[2]);
  assert.ok(Math.hypot(rise[0][7]-reader[7],rise[0][8]-reader[8])<.14);
  // Leo is tired enough to qualify for a real scheduled break later this
  // week. Check that the ordinary visit cleared before that reservation.
  assert.ok(staffPresentation(next).find(r=>r.staffId==="b13-leo").loungeVisit);
  await checkTransition(next,["b13-leo"]);
  const exit=(await step(120)).map(rows=>rows.find(r=>r[0]==="b13-leo"));
  let largest=0,previous=rise.at(-1);
  for(const r of exit){
    largest=Math.max(largest,Math.hypot(previous[7]-r[7],previous[8]-r[8]));
    previous=r;
  }
  console.log("exit",largest,Array.from(new Set(exit.map(r=>r[2]))),exit.at(-1));
  console.log("exit poses", [...new Set(exit.map(r=>[r[1],r[2],r[11],r[14],r[16]].join("/")))]);
  assert.ok(exit.every(r=>!r[11]&&r[2]!=="withdraw"));
  assert.ok(exit.some(r=>r[14]==="read"&&r[1]==="resting"));
  assert.ok(exit.filter(r=>!r[16]).every(r=>!r[14]));
  assert.ok(exit.some(r=>r[16])&&!exit.at(-1)[16]);
  // A free visit only serves once. Start a fresh visit after Leo's trip.
  await step(1,states.idle);
  const visits=await step(265,free);
  const places=new Set(visits.flatMap(rows=>rows.filter(r=>r[12]>.995).map(r=>r[11])));
  console.log("seats in use",Array.from(places));
  assert.ok(places.has("angolo-lettura")&&places.has("tavolo-gioco"));
  // The coffee break now has a handoff and a single guest holding the cup.
  const drinkers=visits.map(rows=>rows.filter(r=>r[17]==="drink"));
  assert.ok(drinkers.every(people=>people.length<=1));
  assert.ok(drinkers.some(people=>people.length===1),"Expected a drink during a free visit");
  for(const rows of visits){
    const occupied=rows.filter(r=>r[12]>0).map(r=>r[11]+"-"+r[15]);
    assert.equal(occupied.length,new Set(occupied).size);
  }
  await step(10,states.idle);
  const pair=await step(104,states.working);
  const exchange=pair.flatMap(rows=>rows.filter(r=>r[13]));
  console.log("work",Array.from(new Set(exchange.map(r=>r[0]+"/"+r[13]+"/"+(r[4]??r[6])))));
  assert.deepEqual([...new Set(exchange.map(r=>r[13]))],["show","answer","verify","confirm"]);
  for(const r of exchange){
    assert.equal(r[2],"handoff");
    assert.ok(!r[16]);
    if(r[0]==="p3")assert.ok(r[3]==="p5"&&r[4]==="reattore");
    else assert.ok(r[0]==="p5"&&r[3]==="p3"&&r[6]===(r[13]==="verify"?"point":"nod"));
  }
  assert.ok(exchange.some(r=>r[13]==="confirm"&&Math.abs(r[9])>.6));
  if(show){
    await page.setViewportSize({width:1280,height:800});
    await step(2,states.idle);
    await page.evaluate(g=>window.step(200,g,false,rows=>rows.some(r=>r[13]==="verify"&&r[10]>.9)),states.working);
    await capture("1280-verifica","pilot");
    await step(18);
    await capture("1280-risposta","pilot");
  }
  const checking=await step(80,states.checking,true);
  assert.ok(!has(checking,r=>r[13]||r[2]==="handoff"));
  await page.emulateMedia({reducedMotion:"reduce"});
  for(const g of [states.trio,states.working,free]){
    const paused=await step(120,g);
    assert.ok(!has(paused,r=>r[11]||r[5]||r[13]));
  }
  console.log("reduced motion verified");
}
