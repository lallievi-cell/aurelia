// Join reference shots by identity, never by position. Run from repository root.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const root=process.argv[2]||"test-results/g212";
const out=process.argv[3]||"docs/art/g212";
const read=p=>readFileSync(p,"utf8");
const [fields,...rows]=read("docs/art/g20/G2.0-misure.csv").trim().split(/\r?\n/).map(line=>line.split(","));
const old=rows.map(cells=>Object.fromEntries(fields.map((f,i)=>[f,i?Number(cells[i]):cells[i]])));
const matrix=dir=>JSON.parse(read(join(root,dir,"index.json")));
const before=matrix("before"),after=matrix("after");
const index=data=>{
  const byName=new Map(data.map(row=>[row.filename,row]));
  assert.equal(byName.size,106);
  assert.equal(byName.size,data.length);
  return byName;
};
const base=index(old),previous=index(before);
index(after);
const lines=["filename,w,h,zoom,degrees,overlay,calls20,calls211,calls212,triangles20,triangles211,triangles212,geometries211,geometries212,textures211,textures212,posed211,posed212,inside211,inside212,identicalWebp"];
for(const d of after){
  const k=d.filename,a=base.get(k),b=previous.get(k);
  assert.ok(a&&b,k);
  for(const key of ["zoom","degrees","w","h"]){
    assert.equal(b[key],d[key],k+" "+key);
    if(a[key]!==d[key])console.warn("Different from G2.0",k,key,a[key],d[key]);
  }
  for(const key of ["center","overlay","tier","dpr","rooms"])assert.deepEqual(b[key],d[key],k+" "+key);
  assert.deepEqual(b.people.map(p=>p.id),d.people.map(p=>p.id),k+" staff");
  assert.equal(b.posed,d.posed,k+" poses");
  assert.ok(d.calls>0&&d.triangles>0,k);
  lines.push([k,d.w,d.h,d.zoom,d.degrees,d.overlay,a.calls,b.calls,d.calls,
    a.triangles,b.triangles,d.triangles,b.geometries,d.geometries,b.textures,d.textures,
    b.posed,d.posed,b.people.length,d.people.length,
    Number(readFileSync(join(root,"before",k+".webp")).equals(readFileSync(join(root,"after",k+".webp"))))].join(","));
}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,"G2.12-misure.csv"),lines.join("\n")+"\n");
for(const filter of ["","-wide-","-phone-","-near-","-play-","-far-","busy-"]){
  const group=after.filter(d=>d.filename.includes(filter));
  const stats=key=>[base,previous,index(after)].map(source=>Math.round(group.reduce((sum,d)=>sum+source.get(d.filename)[key],0)/group.length));
  console.log(filter||"all",group.length,"calls",stats("calls"),"triangles",stats("triangles"));
}

if(process.argv.includes("--samples")){
  const table=["release,format,sample,frameMs,submitMs,calls,triangles,tier"];
  for(const [sub,release] of [["perf0","G2.11"],["perf1","G2.12"]]){
    for(const format of ["phone","wide"]){
      const run=JSON.parse(read(join(root,sub,format+".json")));
      assert.equal(run.format,format);
      assert.deepEqual(run.errors,[]);
      for(const [i,d] of run.samples.entries()){
        table.push([release,format,i+1,d.interval.toFixed(2),d.submit.toFixed(2),d.calls,d.triangles,d.tier].join(","));
      }
    }
  }
  writeFileSync(join(out,"G2.12-frame.csv"),table.join("\n")+"\n");
}
