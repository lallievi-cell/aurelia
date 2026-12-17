import {TECH,hasTech,hasMastery,techGate,techOpens,type Game,type TechId} from "@/tycoon/model";
export type TechnologyCelebration={id:TechId;kind:"unlock"|"mastery";name:string;benefit:string;opens:string[];newReady:TechId[]};
export function technologyCelebration(before:Game,after:Game|string,id:TechId):TechnologyCelebration|null{
 if(typeof after==="string")return null;
 const tech=TECH.find(t=>t.id===id);if(!tech)return null;
 const unlocked=!hasTech(before,id)&&hasTech(after,id);
 const mastered=!hasMastery(before,id)&&hasMastery(after,id);
 if(!unlocked&&!mastered)return null;
 return {id,kind:unlocked?"unlock":"mastery",name:tech.name,benefit:unlocked?tech.blurb:tech.deep,opens:unlocked?techOpens(id):[],newReady:TECH.filter(t=>!hasTech(after,t.id)&&!!techGate(before,t.id)&&!techGate(after,t.id)).map(t=>t.id)};
}
