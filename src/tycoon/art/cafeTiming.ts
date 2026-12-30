import {idleRouteLength} from "./staffIdleRoutes.ts";
import type {CafeRoute} from "./cafeRoute.ts";

export type CafePhase="approach"|"order"|"brew"|"deliver"|"handoff"|"carry"|"sit"|"sip"|"rise"|"exit";
export type CafeBeat={phase:CafePhase;start:number;end:number};

/** Allocate one continuous timeline to the booking. The barista can return
 * to the machine as soon as the guest has the cup. Never add time to a stop. */
export function cafeTiming(route:Pick<CafeRoute,"entry"|"service"|"onward"|"exit"|"exchange"|"chair">,quick:boolean){
  const beats:CafeBeat[]=[];
  let end=0;
  const add=(phase:CafePhase,length:number)=>{
    if(length<=0)return;
    beats.push({phase,start:end,end:end+length});
    end+=length;
  };
  const walk=(length:number)=>length/(quick?4.8:2.6);
  add("approach",walk(idleRouteLength(route.entry)));
  add("order",quick?.28:.81);
  add("brew",quick?.36:1.04);
  const delivery=route.exchange?walk(idleRouteLength(route.service)):0;
  add("deliver",delivery);
  add("handoff",quick?.55:1.38);
  add("carry",walk(idleRouteLength(route.onward)));
  add("sit",route.chair?(quick?.33:.63):0);
  add("sip",Math.max(quick?.85:2.12,delivery));
  add("rise",route.chair?(quick?.30:.58):0);
  add("exit",walk(idleRouteLength(route.exit)));
  for(const beat of beats){beat.start/=end;beat.end/=end;}
  const returned=beats.find(b=>b.phase==="handoff")!.end;
  return {beats,returned,returnSpan:delivery/end,duration:Math.min(8.6,end)};
}

export function sampleCafe(timeline:ReturnType<typeof cafeTiming>,progress:number){
  const p=Math.min(1,Math.max(0,progress));
  const beat=timeline.beats.find(b=>b.end>p)??timeline.beats.at(-1)!;
  return {phase:beat.phase,t:(p-beat.start)/(beat.end-beat.start)};
}
