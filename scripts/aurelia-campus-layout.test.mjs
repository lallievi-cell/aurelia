import "./aurelia-network.test.mjs";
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

test("M3.2c.2 roomComfort enforces strict GMP/lab decor zones, diminishing returns and refunds",()=>{
 const comfortSrc=readFileSync(new URL("../src/tycoon/engine/roomComfort.ts",import.meta.url),"utf8");
 const cMod={exports:{}};
 new Function("module","exports",ts.transpileModule(comfortSrc,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(cMod,cMod.exports);
 const {DECOR_CATALOG,MAX_ROOM_DECOR,decorZoneBlock,roomComfort,decorQualityBonus,roomDecorRefund}=cMod.exports;
 assert.equal(DECOR_CATALOG.length,60);
 const supports=DECOR_CATALOG.filter(d=>d.weight===0&&d.category==="ordine");
 assert.equal(supports.length,26);
 assert.equal(DECOR_CATALOG.length-supports.length,34);
 for(const [id,tech,zone] of [["archivio-ipotesi","scenari-mercato","devstudio"],["vassoio-documenti","specialistiche","verification"],["portaordini","flessibili","plant"],["mappa-segnali","automazione","automation"],["planimetria-elettrica","rete-campus","energycenter"],["portachiavi-interventi","interventi-coordinati","workshop"]]){
  const item=supports.find(d=>d.id===id);
  assert.ok(item,id);
  assert.deepEqual([item.tech,item.zone,item.placement],[tech,zone,"wall"]);
  for(const type of ["devstudio","verification","plant","automation","energycenter","workshop","power","pilot","water"]){
   assert.equal(decorZoneBlock(type,item)===null,type===zone,`${id} in ${type}`);
  }
 }
 assert.equal(MAX_ROOM_DECOR,4);
 // Tech gates: starter warmth + GMP bin unlocked immediately; others progress with tech tree.
 assert.equal(DECOR_CATALOG.find(d=>d.id==="pianta-ulivo").tech,null);
 assert.equal(DECOR_CATALOG.find(d=>d.id==="carrello-ordine").tech,null);
 assert.equal(DECOR_CATALOG.find(d=>d.id==="targa-qualita").tech,"gmp");
 assert.equal(DECOR_CATALOG.find(d=>d.id==="stampa-botanica").tech,"commerciale");
 assert.equal(DECOR_CATALOG.find(d=>d.id==="lampada-ottone").tech,"commerciale");
 assert.equal(DECOR_CATALOG.find(d=>d.id==="libreria-bassa").tech,"formazione");
 const officeOnly=DECOR_CATALOG.filter(d=>d.zone==="office");
 const gmpSafe=DECOR_CATALOG.filter(d=>d.zone==="all");
 assert.equal(officeOnly.length,19);
 assert.equal(gmpSafe.length,10);
 for(const rt of ["pilot","plant","sterile","qc","verification","discovery","stability","preclinical","gown","warehouse","power","water","automation","energycenter","workshop"]){
  for(const d of officeOnly)assert.ok(decorZoneBlock(rt,d),`${d.id} must be blocked in ${rt}`);
  for(const d of gmpSafe)assert.equal(decorZoneBlock(rt,d),null,`${d.id} must be allowed in ${rt}`);
 }
 for(const rt of ["hq","lounge","canteen","regulatory"]){
  for(const d of DECOR_CATALOG)assert.equal(decorZoneBlock(rt,d),d.zone==="proto"?"Solo nel Laboratorio di prototipazione":d.zone==="devstudio"?"Solo nello Studio sviluppo prodotti":d.zone==="meeting"?"Solo in Sala incontri":d.zone==="wellness"?"Solo nel Centro benessere":d.zone==="arcade"?"Solo in Sala giochi":d.zone==="qc"?"Solo in Laboratorio QC":d.zone==="verification"?"Solo nella Sala verifiche":d.zone==="warehouse"?"Solo in Magazzino":d.zone==="hq"?(rt==="hq"?null:"Solo in Direzione"):d.zone==="hr"?"Solo in Ufficio personale":d.zone==="cafe"?"Solo in Caffetteria":d.zone==="pilot"?"Solo nel Locale pilota":d.zone==="classroom"?"Solo in Aula di formazione":d.zone==="power"?"Solo in Centralina":d.zone==="workshop"?"Solo in Officina":d.zone==="plant"?"Solo nell’Impianto GMP":d.zone==="automation"?"Solo nel Centro di automazione":d.zone==="energycenter"?"Solo nel Centro gestione energetica":d.zone==="utility"?"Solo nelle sale tecniche":d.zone==="lounge"&&rt!=="lounge"?"Solo in Sala relax":d.zone==="discovery"?"Solo nel Laboratorio di ricerca":null,`${d.id} must be allowed in ${rt}`);
 }
 // Diminishing returns: 4 distinct categories beat 4 identical plants, and 4th repeat adds 0 weight.
 const same4=roomComfort({type:"lounge",decor:["pianta-ulivo","pianta-ulivo","pianta-ulivo","pianta-ulivo"]});
 const mixed4=roomComfort({type:"lounge",decor:["pianta-ulivo","stampa-botanica","lampada-ottone","libreria-bassa"]});
 assert.ok(mixed4.bonus>same4.bonus,`expected mixed (${mixed4.bonus}) > repeated (${same4.bonus})`);
 assert.ok(mixed4.moraleLift>=1&&mixed4.moraleLift<=4);
 assert.equal(mixed4.workMoraleLift,2);
 assert.equal(roomComfort({type:"power",decor:[]}).workMoraleLift,0);
 const same3=roomComfort({type:"lounge",decor:["pianta-ulivo","pianta-ulivo","pianta-ulivo"]});
 assert.equal(same4.weighted,same3.weighted);
 // Contaminated office decor placed in a cleanroom is ignored by comfort scoring & moraleLift stays 0.
 const illegalInGmp=roomComfort({type:"sterile",decor:["pianta-ulivo","libreria-bassa"]});
 assert.equal(illegalInGmp.bonus,0);
 assert.equal(illegalInGmp.moraleLift,0);
 // Quality stability bonus: online GMP/Lab rooms only, capped globally at +2.
 assert.equal(decorQualityBonus([
  {type:"pilot",decor:["targa-qualita"]},
  {type:"qc",decor:["targa-qualita"]},
  {type:"sterile",decor:["targa-qualita"]},
  {type:"hq",decor:["targa-qualita"]},
 ],()=>true),2);
 assert.equal(decorQualityBonus([{type:"pilot",decor:["targa-qualita"]}],()=>false),0);
 assert.equal(decorQualityBonus([{type:"hq",decor:["targa-qualita"]},{type:"warehouse",decor:["targa-qualita"]}],()=>true),0);
 // Refund is exact 50% of cost.
 assert.equal(roomDecorRefund({decor:["pianta-ulivo","targa-qualita"]}),900+1300);
});
