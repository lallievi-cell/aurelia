import type { Role,RoomType } from "../model";
import type { IdleGesture } from "./staffIdle";
import type {GestureName} from "./staffGestures.ts";
export type IdleActivity=GestureName|"gloves"|"inspect"|"organize"|"read"|"record"|"review"|"phone"|"notes";
export type AmbientActivity={activity:IdleActivity;strength:number;phase:number;side?:1|-1};
const repertory:Record<Role,readonly IdleActivity[]>={
 operator:["gloves","inspect","organize"],
 scientist:["read","record","inspect","jot","sleeves"],
 qa:["review","record","inspect","jot","sleeves"],
 clinical:["read","review","record","jot"],
 regulatory:["review","record","read","jot"],
 commercial:["phone","notes","read","jot","sleeves"],
};
/** Cosmetic work only; cleanroom staff never use a personal phone or paperwork props. */
export function idleActivity(role:Role,room:RoomType,age:number,seed:number,gesture:IdleGesture,strength:number):AmbientActivity|null{
 if(gesture!=="check"||strength<=0)return null;
 const choices:readonly IdleActivity[]=room==="sterile"||room==="gown"?["gloves","inspect"]:room==="plant"?["gloves","inspect","sleeves"]:repertory[role];
 const index=(Math.floor(Math.max(0,age)/(12+seed*5))+Math.floor(seed*choices.length))%choices.length;
 return {activity:choices[index]!,strength,phase:age*5+seed*6.28};
}
