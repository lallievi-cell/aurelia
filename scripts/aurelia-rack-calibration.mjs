import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
const {starterTrial}=load("src/tycoon/engine/starterCalibration.ts");
// A quiet single-line campus should not pay for extra equipment just to chase a bonus.
const pairs=[];
for(let i=0;i<20;i++){
  const seed=42+37*i;
  const [base,rack]=["large","rack"].map(mode=>starterTrial("research",seed,"none",2,false,mode));
  for(const t of [base,rack]){
    assert.deepEqual(t.errors,[]);
    for(const s of t.samples)assert.equal(s.reconciliationErrors,0);
  }
  assert.equal(base.qcInvestment.actualCapacity,rack.qcInvestment.actualCapacity);
  pairs.push({seed,bought:rack.qcInvestment.activationWeek,at:rack.samples.map((s,i)=>({
    week:[52,104,260][i],cash:s.cash,extraCash:s.cash-base.samples[i].cash,
    extraLots:s.batches-base.samples[i].batches,extraOnTime:s.onTime-base.samples[i].onTime,
    blocked:s.blockedWeeks,utilization:s.qcUtilization,bankrupt:s.bankrupt
  }))});
  console.log(seed,pairs.at(-1).bought,pairs.at(-1).at.at(-1).extraCash);
}
assert.ok(pairs.some(p=>p.bought!==null));
mkdirSync("test-results/aurelia-calibration",{recursive:true});
writeFileSync("test-results/aurelia-calibration/rack.json",JSON.stringify(pairs,null,2));
