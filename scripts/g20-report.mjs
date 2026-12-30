// Pack the locally captured evidence into an offline viewer. No user save or game assets are loaded.
import { readFileSync,writeFileSync,existsSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const input=process.argv[2]??"test-results/g20", output=process.argv[3]??input;
mkdirSync(output,{recursive:true});
const rows=[];
const encode=file=>readFileSync(join(input,file)).toString("base64");
const scenes=["start","mid","busy"], formats=["wide","phone"];
for(const scene of scenes)for(const format of formats){
  const values=JSON.parse(readFileSync(join(input,scene+"-"+format+".json"),"utf8"));
  const names=["play","near","far"];
  if(scene==="mid")names.push("energycenter","workshop","staff","power");
  const expected=new Set(names.flatMap(name=>[0,1,2,3].map(i=>name+"-"+i)));
  if(scene==="mid")expected.add("reload");
  for(const entry of values){
    const {id,format:f,name,filename}=entry;
    assert.equal(id,scene);
    assert.equal(f,format);
    assert.ok(expected.delete(name),filename);
    assert.equal(filename,[id,f,name].join("-"));
    assert.equal(entry.degrees,name==="reload"?45:[45,-45,-135,135][Number(name.at(-1))]);
    assert.ok(entry.triangles>0&&entry.calls>0);
    rows.push(entry);
  }
  assert.equal(expected.size,0);
}
assert.equal(rows.length,106);
const report=rows.map(({filename,w,h,zoom,degrees,people,triangles,calls,posed,roomLabels,network})=>{
  const eyeHeights=people.map(p=>p.feet[1]-p.face[1]);
  return {filename,w,h,zoom,degrees,calls,triangles,posed,inside:people.length,
    eyeMin:people.length?Math.min(...eyeHeights):null,eyeMax:people.length?Math.max(...eyeHeights):null,
    labels:roomLabels.visible.length,paths:network.paths,signals:network.rooms.length};
});
const csv=[Object.keys(report[0]).join(","),...report.map(row=>Object.values(row).join(","))].join("\n")+"\n";
writeFileSync(join(output,"G2.0-misure.csv"),csv);
const images=Object.fromEntries(report.map(r=>[r.filename,encode(r.filename+".webp")]));
for(const id of scenes)for(const f of formats){
  const name=id+"-"+f+"-play-0-hud";
  images[name]=encode(name+".png");
}
if(existsSync(join(input,"lineup.webp")))images.lineup=encode("lineup.webp");
const template=readFileSync(fileURLToPath(new URL("./g20-viewer.html",import.meta.url)),"utf8");
const html=template.replace("/*DATA*/null",()=>JSON.stringify({images,report}));
writeFileSync(join(output,"Aurelia-G2.0.html"),html);
console.log(report.length+" views + "+(Object.keys(images).length-report.length)+" extras");
