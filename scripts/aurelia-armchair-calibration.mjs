import assert from "node:assert/strict";
import { mkdirSync,writeFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";

const {starterTrial}=load("src/tycoon/engine/starterCalibration.ts");
const rows=[],modes=["chair","sofa","coffee"];
for(let i=0;i<20;i++){
  const seed=42+37*i,group={seed};
  for(const mode of modes){
    const t=starterTrial("base",seed,mode,2);
    assert.deepEqual(t.errors,[]);
    assert.equal(t.samples.length,3);
    for(const s of t.samples){
      assert.equal(s.reconciliationErrors,0);
      assert.equal(s.stop,null);
    }
    group[mode]=t.samples;
  }
  rows.push(group);
  console.log("seed",seed);
}
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return (sorted[9]+sorted[10])/2;
};
for(const i of [0,1,2]){
  for(const mode of modes){
    const samples=rows.map(row=>row[mode][i]);
    console.log(samples[0].week,mode,{
      visits:median(samples.map(s=>s.restVisits)),
      misses:median(samples.map(s=>s.missedVisits)),
      deliveries:median(samples.map(s=>s.batches)),
      deltaVsSofa:median(rows.map(row=>row[mode][i].batches-row.sofa[i].batches))
    });
  }
}
mkdirSync("test-results/aurelia-calibration",{recursive:true});
writeFileSync("test-results/aurelia-calibration/armchair.json",JSON.stringify(rows,null,2));
