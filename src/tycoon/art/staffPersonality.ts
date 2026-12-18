import type { Trait } from "../model";
import type { StaffRigPose } from "./staffRig";
export type Personality={tempo:number;expressiveness:number;attention:number};
const profiles:Record<Trait,Personality>={
 preciso:{tempo:.88,expressiveness:.78,attention:1.2},
 svelto:{tempo:1.18,expressiveness:1.08,attention:.9},
 curioso:{tempo:1.05,expressiveness:1.1,attention:1.3},
 calmo:{tempo:.83,expressiveness:.68,attention:.85},
 chiaro:{tempo:1,expressiveness:1.16,attention:1},
 negoziatore:{tempo:.96,expressiveness:1.28,attention:1.05},
};
export function staffPersonality(trait:Trait|undefined):Personality{
 return trait?profiles[trait]??profiles.calmo:{tempo:1,expressiveness:1,attention:1};
}
export type Expression="neutral"|"focused"|"concerned"|"tired"|"relaxed"|"pleased";
export function staffExpression(pose:StaffRigPose,energy?:number,morale?:number):Expression{
 if(pose==="blocked")return "concerned";
 if(pose==="working"||pose==="support"||pose==="ready")return "focused";
 if(pose==="resting")return "relaxed";
 if(typeof energy==="number"&&Number.isFinite(energy)&&energy<35)return "tired";
 if(typeof morale==="number"&&Number.isFinite(morale)&&morale>=83)return "pleased";
 return "neutral";
}
const expressions:Record<Expression,{eye:number;brow:number;mouth:number;tilt:number}>={
 neutral:{eye:1,brow:0,mouth:0,tilt:0},
 focused:{eye:.91,brow:-.16,mouth:0,tilt:.025},
 concerned:{eye:1.13,brow:.24,mouth:-.18,tilt:.07},
 tired:{eye:.68,brow:.06,mouth:-.1,tilt:.09},
 relaxed:{eye:.84,brow:.07,mouth:.22,tilt:-.03},
 pleased:{eye:.94,brow:.09,mouth:.34,tilt:-.02},
};
export function expressionSample(expression:Expression,time:number,seed:number,profile:Personality,reduced=false){
 const e=expressions[expression],period=3.4+seed*3.1,p=((time+seed*11)%period+period)%period;
 const blink=reduced?0:Math.max(0,1-Math.abs(p-.12)/.12);
 return {eye:Math.max(.09,e.eye*(1-.91*blink)),brow:e.brow*profile.expressiveness,mouth:e.mouth*profile.expressiveness,tilt:e.tilt*profile.attention};
}

/** Brief expressive beats reflect existing conditions; no invented event or stat mutation. */
export type StaffReaction="concern"|"fatigue"|"satisfaction";
export function staffReaction(pose:StaffRigPose,energy:number|undefined,morale:number|undefined,time:number,seed:number,reduced=false,occupied=false):{kind:StaffReaction;strength:number}|null{
 if(reduced||occupied||!["idle","waiting","blocked"].includes(pose))return null;
 const kind:StaffReaction|null=pose==="blocked"?"concern":typeof energy==="number"&&energy<35?"fatigue":typeof morale==="number"&&morale>=83?"satisfaction":null;
 if(!kind)return null;
 const period=kind==="concern"?9:kind==="fatigue"?14:16;
 const age=((time+seed*period)%period+period)%period;
 if(age>=1.8)return null;
 const strength=Math.sin(Math.PI*age/1.8)**2;
 return strength>.015?{kind,strength}:null;
}
