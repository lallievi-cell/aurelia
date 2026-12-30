import assert from "node:assert/strict";
import test from "node:test";
import {workCue} from "../src/tycoon/art/staffRoutine.ts";

function exchange(seed,team){
  const events=new Map();
  for(let f=0;f<670;f++){
    const t=f/60;
    const lead=workCue(t,seed,true,true,false,team);
    const support=workCue(t,seed,false,true,false,team);
    assert.ok(!(lead&&support));
    const signal=lead??support;
    if(!signal)continue;
    const {exchange,strength,activity}=signal;
    assert.ok(strength>0&&strength<=1);
    if(!events.has(exchange))events.set(exchange,{start:t,actor:lead?"lead":"assistant",activity});
  }
  return events;
}

test("B15 · each colleague initiates and acknowledges once, without simultaneous calls",()=>{
  for(const seed of [0,.5,.999]){
    const events=exchange(seed,{lead:"svelto",partner:"curioso"});
    assert.deepEqual([...events].map(([key,v])=>[key,v.actor,v.activity]),[
      ["show","lead","point"],["answer","assistant","nod"],
      ["verify","assistant","point"],["confirm","lead","nod"],
    ]);
    for(const lead of [false,true])for(const clean of [false,true]){
      for(let f=0;f<200;f++){
        const solo=workCue(f/10,seed,lead,false,clean);
        if(solo){assert.equal(solo.exchange,undefined);assert.equal(solo.activity,clean?"nod":"jot")}
      }
    }
  }
});

test("B15 · initiative and reaction delay reflect the people at each station",()=>{
  const early=exchange(.28,{lead:"svelto",partner:"curioso"});
  const late=exchange(.28,{lead:"calmo",partner:"calmo"});
  const time=(e,key)=>e.get(key).start;
  assert.equal(time(early,"show"),time(late,"show"));
  assert.ok(time(early,"answer")<time(late,"answer"));
  assert.ok(time(early,"verify")<time(late,"verify")-1);
  assert.ok(time(early,"confirm")-time(early,"verify")<time(late,"confirm")-time(late,"verify"));
});
