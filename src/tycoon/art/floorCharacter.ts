import type { RoomType } from "../model";
export type FloorFinish="timber"|"industrial"|"resin"|"terrazzo"|"rubber"|"vinyl";
type FinishSpec={finish:FloorFinish;roughness:number;metalness:number};
const FINISHES:Record<FloorFinish,FinishSpec>={
  timber:{finish:"timber",roughness:.70,metalness:0},
  industrial:{finish:"industrial",roughness:.80,metalness:0},
  resin:{finish:"resin",roughness:.60,metalness:0},
  terrazzo:{finish:"terrazzo",roughness:.64,metalness:0},
  rubber:{finish:"rubber",roughness:.88,metalness:0},
  vinyl:{finish:"vinyl",roughness:.66,metalness:0},
};
const ROOM_FINISH:Record<RoomType|"lounge",FloorFinish>={
  hq:"timber",regulatory:"timber",lounge:"timber",canteen:"terrazzo",classroom:"timber",
  warehouse:"industrial",shipping:"industrial",pack:"industrial",quarantine:"industrial",
  pilot:"resin",plant:"resin",sterile:"resin",cold:"resin",
  qc:"terrazzo",discovery:"terrazzo",proto:"terrazzo",devstudio:"terrazzo",preclinical:"terrazzo",stability:"terrazzo",
  phase1:"vinyl",phase23:"vinyl",gown:"vinyl",hr:"timber",cafe:"terrazzo",wellness:"timber",arcade:"terrazzo",meeting:"timber",workshop:"rubber",power:"rubber",water:"rubber"
};
/** For diagnostic overlays, return a plain, untinted base texture. */
export function roomFloorFinish(room:string,normal:boolean):FinishSpec{
  const key=Object.prototype.hasOwnProperty.call(ROOM_FINISH,room)?ROOM_FINISH[room as RoomType|"lounge"]:"resin";
  return normal?FINISHES[key]:FINISHES.resin;
}
// Reserve extra texels for the fine grain, panel bevels and stone chips.
// The height signal reuses the colour texture, without a second image.
export function finishDetail(finish:FloorFinish){
  const size=finish==="timber"||finish==="terrazzo"||finish==="industrial"?512:256;
  const relief={timber:.008,industrial:.012,rubber:.014,vinyl:.004,terrazzo:0,resin:0};
  return {size,relief:relief[finish]};
}
export type FloorMark={x:number;y:number;w:number;h:number;gray:number};
/** Unit-square, periodic, grayscale marks. Room palette supplies the hue. */
export function floorMarks(finish:FloorFinish):FloorMark[]{
  const marks:FloorMark[]=[];
  const rect=(x:number,y:number,w:number,h:number,gray:number)=>marks.push({x,y,w,h,gray});
  if(finish==="timber"){
    for(let i=0;i<8;i++){
      const y=i/8;
      const ends=[.59,.18,.81,.39,.69,.27,.87,.45];
      const x=ends[i]!;
      rect(0,y,1,1/8,[248,237,251,242,235,246,253,241][i]!);
      rect(0,y,x,1/8,[236,248,241,253,243,235,240,251][i]!);
      rect(0,y,1,.0055,200);
      rect(0,y+.0055,1,.003,255);
      rect(x,y,.005,1/8,205);
      rect(x+.005,y,.003,1/8,255);
      rect(0,y,.003,1/8,209);
    }
  }else if(finish==="industrial"){
    for(const n of [0,.5]){
      rect(n,0,.006,1,200);rect(0,n,1,.006,200);
    }
  }else if(finish==="vinyl"){
    for(const n of [0,.5]){rect(n,0,.005,1,213);rect(0,n,1,.005,213);}
  }else if(finish==="rubber"){
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      rect((i+.25)/12,(j+.25)/12,.038,.038,226);
      rect((i+.25)/12,(j+.25)/12,.038,.003,246);
    }
  }
  // Seamless resin and terrazzo rely on wrapped microtexture, not false tiles.
  return marks;
}
