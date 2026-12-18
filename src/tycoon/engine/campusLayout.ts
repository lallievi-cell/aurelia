/** Versioned geometry only. Runtime integration, pricing and unlocks follow separately. */
export type CampusLayoutVersion=1|2;
export type LandId="fondazione"|"logistica"|"produzione"|"scienza"|"clinica"|"servizi"|"espansione-ovest"|"espansione-est";
export type LandCell={c:number;r:number};
export type LandRect={id:LandId;c0:number;r0:number;c1:number;r1:number};
export type CampusLayout={version:CampusLayoutVersion;cols:number;rows:number;parcels:readonly LandRect[];garden:readonly LandCell[]};
const legacy:CampusLayout={version:1,cols:20,rows:16,parcels:[
 {id:"fondazione",c0:0,r0:0,c1:8,r1:8},
 {id:"logistica",c0:8,r0:0,c1:14,r1:8},
 {id:"produzione",c0:0,r0:8,c1:14,r1:16},
 {id:"scienza",c0:14,r0:0,c1:20,r1:8},
 {id:"clinica",c0:14,r0:8,c1:20,r1:16},
],garden:[{c:6,r:6},{c:7,r:6},{c:6,r:7},{c:7,r:7}]};
const expanded:CampusLayout={version:2,cols:32,rows:24,parcels:[{"id":"fondazione","c0":0,"r0":0,"c1":12,"r1":10},{"id":"logistica","c0":12,"r0":0,"c1":22,"r1":10},{"id":"scienza","c0":22,"r0":0,"c1":32,"r1":10},{"id":"produzione","c0":0,"r0":10,"c1":12,"r1":17},{"id":"servizi","c0":12,"r0":10,"c1":22,"r1":17},{"id":"clinica","c0":22,"r0":10,"c1":32,"r1":17},{"id":"espansione-ovest","c0":0,"r0":17,"c1":16,"r1":24},{"id":"espansione-est","c0":16,"r0":17,"c1":32,"r1":24}],garden:[{"c":6,"r":6},{"c":7,"r":6},{"c":6,"r":7},{"c":7,"r":7},{"c":10,"r":8},{"c":11,"r":8},{"c":10,"r":9},{"c":11,"r":9}]};
/** Missing metadata is legacy, not the latest layout. Never reinterpret an old campus. */
export function campusLayout(version?:CampusLayoutVersion):CampusLayout{
 if(version===undefined||version===1)return legacy;
 if(version===2)return expanded;
 throw new Error("Unsupported campus layout version");
}
export function landAt(layout:CampusLayout,c:number,r:number):LandRect|undefined{
 if(!Number.isSafeInteger(c)||!Number.isSafeInteger(r)||c<0||r<0||c>=layout.cols||r>=layout.rows)return undefined;
 return layout.parcels.find(p=>c>=p.c0&&c<p.c1&&r>=p.r0&&r<p.r1);
}
export function shareLandEdge(a:LandRect,b:LandRect){
 return ((a.c1===b.c0||b.c1===a.c0)&&Math.min(a.r1,b.r1)>Math.max(a.r0,b.r0))||
 ((a.r1===b.r0||b.r1===a.r0)&&Math.min(a.c1,b.c1)>Math.max(a.c0,b.c0));
}
export function adjacentLand(layout:CampusLayout,id:LandId):LandId[]{
 const p=layout.parcels.find(x=>x.id===id);
 return p?layout.parcels.filter(x=>x!==p&&shareLandEdge(p,x)).map(x=>x.id):[];
}
export function landArea(p:LandRect){return (p.c1-p.c0)*(p.r1-p.r0);}
export function canExtendLand(layout:CampusLayout,owned:readonly LandId[],id:LandId){
 return !owned.includes(id)&&adjacentLand(layout,id).some(p=>owned.includes(p));
}
/** Explicit validation for future save integration; absent version only accepts the legacy dimensions. */
export function matchesLayoutDimensions(layout:CampusLayout,tiles:readonly (readonly unknown[])[]){
 return tiles.length===layout.rows&&tiles.every(row=>Array.isArray(row)&&row.length===layout.cols);
}
export function layoutErrors(layout:CampusLayout):string[]{
 const errors:string[]=[],seen=new Set<string>(),ids=new Set<LandId>();
 for(const p of layout.parcels){
  if(ids.has(p.id))errors.push("duplicate:"+p.id);ids.add(p.id);
  if(![p.c0,p.c1,p.r0,p.r1].every(Number.isSafeInteger)||p.c0<0||p.r0<0||p.c1>layout.cols||p.r1>layout.rows||p.c1<=p.c0||p.r1<=p.r0){errors.push("bounds:"+p.id);continue;}
  for(let r=p.r0;r<p.r1;r++)for(let c=p.c0;c<p.c1;c++){const k=c+","+r;if(seen.has(k))errors.push("overlap:"+k);seen.add(k);}
 }
 if(seen.size!==layout.cols*layout.rows)errors.push("incomplete coverage");
 const reached=new Set<LandId>(ids.has("fondazione")?["fondazione"]:[]);
 for(let i=0;i<ids.size;i++)for(const id of ids)if(adjacentLand(layout,id).some(x=>reached.has(x)))reached.add(id);
 if(reached.size!==ids.size||!reached.has("fondazione"))errors.push("disconnected land");
 const gardens=new Set<string>();
 for(const g of layout.garden){const k=g.c+","+g.r;if(!landAt(layout,g.c,g.r)||gardens.has(k))errors.push("garden:"+k);gardens.add(k);}
 return errors;
}
