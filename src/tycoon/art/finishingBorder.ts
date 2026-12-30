import * as THREE from "three";
import { SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

const stripes={
  power:["#233550","#FFB826","#FFF1BB"],
  water:["#155375","#118CA3","#FFFFFF"],
  workshop:["#173E46","#F16D21","#FFF7DA"],
  phase1:["#106070","#F8A83D","#FFF6D6"],
  phase23:["#413782","#6862BD","#47DBC1"],
  pack:["#304560","#E7641A","#FFF5C9"],
  stability:["#5A408C","#EAA326","#F9FAFF"],
  proto:["#176462","#F9BC34","#FFFFE5"],
  devstudio:["#24436B","#E45A3C","#FFF6DD"],
  preclinical:["#20524C","#88BC38","#FAFFF8"]
};
type PrintedRoom=keyof typeof stripes;
export function hasPrintedBorder(room:string):room is PrintedRoom{
  return Object.hasOwn(stripes,room);
}

/** One printed layer per room. Leave the entire entrance wall clear. */
export function finishingBorder(room:PrintedRoom,width:number,depth:number,door?:RoomSide){
  const vertices:number[]=[],colors:number[]=[];
  const [ink,accent,edge]=stripes[room].map(color=>new THREE.Color(color));
  for(const side of SHELL_SIDES){
    if(side===door)continue;
    const horizontal=side==="N"||side==="S",end=(horizontal?width:depth)/2-.69;
    const sign=side==="N"||side==="W"?-1:1;
    const point=(u:number,v:number,tint:THREE.Color)=>{
      const offset=sign*((horizontal?depth:width)/2-v);
      vertices.push(horizontal?u:offset,.164,horizontal?offset:u);
      colors.push(tint.r,tint.g,tint.b);
    };
    const stripe=(left:number,right:number,near:number,far:number,tint:THREE.Color,skew=0)=>{
      point(left,near,tint);point(right,near,tint);point(left+skew,far,tint);
      point(right,near,tint);point(right+skew,far,tint);point(left+skew,far,tint);
    };
    stripe(-end,end,.284,.334,ink);
    if(room==="water"){
      const n=Math.max(1,Math.round(2*end/.71))*8;
      for(let j=0;j<n;j++){
        const a=end*(2*j/n-1),b=end*(2*(j+1)/n-1);
        const y=.44+.047*Math.sin(j*Math.PI/4),z=.44+.047*Math.sin((j+1)*Math.PI/4);
        for(const [dy,tint] of [[0,accent],[.084,edge]] as const){
          point(a,y+dy,tint);point(b,z+dy,tint);point(a,y+dy+.042,tint);
          point(a,y+dy+.042,tint);point(b,z+dy,tint);point(b,z+dy+.042,tint);
        }
      }
    }else if(room==="power"||room==="workshop"){
      const electric=room==="power",n=Math.max(1,Math.round(end/(electric?.52:.32)));
      for(let j=0;j<n;j++){
        const x=end*((2*j+1)/n-1);
        if(electric){
          stripe(x-.325,x+.325,.365,.592,ink);
          stripe(x-.134,x+.016,.473,.571,accent,.122);
          stripe(x-.026,x+.124,.485,.381,accent,-.122);
          for(const s of [-1,1])stripe(x+s*.241-.025,x+s*.241+.025,.418,.542,edge);
        }else{
          stripe(x-.19,x-.055,.369,.548,accent,.119);
          stripe(x+.018,x+.116,.369,.548,ink,.119);
        }
      }
    }else if(room==="phase1"){
      const n=Math.max(1,Math.floor(end/.85)),pitch=end*2/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        // Flat pulse trace. Each pair of vertices is shared by adjacent strokes.
        const wave=[[-pitch/2,.449],[-.291,.449],[-.181,.535],[-.092,.408],
          [0,.595],[.109,.364],[.218,.487],[.31,.449],[pitch/2,.449]];
        for(let j=1;j<wave.length;j++){
          const [l,a]=wave[j-1],[r,b]=wave[j];
          const line=j===1||j===wave.length-1?ink:accent;
          point(x+l,a-.024,line);point(x+r,b-.024,line);point(x+l,a+.024,line);
          point(x+r,b-.024,line);point(x+r,b+.024,line);point(x+l,a+.024,line);
        }
      }
    }else if(room==="phase23"){
      const n=Math.max(1,Math.floor(end/.48)),pitch=end*2/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        [.44,.526,.47,.588,.506].forEach((h,j)=>{
          const u=x+(j-2)*.123;
          stripe(u-.04,u+.04,.358,h,j===3?edge:accent);
        });
      }
    }else if(room==="proto"){
      // Ruler with a gold tick at each whole division.
      const count=Math.max(2,Math.round(end*2/1.1)),step=end*2/count;
      for(let i=0;i<count;i++)for(let n=0;n<6;n++){
        const x=-end+(i+(n+.5)/6)*step;
        const h=n===0?.565:n===3?.492:.428;
        stripe(x-.023,x+.023,.342,h,n===0?accent:ink);
      }
    }else if(room==="devstudio"){
      // Repeat the scalloped red and ivory shop awning in the floor.
      const count=Math.max(2,Math.round(end/.28)*2),step=end*2/count;
      for(let i=0;i<count;i++){
        const x=-end+i*step;
        stripe(x+.018,x+step-.036,.342,.478,i%2?edge:accent,.033);
      }
      stripe(-end,end,.498,.526,ink);
    }else if(room==="preclinical"){
      const count=Math.max(1,Math.floor(end/.58)),pitch=end*2/count;
      for(let i=0;i<count;i++){
        const x=-end+(i+.5)*pitch;
        stripe(x-pitch*.49,x-.153,.404,.46,accent);
        stripe(x+.153,x+pitch*.49,.404,.46,accent);
        stripe(x-.116,x-.064,.41,.474,ink,.075);
        stripe(x-.041,x+.011,.474,.358,ink,.127);
      }
    }else if(room==="pack"){
      stripe(-end,end,.543,.573,edge);
      const n=Math.max(1,Math.floor(end/.69)),pitch=2*end/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        // Small cartons with an unprinted band in the middle.
        stripe(x-.117,x-.028,.363,.509,accent);
        stripe(x+.028,x+.117,.363,.509,accent);
        stripe(x-.028,x+.028,.363,.509,edge);
        for(const s of [-1,1]){
          const a=x+s*.319;
          stripe(a-.038,a+.038,.37,.436,ink,.061);
          stripe(a-.038+.061,a+.038+.061,.436,.502,ink,-.061);
        }
      }
    }else{
      const n=Math.max(1,Math.floor(end/.54)),pitch=2*end/n;
      for(let i=0;i<n;i++){
        const x=-end+pitch*(i+.5);
        stripe(x-.056,x+.056,.335,.484,ink);
        for(const k of [-2,-1,1,2]){
          const mark=x+k*pitch/5;
          stripe(mark-.024,mark+.024,.335,.413,edge);
        }
        stripe(x-.075,x+.075,.501,.564,accent);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const result=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  result.name=room+"-floor-inlay";
  return result;
}
