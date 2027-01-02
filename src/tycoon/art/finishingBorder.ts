import * as THREE from "three";
import { SHELL_SIDES, type RoomSide } from "../engine/wallPlan.ts";

const stripes={
  cafe:["#7F2224","#ED9B26","#FFF1C7"],
  wellness:["#14574D","#5CB8A2","#FFF0C9"],
  arcade:["#352756","#26DAED","#F54576"],
  lounge:["#185960","#FFAC32","#FAF1D9"],
  classroom:["#193655","#C4791D","#ECF7FB"],
  canteen:["#1C634D","#C03E28","#FFF3D1"],
  regulatory:["#193C5C","#C94231","#FFEFAB"],
  hr:["#144B50","#EF5A44","#FFF4DE"],
  meeting:["#572545","#A8537D","#FFDF9F"],
  verification:["#11485C","#1B8987","#FFB63D"],
  automation:["#402D67","#7A51AE","#8DF4D4"],
  energycenter:["#183D67","#179785","#FFC14A"],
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
    if(room==="cafe"||room==="arcade"||room==="wellness"){
      const n=Math.max(2,Math.round(2*end/.81)),pitch=2*end/n;
      for(let j=0;j<n;j++){
        const x=-end+j*pitch,mid=x+pitch/2;
        if(room==="cafe"){
          stripe(x,x+pitch,.355,.566,edge);
          for(const d of [-1,1]){
            point(mid,.355,ink);point(mid+.131*d,.461,ink);point(mid,.566,ink);
            point(mid,.405,accent);point(mid+.061*d,.461,accent);point(mid,.516,accent);
          }
          stripe(x,x+pitch,.566,.592,ink);
        }else if(room==="arcade"){
          stripe(x,x+pitch,.334,.596,ink);
          for(let k=0;k<6;k++){
            const start=x+pitch*k/6;
            const y=k<2?.379:k>3?.379:.479;
            stripe(start,start+pitch/6-.014,y,y+.074,(k<2||k>3)?accent:edge);
          }
        }else{
          stripe(x,x+pitch,.554,.58,ink);
          for(let k=0;k<4;k++){
            const start=x+.04+k*(pitch-.12)/4;
            stripe(start,start+(pitch-.14)/4-.025,.36,.534,k%2?edge:accent,.061);
          }
        }
      }
      continue;
    }
    if(room==="canteen"||room==="lounge"||room==="classroom"){
      const count=Math.max(2,Math.round(2*end/(room==="canteen"?.42:.8))),pitch=2*end/count;
      for(let j=0;j<count;j++){
        const x=-end+j*pitch;
        if(room==="canteen"){
          for(let k=0;k<2;k++){
            const start=x+pitch*.5*k;
            stripe(start,start+pitch*.5,.34,.448,k?edge:accent);
            stripe(start,start+pitch*.5,.448,.556,k?accent:edge);
          }
        }else if(room==="classroom"){
          stripe(x,x+pitch,.373,.415,accent);
          for(let k=0;k<5;k++){
            const a=x+k*pitch/5;
            stripe(a,a+.04,.415,k===0?.602:.494,ink);
          }
        }else{
          for(const d of [-1,1]){
            const a=x+pitch*.5;
            point(a,.358,edge);point(a+d*.117,.469,edge);point(a+d*.076,.493,edge);
            point(a,.384,accent);point(a+d*.076,.499,accent);point(a,.588,accent);
          }
          stripe(x,x+pitch*.5-.16,.441,.475,ink);
          stripe(x+pitch*.5+.16,x+pitch,.441,.475,ink);
        }
      }
      continue;
    }
    if(room==="regulatory"||room==="hr"||room==="meeting"){
      const count=Math.max(2,Math.round(2*end/.894)),pitch=end*2/count;
      const triangle=(x:number,y:number,u:number,v:number,a:number,b:number,color:THREE.Color)=>{
        point(x,y,color);point(u,v,color);point(a,b,color);
      };
      for(let j=0;j<count;j++){
        const x=-end+pitch*(j+.5);
        if(room==="regulatory"){
          // Gold clasps and oxblood ribbons.
          stripe(x-.304,x-.143,.397,.458,ink);
          stripe(x+.143,x+.304,.397,.458,ink);
          stripe(x-.117,x-.022,.502,.592,accent,-.038);
          stripe(x+.022,x+.117,.502,.592,accent,.038);
          triangle(x-.138,.43,x,.348,x+.138,.43,edge);
          triangle(x-.138,.43,x,.512,x+.138,.43,edge);
        }else if(room==="hr"){
          stripe(x-pitch*.46,x-.174,.433,.478,edge);
          stripe(x+.174,x+pitch*.46,.433,.478,edge);
          triangle(x-.145,.457,x+.145,.457,x,.603,accent);
          for(const d of [-1,1]){
            // Two rounded lobes over the point of the heart.
            const lobe=[[0,.414],[.046,.358],[.106,.358],[.153,.402],[.145,.457]];
            for(let i=1;i<lobe.length;i++){
              const [a,b]=lobe[i-1],[u,v]=lobe[i];
              triangle(x,.457,x+d*a,b,x+d*u,v,accent);
            }
          }
        }else{
          for(const d of [-1,1]){
            const u=x+d*.123,y=d<0?.36:.458,c=d<0?accent:ink;
            stripe(u-.103,u+.103,y,y+.098,c);
            triangle(u,y+.098,u+.068*d,y+.098,u+.068*d,y+.145,c);
            stripe(u-.061,u+.061,y+.038,y+.064,edge);
          }
        }
      }
    }else if(room==="verification"){
      // Repeated ticks between the file markers, kept clear of the doorway.
      const n=Math.max(1,Math.floor(2*end/.86)),pitch=2*end/n;
      for(let j=0;j<n;j++){
        const mid=-end+(j+.5)*pitch;
        stripe(mid-.046,mid+.036,.533,.586,ink);
        stripe(mid-.047,mid+.036,.448,.533,ink,-.09);
        stripe(mid+.036,mid+.125,.356,.533,accent,-.089);
        stripe(mid+.219,mid+.346,.399,.535,edge);
      }
    }else if(room==="automation"){
      const n=Math.max(1,Math.floor(2*end/.81)),pitch=2*end/n;
      for(let j=0;j<n;j++){
        const mid=-end+(j+.5)*pitch;
        for(const side of [-1,1]){
          stripe(mid+.22*side-.05,mid+.22*side+.05,.392,.492,ink);
          stripe(mid+.13*side-.035,mid+.13*side+.035,.419,.466,accent);
          stripe(mid+.065*side-.019,mid+.065*side+.019,.374,.512,edge);
        }
        stripe(mid-.021,mid+.021,.32,.565,accent);
      }
    }else if(room==="energycenter"){
      // A branching trace echoes the bus of the distribution desk.
      const n=Math.max(1,Math.floor(2*end/.89)),pitch=2*end/n;
      for(let j=0;j<n;j++){
        const mid=-end+(j+.5)*pitch;
        stripe(mid-pitch/2,mid+pitch/2,.397,.443,ink);
        for(const s of [-1,1]){
          const x=mid+.23*s;
          stripe(x-.023,x+.023,.443,.525,accent);
          stripe(x-.071,x+.071,.525,.581,ink);
        }
        stripe(mid-.059,mid+.059,.362,.473,edge);
      }
    }else if(room==="water"){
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
