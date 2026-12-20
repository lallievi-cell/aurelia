import assert from "node:assert/strict";
import { mkdirSync,writeFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
const {starterTrial}=load("src/tycoon/engine/starterCalibration.ts");
const pairs=[];
for(let i=0;i<20;i++){
 const seed=42+37*i;
 const [immediate,internal]=["immediate","classroom"].map(mode=>starterTrial("base",seed,"none",2,false,"none","none",mode));
 for(const trial of [immediate,internal]){
   assert.deepEqual(trial.errors,[]);
   assert.ok(trial.firstTech);
   assert.equal(trial.samples.length,3);
   for(const sample of trial.samples)assert.equal(sample.reconciliationErrors,0);
 }
 assert.equal(internal.firstTech,immediate.firstTech);
 pairs.push({seed,week:internal.firstTech,immediate:immediate.samples,internal:internal.samples});
 console.log(seed,internal.firstTech,internal.samples.at(-1).batches-immediate.samples.at(-1).batches);
}
mkdirSync("test-results/aurelia-calibration",{recursive:true});
writeFileSync("test-results/aurelia-calibration/classroom.json",JSON.stringify(pairs,null,2));
