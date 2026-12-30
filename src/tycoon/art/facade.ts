import {prepareInsert, wallFinish, type wallBuilder} from "./wallBatch.ts";
import type { CharacterFamily } from "./roomProfile.ts";
import type { Group } from "three";
import { DOOR_WIDTH } from "../engine/wallPlan.ts";

type Paint=ReturnType<typeof wallFinish>;
type Kit=ReturnType<typeof wallBuilder>;
type Finish={trim:Paint;ink:Paint;stone:Paint;gold:Paint;light:Paint;status:Paint;edge:Paint;family?:CharacterFamily};

// Baked fanlights are local to the upper wall. With a single material slot,
// the glazing, spokes and rim rotate and disappear with the same host panel.
function fanlight(rise:number){
  const xyz:number[]=[],index:number[]=[],paint:number[]=[];
  const point=(t:number,r:number)=>[500*r*Math.cos(t),rise*r*Math.sin(t)];
  const triangle=(a:number[],b:number[],c:number[],pigment:number)=>{
    const start=xyz.length/3;
    for(const p of [a,b,c])xyz.push(p[0]!,p[1]!,0);
    index.push(start,start+1,start+2);paint.push(pigment);
  };
  const arc=(a:number,b:number,inner:number,outer:number,pigment:number)=>{
    const p=point(a,inner),q=point(b,inner),r=point(a,outer),s=point(b,outer);
    triangle(p,r,s,pigment);
    if(inner>0)triangle(p,s,q,pigment);
  };
  for(let i=0;i<12;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    arc(a,b,0,.24,1);
    const start=i>0&&i%2===0?a+.038:a,end=i<11&&i%2?b-.038:b;
    arc(start,end,.24,.87,[2,3,4,4,3,2][Math.floor(i/2)]!);
    arc(a,b,.87,1,0);
    if(i>0&&i%2===0)arc(a-.038,a+.038,.24,.87,1);
  }
  return prepareInsert({xyz,index,paint,palette:["643D2B","FBC567","337B80","61B6B0","AFE5CE"]});
}
const arched=fanlight(470),shallow=fanlight(225);

