import {prepareInsert, wallFinish, type wallBuilder} from "./wallBatch.ts";
import type { CharacterFamily } from "./roomProfile.ts";
import type { Group } from "three";
import { DOOR_WIDTH } from "../engine/wallPlan.ts";

type Paint=ReturnType<typeof wallFinish>;
type Kit=ReturnType<typeof wallBuilder>;
type Finish={trim:Paint;ink:Paint;stone:Paint;gold:Paint;light:Paint;status:Paint;edge:Paint;family?:CharacterFamily;level:number};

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

// Faceted glass medallion. Each triangle has its own tint, including a
// bevel catching the light on the upper edge. Mirror it on the far face.
function oculus(sides:number){
  const xyz:number[]=[],index:number[]=[],paint:number[]=[];
  const point=(i:number,r:number,z:number)=>{
    const theta=(i+.5)*Math.PI*2/sides;
    return [r*Math.cos(theta),r*Math.sin(theta),z];
  };
  function triangle(a:number[],b:number[],c:number[],pigment:number){
    const first=xyz.length/3;
    xyz.push(...a,...b,...c);
    index.push(first,first+1,first+2);paint.push(pigment);
  }
  for(let i=0;i<sides;i++){
    const a=point(i,267,0),b=point(i+1,267,0);
    const c=point(i,204,26),d=point(i+1,204,26);
    const metal=i<sides/2?0:1;
    triangle(a,b,c,metal);triangle(b,d,c,metal);
    triangle(c,d,[0,0,35],i<sides/4?2:i<sides/2?3:i<.75*sides?4:5);
  }
  return prepareInsert({xyz,index,paint,palette:["FFE1A0","CE7834","62C8B2","BBF4EA","32999E","166278"]});
}
const lens=oculus(12),bolt=oculus(6);

