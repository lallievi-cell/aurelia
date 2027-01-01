import { useEffect, useRef, useState } from "react";
import { INTRO_OBJECTIVES, newlyReadyObjectives } from "@/tycoon/engine/guidance";

/** A two-pixel rail inside the existing objective header, never another layout row. */
export function ObjectiveProgress({mask,step,visible}:{mask:number;step:number;visible:boolean}){
 const previous=useRef<number|null>(null);
 const [gain,setGain]=useState(0);
 useEffect(()=>{
  const earned=newlyReadyObjectives(previous.current,mask);
  previous.current=mask;
  setGain(visible?earned:0);
 },[mask,visible]);
 const count=INTRO_OBJECTIVES.filter((_,i)=>mask&(1<<i)).length;
 const announcement=INTRO_OBJECTIVES.filter((_,i)=>gain&(1<<i)).map(o=>o.description).join(", ");
 return <>
  {visible&&<div className="aurelia-objective-rail" data-testid="objective-progress" data-mask={mask} data-count={count}
    role="progressbar" aria-label="Passi della guida iniziale" aria-valuemin={0} aria-valuemax={INTRO_OBJECTIVES.length} aria-valuenow={count}
    aria-valuetext={count+" di "+INTRO_OBJECTIVES.length+" completati"}>
    {INTRO_OBJECTIVES.map((o,i)=><i key={o.label} data-complete={!!(mask&(1<<i))} data-current={step===i+1} data-earned={!!(gain&(1<<i))} aria-hidden="true"/>)}
  </div>}
  <div className="sr-only" aria-live="polite" aria-atomic="true">{visible&&announcement?"Guida · "+announcement:""}</div>
 </>;
}
