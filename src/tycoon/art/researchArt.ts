import type {Modality,Stage} from "@/tycoon/model";
import {pair,type PortraitSpec} from "./technologyPortraits.ts";
const p=(id:string)=>({id,level:1});
/** Each station depicts an actual laboratory or commercial capability, not a fictional molecular structure. */
export const RESEARCH_STATION_ART:Partial<Record<Stage,PortraitSpec>>={
 discovery:{props:[p("banco")],accent:"#a7c7bd",motif:"Banco di scoperta"},
 lead:{props:pair("banco","lcms"),accent:"#b0c9e6",motif:"Caratterizzazione analitica"},
 preclinical:{props:[p("saggi")],accent:"#b9aee2",motif:"Piattaforma saggi"},
 patent:{props:[p("brevetti-desk")],accent:"#dfbf87",motif:"Proprietà intellettuale"},
 phase1:{props:pair("pharmacy","letti"),accent:"#abc9de",motif:"Unità clinica iniziale"},
 phase2:{props:[p("unitdose")],accent:"#a4b9e8",motif:"Unit dose"},
 phase3:{props:pair("unitdose","tmf"),accent:"#b6b0df",motif:"Unit dose e archivio TMF"},
 dossier:{props:[p("dossier")],accent:"#d7bb8a",motif:"Archivio dossier"},
 review:{props:[p("tmf")],accent:"#dec69a",motif:"Documentazione in revisione"},
 approved:{props:[p("pharmacy")],accent:"#a9d2a3",motif:"Farmaco approvato"},
 launched:{props:[p("serial")],accent:"#e2c28e",motif:"Distribuzione commerciale"},
};
export const PROGRAM_COLORS=["#77b6c4","#d4ab66","#a89ad0","#7bbba0","#d78d80","#a4b8db"] as const;
export type ProgramArt={modality:Modality;color:string;variant:number};
export function programArt(code:string,modality:Modality):ProgramArt{
 let hash=2166136261;
 for(let i=0;i<code.length;i++)hash=Math.imul(hash^code.charCodeAt(i),16777619)>>>0;
 const variant=hash%PROGRAM_COLORS.length;
 return {modality,color:PROGRAM_COLORS[variant],variant};
}
