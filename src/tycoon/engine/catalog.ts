import { ROOMS, GEAR, TECH, PARCELS, type RoomDef, type GearDef, type TechDef } from "@/tycoon/model";

/** Pure structural checks. Runtime effect/asset coverage is a separate acceptance gate. */
export function catalogErrors(rooms:readonly RoomDef[]=ROOMS,gear:readonly GearDef[]=GEAR,tech:readonly TechDef[]=TECH):string[]{
  const errors:string[]=[];
  const unique=(label:string,ids:string[])=>{const seen=new Set<string>();for(const id of ids){if(seen.has(id))errors.push(label+": duplicate "+id);seen.add(id);}return seen;};
  const roomIds=unique("room",rooms.map(r=>r.type)),gearIds=unique("gear",gear.map(g=>g.id)),techIds=unique("tech",tech.map(t=>t.id));
  const parcels=new Set<string>(PARCELS.map(p=>p.id));
  const money=(x:number)=>Number.isSafeInteger(x)&&x>=0;
  const positive=(x:number)=>Number.isSafeInteger(x)&&x>0;
  for(const r of rooms){
    if(!positive(r.w)||!positive(r.h)||!positive(r.max)||!positive(r.anchors)||r.anchorsExpanded<r.anchors||r.anchors>r.w*r.h)errors.push(r.type+": invalid geometry");
    if(!money(r.shell)||!money(r.upkeep))errors.push(r.type+": invalid cost");
    if(r.tech&&!techIds.has(r.tech))errors.push(r.type+": missing tech "+r.tech);
    for(const id of r.parcels)if(!parcels.has(id))errors.push(r.type+": missing parcel "+id);
    for(const id of Object.values(r.need))if(id&&!gearIds.has(id)&&id!=="wfi-ready")errors.push(r.type+": missing upgrade gear "+id);
  }
  for(const g of gear){
    if(!roomIds.has(g.room))errors.push(g.id+": missing room "+g.room);
    if(g.tech&&!techIds.has(g.tech))errors.push(g.id+": missing tech "+g.tech);
    if(!money(g.cost)||!money(g.upkeep)||!money(g.kw)||!money(g.supply)||!positive(g.maxLevel)||!positive(g.limit)||g.kw*g.supply>0)errors.push(g.id+": invalid parameters");
    for(const [level,id] of Object.entries(g.levelTech??{}))if(Number(level)<2||Number(level)>g.maxLevel||!id||!techIds.has(id))errors.push(g.id+": invalid level unlock "+level);
  }
  const done=new Set<string>(),visiting=new Set<string>();
  const visit=(id:string)=>{if(done.has(id))return;if(visiting.has(id)){errors.push("technology cycle "+id);return;}visiting.add(id);const node=tech.find(t=>t.id===id);if(node)for(const req of node.need){if(!techIds.has(req))errors.push(id+": missing prerequisite "+req);else visit(req);}visiting.delete(id);done.add(id);};
  for(const t of tech){if(!money(t.cash)||!money(t.sci))errors.push(t.id+": invalid cost");visit(t.id);}
  return errors;
}
