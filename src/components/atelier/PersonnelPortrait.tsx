import {useEffect,useRef,useState} from "react";
import type {Game,Role} from "@/tycoon/model";
import {staffIdentity} from "@/tycoon/art/staffIdentity";
import {staffAttire,type StaffAttire} from "@/tycoon/art/staffAttire";
import {AtelierIcon} from "./Atelier";

export const ROLE_INK: Record<Role, string> = {
  operator: "#1b7a64",
  qa: "#c88812",
  scientist: "#12262c",
  clinical: "#8a4b45",
  regulatory: "#3d5c66",
  commercial: "#8a5a12",
};
function mono(name: string) {
  const bits = name.split(" ");
  return `${bits[0]?.[0] ?? ""}${bits[1]?.[0] ?? ""}`.toUpperCase();
}

export function PersonnelPortrait({member,game,attireOverride}:{member:Pick<Game["staff"][number],"id"|"name"|"role">&{qualification?:string};game:Game;attireOverride?:StaffAttire}){
 const host=useRef<HTMLSpanElement>(null);
 const [image,setImage]=useState<{key:string;src:string}|null>(null);
 const cell=game.staffMotion?.[member.id]?.cell;
 const room=cell?game.rooms.find(r=>r.id===game.tiles[cell.r]?.[cell.c]?.roomId):undefined;
 const attire=attireOverride??staffAttire(room?.type);
 const badge=member.qualification??"";
 const identity=staffIdentity(member.id,member.name);
 const key=JSON.stringify([member.id,member.role,attire,identity,badge]);
 useEffect(()=>{
  let alive=true,started=false;
  const load=()=>{if(started||!alive)return;started=true;import("@/tycoon/art/catalogPreviews").then(m=>m.staffPortrait(member.id,member.role,attire,member.name,badge)).then(src=>{if(alive&&src)setImage({key,src});}).catch(()=>{});};
  const observer=typeof IntersectionObserver!=="undefined"&&host.current?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{root:host.current.closest(".aurelia-personnel-gallery"),rootMargin:"24px"}):null;
  if(observer&&host.current)observer.observe(host.current);else load();
  return()=>{alive=false;observer?.disconnect();};
 },[key]);
 const ready=image?.key===key;
 return <span ref={host} className="aurelia-personnel-emblem" style={{background:ROLE_INK[member.role]}} data-testid={"personnel-portrait-"+member.id} data-art-state={ready?"ready":"fallback"} data-attire={attire} data-staff-identity={JSON.stringify(identity)} aria-hidden="true">{ready?<img src={image.src} alt="" width={192} height={192} draggable={false}/>:<><AtelierIcon name="staff"/><b>{mono(member.name)}</b></>}</span>;
}
