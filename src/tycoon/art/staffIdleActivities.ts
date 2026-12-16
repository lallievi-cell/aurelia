import type { Role,RoomType } from "../model";
import type { IdleGesture } from "./staffIdle";
export type IdleActivity="gloves"|"inspect"|"organize"|"read"|"record"|"review"|"phone"|"notes";
export type AmbientActivity={activity:IdleActivity;strength:number;phase:number};
const repertory:Record<Role,readonly IdleActivity[]>={
 operator:["gloves","inspect","organize"],
 scientist:["read","record","inspect"],
 qa:["review","record","inspect"],
 clinical:["read","review","record"],
 regulatory:["review","record","read"],
 commercial:["phone","notes","read"],
};
/** Cosmetic work only; cleanroom staff never use a personal phone or paperwork props. */
export function idleActivity(role:Role,room:RoomType,age:number,seed:number,gesture:IdleGesture,strength:number):AmbientActivity|null{
 if(gesture!=="check"||strength<=0)return null;
 const choices=role==="operator"&&room==="sterile"?["gloves","inspect"] as const:repertory[role];
 const index=(Math.floor(Math.max(0,age)/(12+seed*5))+Math.floor(seed*choices.length))%choices.length;
 return {activity:choices[index]!,strength,phase:age*5+seed*6.28};
}
