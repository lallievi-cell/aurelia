import {hasTech,trainCost,type Game,type Staff} from "@/tycoon/model";
import {xpForSkill} from "@/tycoon/staff_xp";
export function staffCareer(game:Game,member:Staff){
 const max=member.skill>=6;
 const xp=Math.max(0,member.xp??0);
 const target=max?null:xpForSkill(member.skill);
 const remaining=target===null?0:Math.max(0,target-xp);
 const cost=max?0:trainCost(game,member.skill);
 const nextSalary=max?member.salary:Math.round(member.salary*1.08);
 const reason=member.course||member.recovery?"course":max?"max":!hasTech(game,"formazione")?"tech":game.cash<cost?"cash":null;
 return {max,xp,target,remaining,progress:target===null?100:Math.min(100,Math.max(0,100*xp/Math.max(1,target))),cost,nextSalary,reason,nextSkill:Math.min(6,member.skill+1)};
}
