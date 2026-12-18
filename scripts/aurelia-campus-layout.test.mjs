import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../src/tycoon/engine/campusLayout.ts",import.meta.url),"utf8");
const mod={exports:{}};
new Function("module","exports",ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod,mod.exports);
const {campusLayout,landAt,landArea,adjacentLand,canExtendLand,layoutErrors,matchesLayoutDimensions}=mod.exports;
const fixture=JSON.parse(readFileSync(new URL("../docs/implementation/fixtures/campus-32x24.json",import.meta.url),"utf8"));
test("versioned map geometry completely covers both maps without overlapping plots",()=>{
 const old=campusLayout(),next=campusLayout(2);
 assert.equal(old.version,1);assert.deepEqual([old.cols,old.rows],[20,16]);
 assert.deepEqual([next.cols,next.rows],[32,24]);
 assert.deepEqual(layoutErrors(old),[]);assert.deepEqual(layoutErrors(next),[]);
 assert.equal(next.parcels.reduce((s,p)=>s+landArea(p),0),768);
 assert.equal(landArea(next.parcels.find(p=>p.id==="fondazione")),120);
 assert.equal(next.parcels.length,8);
 for(const p of fixture.parcels)assert.deepEqual(new Set(adjacentLand(next,p.id)),new Set(p.touch));
 assert.equal(landAt(old,8,0).id,"logistica");assert.equal(landAt(next,8,0).id,"fondazione");
 assert.equal(landAt(next,32,0),undefined);assert.equal(landAt(next,.5,0),undefined);
 assert.ok(canExtendLand(next,["fondazione"],"logistica"));
 assert.ok(canExtendLand(next,["fondazione"],"produzione"));
 assert.equal(canExtendLand(next,["fondazione"],"scienza"),false);
 assert.equal(canExtendLand(next,["fondazione"],"fondazione"),false);
});
test("legacy dimensions remain isolated and invalid map geometry is rejected",()=>{
 const old=campusLayout(),next=campusLayout(2);
 const tiles=Array.from({length:16},()=>Array(20).fill(null));
 assert.ok(matchesLayoutDimensions(old,tiles));
 assert.equal(matchesLayoutDimensions(next,tiles),false);
 assert.throws(()=>campusLayout(3));
 const bad=structuredClone(next);bad.parcels[1].c0=11;
 assert.ok(layoutErrors(bad).some(e=>e.startsWith("overlap:")));
 const gap=structuredClone(next);gap.parcels[1].c0=13;
 assert.ok(layoutErrors(gap).includes("incomplete coverage"));
});
test("both approved starter examples are connected and leave more free land than old starter",()=>{
 const next=campusLayout(2),key=(c,r)=>c+","+r;
 const neighbors=(c,r)=>[[c-1,r],[c+1,r],[c,r-1],[c,r+1]];
 const garden=new Set(next.garden.map(p=>key(p.c,p.r)));
 for(const l of fixture.layouts){
  const used=new Set(garden),reserve=(c,r)=>{assert.equal(landAt(next,c,r)?.id,"fondazione");assert.equal(used.has(key(c,r)),false);used.add(key(c,r));};
  const corridors=new Set(l.corridors.map(([c,r])=>{reserve(c,r);return key(c,r);}));
  const queue=[l.corridors[0]],reach=new Set();
  for(let i=0;i<queue.length;i++){const [c,r]=queue[i],k=key(c,r);if(reach.has(k))continue;reach.add(k);for(const n of neighbors(c,r))if(corridors.has(key(...n))&&!reach.has(key(...n)))queue.push(n);}
  assert.equal(reach.size,corridors.size);
  for(const [id,c,r,w,h] of l.rooms){let door=false;for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++){reserve(x,y);if(neighbors(x,y).some(n=>reach.has(key(...n))))door=true;}assert.ok(door,id);}
  assert.equal(120-used.size,fixture.geometryChecks.layouts.find(x=>x.id===l.id).freeCells);
  assert.ok(120-used.size>50);
 }
});
