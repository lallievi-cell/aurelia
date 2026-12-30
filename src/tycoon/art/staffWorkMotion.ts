import type { StaffRigPose } from "./staffRig";
export type WorkMotion="reactor"|"filtration"|"aseptic"|"filling"|"weighing"|"analysis"|"bench"|"console"|"support";
const profiles:Record<string,WorkMotion>={
 reattore:"reactor","reattore-gmp":"reactor",bioreattore:"reactor",
 "filtro-pilota":"filtration",filtro:"filtration",cip:"filtration",
 cappa:"aseptic",isolatore:"aseptic",vestizione:"aseptic",micro:"aseptic",
 riempimento:"filling","fill-sterile":"filling",blister:"filling",astuccio:"filling",unitdose:"filling",serial:"console",
 bilancia:"weighing",hplc:"analysis",lcms:"analysis",saggi:"analysis",climatica:"analysis",
 "banco-prototipi":"bench",comparatore:"console","banco-prove":"analysis","simulatore-mercato":"console",
 "console-rete":"console","terminale-manutenzioni":"console",
 "banco-riparazioni":"bench",banco:"bench",ipc:"bench",sintetizzatore:"bench",toss:"bench",pharmacy:"bench",
 docente:"console",simulatore:"console","banco-qualifiche":"bench",
 colloqui:"bench","tavolo-negoziale":"bench",candidature:"console","terminale-accordi":"console",
 scrivania:"console",sala:"console",registro:"console",dossier:"console","brevetti-desk":"console",
 "monitor-1":"console","monitor-2":"console",biostat:"console",pv:"console",tmf:"console",
};
/** Only an actual working station may produce a machine-specific gesture. */
export function staffWorkMotion(pose:StaffRigPose,gearId?:string|null):WorkMotion|null{
 if(pose==="support")return "support";
 if(pose!=="working"||!gearId)return null;
 return profiles[gearId]??null;
}
type Angles={shoulder:[number,number];elbow:[number,number];spread:[number,number];headPitch:number;headYaw:number;lean:number};
export function sampleWorkMotion(kind:WorkMotion,time:number,seed:number):Angles{
 const t=time*2.7+seed*6.283,s=Math.sin(t),q=Math.sin(t*1.6),pulse=.5+.5*Math.sin(t*.62);
 switch(kind){
 case "reactor":return {shoulder:[-.22,-.72-.11*s],elbow:[-.45,-.58-.18*q],spread:[.12,-.12],headPitch:.05+.06*pulse,headYaw:.16*Math.sin(t*.48),lean:.025};
 case "filtration":return {shoulder:[-.64+.13*s,-.52-.10*s],elbow:[-.85+.15*q,-.64-.10*q],spread:[.16,-.16],headPitch:.21,headYaw:.05*s,lean:.075};
 case "aseptic":return {shoulder:[-.65+.035*s,-.65-.035*s],elbow:[-.72+.08*q,-.72-.08*q],spread:[.09,-.09],headPitch:.16+.03*s,headYaw:.025*q,lean:.04};
 case "filling":return {shoulder:[-.36-.28*pulse,-.64+.24*pulse],elbow:[-.70+.15*s,-.62-.15*s],spread:[.14,-.14],headPitch:.19,headYaw:.12*s,lean:.04};
 case "weighing":return {shoulder:[-.51,-.47-.16*pulse],elbow:[-.92,-.88+.18*q],spread:[.10,-.08],headPitch:.31,headYaw:.045*s,lean:.09};
 case "analysis":return {shoulder:[-.28,-.60-.16*pulse],elbow:[-.36,-1.02+.18*q],spread:[.10,-.11],headPitch:.24-.12*pulse,headYaw:.12*Math.sin(t*.4),lean:.04};
 case "bench":return {shoulder:[-.58+.09*s,-.51-.09*s],elbow:[-.74+.13*q,-.88-.13*q],spread:[.10,-.10],headPitch:.27,headYaw:.06*s,lean:.08};
 case "console":return {shoulder:[-.45,-.47],elbow:[-.79+.12*q,-.80-.12*q],spread:[.08,-.08],headPitch:.13,headYaw:.10*Math.sin(t*.45),lean:.025};
 case "support":return {shoulder:[-.16,-.39-.11*pulse],elbow:[-.28,-.83+.10*s],spread:[.10,-.10],headPitch:.12,headYaw:.22*Math.sin(t*.6),lean:0};
 }
}
