import {floorMarks,type FloorFinish} from "./floorCharacter.ts";

type Brush=CanvasRenderingContext2D;
type Random=()=>number;

// All dimensions below are on a 256-unit tile. Draw directly into the
// destination resolution, including wrapped edges, before mip generation.
function periodic(x:number,y:number,r:number,draw:(x:number,y:number)=>void){
  for(const u of [x,x-256,x+256])for(const v of [y,y-256,y+256]){
    if(u+r>0&&v+r>0&&u-r<256&&v-r<256)draw(u,v);
  }
}

function oak(ctx:Brush,rand:Random){
  for(let row=0;row<8;row++){
    const y=row*32;
    const sheen=ctx.createLinearGradient(0,y,0,y+32);
    sheen.addColorStop(0,"rgba(120,74,40,.11)");
    sheen.addColorStop(.24,"rgba(245,207,149,.06)");
    sheen.addColorStop(.97,"rgba(255,255,255,.17)");
    ctx.fillStyle=sheen;ctx.fillRect(0,y+1,256,31);
    // Each board has continuous curved growth lines. The phase and
    // displacement are periodic, so there is no vertical seam at tile edges.
    const phase=rand()*Math.PI*2;
    const eye=rand()*256;
    for(let n=0;n<16;n++){
      const base=2+1.79*n+rand()*.65;
      ctx.strokeStyle=n%3?"rgba(111,67,36,.092)":"rgba(255,255,242,.5)";
      ctx.lineWidth=.31+rand()*.62;
      ctx.beginPath();
      for(let x=0;x<=256;x+=2){
        const angle=x*Math.PI/128;
        const d=Math.min(Math.abs(x-eye),256-Math.abs(x-eye));
        const wave=.71*Math.sin(angle+phase)+.36*Math.sin(3*angle+phase+base/10);
        const knot=(base-16)*.69*Math.exp(-d*d/460-(base-16)**2/46);
        ctx.lineTo(x,y+base+wave+knot);
      }
      ctx.stroke();
    }
    if(row%3===0){
      ctx.fillStyle="rgba(136,82,42,.16)";
      periodic(eye,y+16,7,(x,z)=>{
        ctx.beginPath();ctx.ellipse(x,z,6,1.3,0,0,Math.PI*2);ctx.fill();
      });
    }
  }
}

function aggregate(ctx:Brush,rand:Random){
  const palette=["#B0C0BA","#B0B5BD","#C9C4BA","#FFFFFF","#C7DADD","#819BA0","#CCA98A"];
  ctx.globalAlpha=.57;
  for(let n=0;n<630;n++){
    const x=rand()*256,y=rand()*256;
    const radius=.56+2.56*rand()**2,phase=rand()*Math.PI;
    const sides=4+Math.floor(rand()*3);
    const points:(readonly [number,number])[]=[];
    for(let i=0;i<sides;i++){
      const a=phase+i*2*Math.PI/sides;
      const r=radius*(.54+.46*rand());
      points.push([Math.cos(a)*r,Math.sin(a)*r*.83] as const);
    }
    ctx.fillStyle=palette[Math.floor(rand()*palette.length)]!;
    periodic(x,y,radius,(u,v)=>{
      ctx.beginPath();
      for(const [dx,dy] of points)ctx.lineTo(u+dx,v+dy);
      ctx.closePath();ctx.fill();
    });
  }
}

function panels(ctx:Brush,industrial:boolean){
  for(const y of [0,128])for(const x of [0,128]){
    const wash=ctx.createLinearGradient(x,y,x+128,y+128);
    wash.addColorStop(0,"rgba(255,255,255,.48)");
    wash.addColorStop(1,industrial?"rgba(109,92,62,.085)":"rgba(52,113,121,.045)");
    ctx.fillStyle=wash;ctx.fillRect(x+1.5,y+1.5,126,126);
    ctx.fillStyle="rgba(255,255,255,.95)";
    ctx.fillRect(x+1.5,y+1.5,126,1);ctx.fillRect(x+1.5,y+1.5,1,126);
    if(!industrial)continue;
    ctx.fillStyle="rgba(133,118,89,.25)";
    ctx.fillRect(x+127,y,1,128);ctx.fillRect(x,y+127,128,1);
    for(const dx of [6,123])for(const dy of [6,123]){
      ctx.fillStyle="#BEBAAB";
      ctx.beginPath();ctx.arc(x+dx,y+dy,1.65,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#F7F5E9";
      ctx.beginPath();ctx.arc(x+dx+.36,y+dy+.36,1.07,0,Math.PI*2);ctx.fill();
    }
  }
}

export function paintFloor(ctx:Brush,size:number,finish:FloorFinish,rand:Random){
  ctx.save();
  ctx.scale(size/256,size/256);
  for(const m of floorMarks(finish)){
    const x=m.x*256,y=m.y*256,w=m.w*256,h=m.h*256;
    ctx.fillStyle="rgb("+m.gray+","+m.gray+","+m.gray+")";
    if(finish==="rubber"){
      ctx.beginPath();
      if(h>1){
        const wash=ctx.createLinearGradient(x,y,x,y+h);
        wash.addColorStop(0,"#FFFFFF");wash.addColorStop(.37,"#E7EAEB");wash.addColorStop(1,"#BCC5C7");
        ctx.fillStyle=wash;
        ctx.arc(x+w/2,y+h/2,w/2,0,Math.PI*2);
      }else ctx.ellipse(x+w/2,y+2,w*.29,.65,0,0,Math.PI*2);
      ctx.fill();
    }else ctx.fillRect(x,y,w,h);
  }
  if(finish==="timber")oak(ctx,rand);
  if(finish==="terrazzo")aggregate(ctx,rand);
  if(finish==="industrial"||finish==="vinyl")panels(ctx,finish==="industrial");
  ctx.restore();
}
