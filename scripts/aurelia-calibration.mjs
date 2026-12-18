import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import ts from "typescript";

// Load actual TS simulation modules without starting React, Vite or a database.
const root = fileURLToPath(new URL("../", import.meta.url));
const cache = new Map();
function load(path) {
  const filename = resolve(root, path);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const nativeRequire = createRequire(filename);
  const localRequire = (id) => id.startsWith("@/")
    ? load("src/" + id.slice(2) + ".ts")
    : nativeRequire(id);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function("require", "module", "exports", "__filename", "__dirname", compiled)(
    localRequire, mod, mod.exports, filename, dirname(filename)
  );
  return mod.exports;
}

const calibration=load("src/tycoon/engine/starterCalibration.ts");
const seeds=Array.from({length:20},(_,i)=>42+i*37);
const trials=[];
for(const profile of calibration.PROFILES){
  for(const seed of seeds){
    const t=calibration.starterTrial(profile,seed);
    assert.deepEqual(t.errors,[],profile+" "+seed);
    for(const s of t.samples){assert.equal(s.reconciliationErrors,0);assert.ok(Number.isSafeInteger(s.cash));}
    trials.push(t);
  }
  console.log("AURELIA_CALIBRATION_PROGRESS",profile,trials.length);
}
const summary=calibration.summarizeTrials(trials);
for(const row of summary)console.log("AURELIA_CALIBRATION",JSON.stringify(row));
mkdirSync("test-results/aurelia-calibration",{recursive:true});
writeFileSync("test-results/aurelia-calibration/results.json",JSON.stringify({seeds,summary,trials:trials.map(({trace,...t})=>t)},null,2));
assert.equal(trials.length,140);

const loungeTrials=[];
for(const mode of ["sofa","coffee","canteen"]){
  const group=[];
  for(const seed of seeds){
    const t=calibration.starterTrial("base",seed,mode);
    assert.deepEqual(t.errors,[],mode+" "+seed);
    for(const s of t.samples)assert.equal(s.reconciliationErrors,0);
    group.push(t);loungeTrials.push(t);
  }
  const comparisons=group.map(t=>{
    const base=trials.find(x=>x.profile==="base"&&x.seed===t.seed);
    return {seed:t.seed,at:t.samples.map((s,i)=>({week:[52,104,260][i],extraLots:s.batches-base.samples[i].batches,extraCoreNet:s.coreNet-base.samples[i].coreNet,visits:s.restVisits??0,bankrupt:s.bankrupt}))};
  });
  const result=calibration.summarizeTrials(group).find(x=>x.profile==="base");
  const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor((values.length-1)/2)];
  console.log("AURELIA_LOUNGE_CALIBRATION",JSON.stringify({mode,n:group.length,result,paired:[0,1,2].map(i=>({week:[52,104,260][i],extraLots:median(comparisons.map(t=>t.at[i].extraLots)),extraCoreNet:median(comparisons.map(t=>t.at[i].extraCoreNet)),visits:median(comparisons.map(t=>t.at[i].visits)),bankrupt:comparisons.filter(t=>t.at[i].bankrupt).length}))}));
}
writeFileSync("test-results/aurelia-calibration/lounge.json",JSON.stringify(loungeTrials.map(({trace,...t})=>t),null,2));
assert.equal(loungeTrials.length,60);

// Same policy and same seeds: merely having extra land must not alter existing starter economics.
const mapPairs=[];
for(const seed of seeds){
 const old=trials.find(x=>x.profile==="base"&&x.seed===seed);
 const next=calibration.starterTrial("base",seed,"none",2);
 assert.deepEqual(next.errors,[], "expanded starter "+seed);
 assert.equal(next.setupCost,old.setupCost);
 assert.equal(next.fixedCost,old.fixedCost);
 assert.equal(next.firstPayout,old.firstPayout);
 assert.deepEqual(next.samples,old.samples,"unused additional terrain must be economically neutral: "+seed);
 mapPairs.push({seed,firstPayout:next.firstPayout,samples:next.samples});
}
console.log("AURELIA_EXPANDED_CALIBRATION",JSON.stringify({pairs:mapPairs.length,parity:true,horizons:[52,104,260]}));
writeFileSync("test-results/aurelia-calibration/expanded-parity.json",JSON.stringify(mapPairs,null,2));

// Reserve-aware expansion policy, same seeds as base. Prices remain provisional.
const landTrials=[];
for(const seed of seeds){
 const t=calibration.starterTrial("base",seed,"none",2,true);
 assert.deepEqual(t.errors,[],"land investment "+seed);
 assert.deepEqual(t.landPurchases.map(p=>p.id),["logistica","servizi","espansione-ovest","espansione-est"]);
 assert.equal(t.landPurchases.reduce((n,p)=>n+p.cost,0),760000);
 assert.ok(t.landPurchases.at(-1).week<=52);
 for(const row of t.samples){assert.equal(row.reconciliationErrors,0);assert.equal(row.bankrupt,false);}
 const baseline=trials.find(x=>x.profile==="base"&&x.seed===seed);
 landTrials.push({seed,purchases:t.landPurchases,at:t.samples.map((row,i)=>({week:[52,104,260][i],cash:row.cash,minCash:row.minCash,extraCoreNet:row.coreNet-baseline.samples[i].coreNet,extraLots:row.batches-baseline.samples[i].batches,bankrupt:row.bankrupt}))});
}
const medianLand=values=>values.slice().sort((a,b)=>a-b)[Math.floor((values.length-1)/2)];
console.log("AURELIA_LAND_CALIBRATION",JSON.stringify({pairs:landTrials.length,investment:760000,bankrupt:0,lastPurchaseWeek:medianLand(landTrials.map(t=>t.purchases.at(-1).week)),horizons:[0,1,2].map(i=>({week:[52,104,260][i],cash:medianLand(landTrials.map(t=>t.at[i].cash)),minCash:medianLand(landTrials.map(t=>t.at[i].minCash)),extraLots:medianLand(landTrials.map(t=>t.at[i].extraLots)),extraCoreNet:medianLand(landTrials.map(t=>t.at[i].extraCoreNet))}))}));
writeFileSync("test-results/aurelia-calibration/land-investment.json",JSON.stringify(landTrials,null,2));
