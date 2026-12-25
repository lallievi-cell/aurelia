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
export type FloorMark={x:number;y:number;w:number;h:number;gray:number};
/** Unit-square, periodic, grayscale marks. Room palette supplies the hue. */
export function floorMarks(finish:FloorFinish):FloorMark[]{
  const marks:FloorMark[]=[];
  const rect=(x:number,y:number,w:number,h:number,gray:number)=>marks.push({x,y,w,h,gray});
  if(finish==="timber"){
    for(let i=0;i<8;i++){
      const y=i/8;
      rect(0,y,1,1/8,i%3===0?245:i%3===1?238:251);
      rect(0,y,1,.005,207);
      const x=i%2===0?.50:0;
      rect(x,y,.005,1/8,211);
      // A repeated edge joint on the even rows is intentional.
      if(i%2===0)rect(0,y,.005,1/8,211);
      rect(0,y+.045,1,.002,232);
    }
  }else if(finish==="industrial"){
    for(const n of [0,.5]){
      rect(n,0,.006,1,212);rect(0,n,1,.006,212);
    }
  }else if(finish==="vinyl"){
    for(const n of [0,.5]){rect(n,0,.004,1,224);rect(0,n,1,.004,224);}
  }else if(finish==="rubber"){
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      rect((i+.25)/12,(j+.25)/12,.038,.038,226);
      rect((i+.25)/12,(j+.25)/12,.038,.003,246);
    }
  }
  // Seamless resin and terrazzo rely on wrapped microtexture, not false tiles.
  return marks;
}