export function facade(kit:Kit,p:Finish){
  const {box,insert}=kit,{ink,trim,stone,gold,light,status}=p;
  const office=p.family==="office",industrial=p.family==="logistics"||p.family==="utility";
  const cornice=office?wallFinish("#935133"):industrial?ink:trim;
  const band=office?wallFinish("#643B2E"):ink;
  const glazing=wallFinish("#346979"),sky=wallFinish("#94DBCF");
  const cream=wallFinish(office?"#FFE6B7":"#FBF3DB");
  const steel=wallFinish("#A9C6C9");

  // Six painted quads replace one twelve-triangle box. At map distance the
  // cut edge keeps the same department colour as its matching upper wall.
  // At close range the twin end marks and fine level stripe become visible.
  function cap(group:Group,c:number,y:number,width:number,level:number){
    const accent=level>=3?gold:level===2?steel:office?cream:light;
    const core=office?trim:p.edge;
    const tab=Math.min(.162,width*.105);
    const mid=width-5*tab;
    const skew=industrial?tab*.44:office?0:tab*.25;
    kit.topInlay(group,c,y,-.024,mid,.096,0,core);
    kit.topInlay(group,c,y,.049,mid,level>1?.047:.03,0,accent);
    for(const k of [-1,1]){
      kit.topInlay(group,c+k*(mid/2+.63*tab),y,0,.62*tab,.127,k*skew,accent);
      kit.topInlay(group,c+k*(mid/2+1.79*tab),y,0,.97*tab,.127,k*skew,core);
    }
  }

  function footing(low:Group,c:number,width:number,level:number){
    // Continuous bullnose with a reveal. Cap the two shorter wall ends
    // separately so adjacent cutaways don't fight for the same top surface.
    box(low,width,.21,.16,c,.105,0,stone,0);
    box(low,width,.067,.185,c,.039,0,band,0);
    box(low,width,.048,.186,c,.202,0,band,0);
    kit.rail(low,width,c,.223,.306,.113,cornice);
    if(width>.46){
      cap(low,c,.311,width-.30,level);
      for(const k of [-1,1]){
        const x=c+k*(width/2-.063);
        box(low,.119,.308,.228,x,.154,0,band,0);
        box(low,.116,.017,.19,x,.312,0,industrial?trim:gold,0);
      }
    }
  }

  function crown(high:Group,c:number,width:number,H:number,inside:number,level:number){
    box(high,width,.065,.185,c,H-.052,0,band,0);
    kit.rail(high,width,c,H-.022,H+.082,.119,cornice);
    if(width<.35)return;
    cap(high,c,H+.087,width-.30,level);
    // End returns are visible at the point where a full facade meets a cut.
    for(const k of [-1,1]){
      const x=c+k*(width/2-.077);
      box(high,.114,H-.32,.188,x,(H+.32)/2,0,band,0);
      box(high,.075,H-.47,.016,x,(H+.30)/2,inside*.099,cornice,0);
      box(high,.147,.124,.247,x,H+.008,0,band,0);
      box(high,.145,.029,.225,x,H+.084,0,gold,0);
    }
  }

  // Seal the cross-section left by the two disappearing corner walls.
  function returns(high:Group,length:number,height:number){
    for(const k of [-1,1]){
      const x=k*(length/2-.037);
      box(high,.054,height-.293,.184,x,(height+.317)/2,0,band,0);
      kit.endInlay(high,x+k*.031,(height+.312)/2,.105,height-.54,k,cornice);
      for(const y of [.408,height-.097])kit.endInlay(high,x+k*.035,y,.175,.065,k,gold);
    }
  }

  function clerestory(high:Group,bx:number,bw:number,H:number,inside:number,level:number){
    if(level<2||H<1.94||bw<1.05)return;
    // Leave the sign's mounting strip and the side piers to the decor planner.
    const width=bw*.72,tall=H>2.2;
    if(office){
      insert(high,.78,tall?arched:shallow,bx,1.35,width,.085*inside,inside);
      box(high,width+.06,.046,.017,bx,1.342,inside*.089,band,0);
      return;
    }
    const y=tall?1.667:1.494,h=tall?.375:.188;
    box(high,width,h,.012,bx,y,.084*inside,band,0);
    if(industrial){
      for(const k of tall?[-1,0,1]:[0])box(high,width-.16,.062,.015,bx,y+k*.104,.094*inside,steel,0);
    }else{
      box(high,width-.11,h-.069,.008,bx,y,.093*inside,glazing,0);
      box(high,width-.13,h*.31,.005,bx,y+h*.105,.099*inside,sky,0);
      for(const k of [-1,1])box(high,.045,h,.013,bx+width*.24*k,y,.098*inside,cream,0);
    }
  }
  function portal(low:Group,high:Group,x:number,H:number,inside:number,level:number){
    const clear=Math.min(H-.15,1.44),half=DOOR_WIDTH/2;
    box(low,DOOR_WIDTH,.008,.208,x,.004,0,trim,0);
    for(const k of [-1,1]){
      const post=x+k*(half+.119);
      // The short plinth and the status lenses belong to the lower wall.
      // An open, unobstructed passage remains even in the frontal view.
      box(low,.234,.301,.26,post,.1505,0,band,0);
      box(low,.232,.059,.269,post,.238,0,gold,0);
      box(low,.21,.016,.218,post,.311,0,cream,0);
      box(low,.152,.017,.139,post,.328,0,status,0);
      box(low,.08,.008,.187,x+k*.54,.006,0,gold,0);
      box(high,.204,clear-.31,.213,post,(clear+.31)/2,0,band,0);
      box(high,.044,clear-.32,.248,x+k*(half+.023),(clear+.32)/2,0,trim,0);
      for(const face of [-1,1]){
        box(high,.087,clear-.52,.027,post,clear/2+.116,face*.116,light,0);
        box(high,.142,.094,.021,post,1.18,face*.131,gold,0);
      }
      box(high,.196,.172,.028,post,.792,inside*.126,band,0);
      box(high,.106,.066,.015,post,.80,inside*.142,status,0);
    }
    const span=DOOR_WIDTH+.465;
    box(high,span,H-clear,.17,x,(H+clear)/2,0,trim,0);
    box(high,span,.135,.263,x,clear+.069,0,band,0);
    box(high,.89,.059,.279,x,clear+.066,0,light,0);
    if(H-clear>.36){
      box(high,span-.19,H-clear-.246,.188,x,(H+clear+.055)/2,0,band,0);
      for(let j=0;j<level;j++){
        box(high,.204,.088,.215,x+(j-(level-1)/2)*.28,(H+clear+.055)/2,0,gold,0);
      }
    }
    kit.rail(high,span,x,H-.024,H+.09,.145,cornice);
    box(high,.576,.018,.197,x,H+.094,0,status,0);
  }
  return {footing,crown,returns,clerestory,portal};
}