export function facade(kit:Kit,p:Finish){
  const {box,insert}=kit,{ink,trim,stone,gold,light,status,level}=p;
  const office=p.family==="office",industrial=p.family==="logistics"||p.family==="utility";
  const band=office?wallFinish("#643B2E"):ink;
  const glazing=wallFinish("#346979"),sky=wallFinish("#94DBCF");
  const cream=wallFinish(office?"#FFE6B7":"#FBF3DB");
  const steel=wallFinish(office?"#EFCEA0":"#BDDEDF");
  const cornice=office?wallFinish("#935133"):industrial?ink:trim;
  const top=level===3?band:level===2?steel:cornice;
  const metal=level===3?gold:steel;

  // Both cutaway and intact walls carry the same pattern. A normal painted
  // sill, a light alloy channel with a split enamel line, or a dark coping
  // with brass edging and a raised central saddle.
  function cap(group:Group,c:number,y:number,width:number){
    const accent=office?cream:light;
    const core=office?trim:p.edge;
    const tab=Math.min(.162,width*.105);
    const mid=width-5*tab;
    const skew=industrial?tab*.44:office?0:tab*.25;
    if(level>1){
      for(const k of [-1,1]){
        if(level===2){
          kit.topInlay(group,c,y,k*.041,mid,.044,0,k>0?band:trim);
          kit.topInlay(group,c+k*(mid/2+tab),y,0,1.52*tab,.127,k*skew,band);
        }else{
          kit.topInlay(group,c,y,k*.053,mid,.041,0,gold);
          kit.topInlay(group,c+k*(mid/2+.5*tab),y,0,.62*tab,.127,k*skew,core);
          kit.topInlay(group,c+k*(mid/2+1.6*tab),y,0,.87*tab,.127,k*skew,gold);
        }
      }
      if(level===3&&mid>.7){
        const w=Math.min(mid*.34,.45);
        box(group,w,.018,.193,c,y+.003,0,gold,0);
        kit.topInlay(group,c,y+.016,0,w*.71,.117,0,band);
        kit.topInlay(group,c,y+.019,0,.064,.125,0,cream);
      }
      return;
    }
    kit.topInlay(group,c,y,-.024,mid,.096,0,core);
    kit.topInlay(group,c,y,.049,mid,.03,0,accent);
    for(const k of [-1,1]){
      kit.topInlay(group,c+k*(mid/2+.63*tab),y,0,.62*tab,.127,k*skew,accent);
      kit.topInlay(group,c+k*(mid/2+1.79*tab),y,0,.97*tab,.127,k*skew,core);
    }
  }

  function footing(low:Group,c:number,width:number){
    // Continuous bullnose with a reveal. Cap the two shorter wall ends
    // separately so adjacent cutaways don't fight for the same top surface.
    box(low,width,.21,.16,c,.105,0,level===3?cornice:stone,0);
    box(low,width,.067,.185,c,.039,0,band,0);
    box(low,width,.048,.186,c,.202,0,level===3?gold:band,0);
    kit.rail(low,width,c,.223,.306,level>1?.128:.113,top);
    if(width>.46){
      cap(low,c,.311,width-.30);
      for(const k of [-1,1]){
        const x=c+k*(width/2-.063);
        box(low,.119,.308,.228,x,.154,0,band,0);
        if(level>1)kit.topInlay(low,x,.312,0,.116,.19,0,metal);
        else box(low,.116,.017,.19,x,.312,0,industrial?trim:gold,0);
        if(level>1)kit.inlay(low,width-.24,.052,c,.126,.084,k,level===3?cream:trim);
      }
    }
  }

  function crown(high:Group,c:number,width:number,H:number,inside:number){
    box(high,width,.065,.185,c,H-.052,0,level===3?gold:band,0);
    kit.rail(high,width,c,H-.022,H+.082,level>1?.135:.119,top);
    if(width<.35)return;
    cap(high,c,H+.087,width-.30);
    // End returns are visible at the point where a full facade meets a cut.
    for(const k of [-1,1]){
      const x=c+k*(width/2-.077);
      box(high,.114,H-.32,.188,x,(H+.32)/2,0,band,0);
      if(level>1)kit.inlay(high,.075,H-.47,x,(H+.30)/2,.107,inside,metal);
      else box(high,.075,H-.47,.016,x,(H+.30)/2,inside*.099,cornice,0);
      box(high,.147,.124,.247,x,H+.008,0,band,0);
      box(high,.145,.029,.225,x,H+.084,0,level>1?metal:gold,0);
    }
  }

  // Seal the cross-section left by the two disappearing corner walls.
  function returns(high:Group,length:number,height:number){
    for(const k of [-1,1]){
      const x=k*(length/2-.037);
      box(high,.054,height-.293,.184,x,(height+.317)/2,0,band,0);
      kit.endInlay(high,x+k*.031,(height+.312)/2,.105,height-.54,k,level>1?metal:cornice);
      for(const y of [.408,height-.097])kit.endInlay(high,x+k*.035,y,.175,.065,k,gold);
    }
  }

  function clerestory(high:Group,bx:number,bw:number,H:number,inside:number){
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
      for(const k of tall?[-1,0,1]:[0])kit.inlay(high,width-.16,.062,bx,y+k*.104,.101,inside,steel);
    }else{
      kit.inlay(high,width-.11,h-.069,bx,y,.094,inside,glazing);
      kit.inlay(high,width-.13,h*.31,bx,y+h*.105,.099,inside,sky);
      for(const k of [-1,1])box(high,.045,h,.013,bx+width*.24*k,y,.098*inside,cream,0);
    }
  }
  function portal(low:Group,high:Group,x:number,H:number,inside:number){
    const clear=Math.min(H-.15,1.44),half=DOOR_WIDTH/2;
    box(low,DOOR_WIDTH,.008,.208,x,.004,0,trim,0);
    for(const k of [-1,1]){
      const post=x+k*(half+.119);
      // The short plinth and the status lenses belong to the lower wall.
      // An open, unobstructed passage remains even in the frontal view.
      box(low,.234,.301,.26,post,.1505,0,level===2?steel:band,0);
      box(low,.232,.059,.269,post,.238,0,level===2?trim:gold,0);
      box(low,.21,.016,.218,post,.311,0,cream,0);
      box(low,.152,.017,.139,post,.328,0,status,0);
      // The founding room has solid brass tabs. Upper tiers replace
      // these with a flush pattern over the same 8 mm sill.
      if(level===1)box(low,.08,.008,.187,x+k*.54,.006,0,gold,0);
      else for(let i=0;i<level;i++){
        kit.topInlay(low,x+k*(.54-i*.128),.010,0,.072,.185,i?k*.055:0,metal);
      }
      box(high,.204,clear-.31,.213,post,(clear+.31)/2,0,level===2?steel:band,0);
      box(high,.044,clear-.32,.248,x+k*(half+.023),(clear+.32)/2,0,level===3?gold:trim,0);
      for(const face of [-1,1]){
        if(level===1){
          box(high,.087,clear-.52,.027,post,clear/2+.116,face*.116,light,0);
          box(high,.142,.094,.021,post,1.18,face*.131,gold,0);
        }else{
          kit.inlay(high,.087,clear-.52,post,clear/2+.116,.129,face,level===2?band:light);
          kit.inlay(high,.142,.094,post,1.18,.141,face,level===2?trim:gold);
        }
      }
      box(high,.196,.172,.028,post,.792,inside*.126,band,0);
      if(level===1)box(high,.106,.066,.015,post,.80,inside*.142,status,0);
      else kit.inlay(high,.106,.066,post,.80,.149,inside,status);
    }
    const span=DOOR_WIDTH+.465;
    box(high,span,H-clear,.17,x,(H+clear)/2,0,trim,0);
    box(high,span,.135,.263,x,clear+.069,0,band,0);
    box(high,.89,.059,.279,x,clear+.066,0,light,0);
    if(level>1&&H-clear>.36){
      const y=(H+clear+.055)/2;
      box(high,span-.19,H-clear-.246,.188,x,y,0,band,0);
      for(const face of [-1,1]){
        if(level===3&&H-clear>.8){
          if(office)insert(high,.78,arched,x,y-.22,.68,.102*face,face);
          else insert(high,.78,industrial?bolt:lens,x,y,1,.1*face,face);
          for(const k of [-1,1])for(let i=0;i<3;i++){
            const w=.327-i*.072;
            kit.inlay(high,w,.061,x+k*(.37+w/2),y+.128-i*.107,.104,face,gold);
          }
        }else{
          // A pair of glazed transoms separated by the lintel mullion.
          for(const k of [-1,1]){
            const center=x+k*.344;
            kit.inlay(high,.59,.155,center,y,.101,face,industrial?steel:sky);
            kit.inlay(high,.59,.032,center,y+.048,.106,face,cream);
          }
        }
      }
    }
    kit.rail(high,span,x,H-.024,H+.09,.145,top);
    if(level>1)for(const k of [-1,1]){
      kit.topInlay(high,x+k*.556,H+.095,0,.413,.175,k*.065,level===3?gold:band);
    }
    box(high,.576,.018,.197,x,H+.094,0,status,0);
  }
  return {footing,crown,returns,clerestory,portal};
}
