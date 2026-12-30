/** Distances on the two lanes, in world units. The x=0 westbound crossing
 * is the origin. Stops and turns use the same path on both island sizes. */
type Span={start:number;end:number;x:number;z:number;yaw:number;curvature:number};
const lane=1.35, bend=3.85;
const cruise=5.8, braking=5, stopLine=4.8, bay=7.5;
const mod=(n:number,m:number)=>((n%m)+m)%m;

export function avenuePath(w:number,d:number){
  const roadZ=d/2+4.2,roadX=w/2+4.2;
  const west=w/2+8.8,north=d/2+8.8,cornerX=roadX-bend,cornerZ=roadZ-bend;
  const spans:Span[]=[];
  let length=0;
  function segment(x:number,z:number,yaw:number,run:number,curvature=0){
    spans.push({x,z,yaw,start:length,end:length+run,curvature});
    length+=run;
  }
  const half=Math.PI/2;
  segment(0,roadZ-lane,-half,west);
  segment(-west,roadZ-lane,-half,Math.PI*lane,1/lane);
  const eastCrossing=length+west;
  segment(-west,roadZ+lane,half,west+cornerX);
  const left=length;
  segment(cornerX,roadZ+lane,half,half*(bend+lane),1/(bend+lane));
  segment(roadX+lane,cornerZ,Math.PI,cornerZ+north);
  segment(roadX+lane,-north,Math.PI,Math.PI*lane,1/lane);
  segment(roadX-lane,-north,0,cornerZ+north);
  const right=length;
  segment(roadX-lane,cornerZ,0,half*(bend-lane),-1/(bend-lane));
  segment(cornerX,roadZ-lane,-half,cornerX);
  function sample(distance:number){
    const t=mod(distance,length);
    const s=spans.find(p=>p.end>t)??spans[0];
    const u=t-s.start,k=s.curvature, yaw=s.yaw+u*k;
    const dx=k?(Math.cos(s.yaw)-Math.cos(yaw))/k:Math.sin(yaw)*u;
    const dz=k?(Math.sin(yaw)-Math.sin(s.yaw))/k:Math.cos(yaw)*u;
    return {x:s.x+dx,z:s.z+dz,yaw,curvature:k};
  }
  return {length,roadZ,eastCrossing,left,right,sample,turns:spans.filter(s=>s.curvature!==0)};
}

/** Only successful external movements, never internal room transfers. */
export function gateActivity(week:number,deliveries:number,rooms:readonly {receipt?:{week:number;issue:string|null;units:number}}[]){
  return deliveries>0||rooms.some(({receipt})=>receipt?.week===week&&!receipt.issue&&receipt.units>0);
}

type Driver={distance:number;speed:number;steering:number;brake:boolean};
const driver=(distance:number):Driver=>({distance,speed:0,steering:0,brake:false});
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const serviceDuration=3.6;
const crossingTime=5.5;

/** Presentation only. Receipts and shipments arriving together share one
 * stop. Nothing here can delay a delivery, affect cash or survive a reload. */
export function createAvenueMotion(w:number,d:number){
  const road=avenuePath(w,d), length=road.length;
  const van=driver(length-7.15),car=driver(road.eastCrossing-12.3);
  // The beach shuttle enters the view along the lane beside the village.
  // Vehicles never overtake, so this is also the order of the leaders.
  const shuttle=driver(road.right-15);
  const drivers=[van,car,shuttle];
  const crossings=[length,road.eastCrossing];
  let destination=Infinity,stationTime=0,elapsed=0,stepRemainder=0;
  let walking=0,waiting=.55,side=1,steps=0;
  let lastWeek=-1;
  const ahead=(v:Driver,at:number)=>mod(at-v.distance,length);
  function request(week:number){
    if(week<=lastWeek)return;
    lastWeek=week;
    if(stationTime>0||Number.isFinite(destination))return;
    // A very late request must not force a hard stop under the van.
    const distance=ahead(van,bay);
    const safe=distance>van.speed*van.speed/(2*braking)+.18;
    destination=van.distance+distance+(safe?0:length);
  }
  function canCross(v:Driver){
    return crossings.every(point=>{
      const gap=ahead(v,point);
      return gap>=stopLine+v.speed*v.speed/(2*braking)+.18 && gap<length-stopLine;
    });
  }
  function move(v:Driver,other:Driver,dt:number){
    const delivery=v===van;
    let limit=cruise;
    const approach=(distance:number,speed:number)=>{
      // Reserve the distance covered during this step, not just the distance
      // needed to brake afterwards. Otherwise the final frame snaps to zero.
      const half=braking*dt/2;
      const bound=Math.sqrt(Math.max(0,speed*speed+2*braking*distance-2*half*v.speed+half*half))-half;
      limit=Math.min(limit,Math.max(speed,bound));
    };
    for(const curve of road.turns){
      const offset=ahead(v,curve.start);
      const inside=offset>length-(curve.end-curve.start);
      approach(inside?0:offset,Math.sqrt(3.2/Math.abs(curve.curvature)));
    }
    let stop=Infinity;
    if(walking>0)for(const crossing of crossings){
      const dist=ahead(v,crossing);
      if(dist<length-3)stop=Math.min(stop,dist-stopLine);
    }
    const junction=ahead(v,road.left);
    if(junction>=1.8&&junction<10)for(const approaching of drivers){
      if(approaching===v)continue;
      const priority=ahead(approaching,road.right);
      if(priority<10||priority>length-5)stop=Math.min(stop,junction-1.8);
    }
    if(delivery)stop=Math.min(stop,destination-v.distance);
    const gap=ahead(v,other.distance)-4;
    approach(gap,other.speed);
    approach(stop,0);
    if(delivery&&stationTime>0)limit=0;
    const next=Math.max(0,v.speed+Math.min(dt*2.7,Math.max(-braking*dt,limit-v.speed)));
    const ds=Math.max(0,Math.min(stop,gap,dt*(v.speed+next)/2));
    const previousSpeed=v.speed;
    v.speed=ds<1e-8?0:next;
    v.distance+=ds;
    if(delivery&&destination-v.distance<=1e-6){
      v.speed=0;stationTime=serviceDuration;destination=Infinity;
    }
    // At a stop, rounding can leave a tiny non-zero speed limit.
    // Use the actual motion so the brake lights stay on until departure.
    v.brake=v.speed<previousSpeed-.001||v.speed===0;
    const steering=Math.atan((delivery?1.56:v===shuttle?1.48:1.28)*road.sample(v.distance+.25).curvature);
    v.steering+=Math.max(-dt*3.4,Math.min(dt*3.4,steering-v.steering));
  }
  function tick(dt:number){
    elapsed+=dt;
    stationTime=Math.max(0,stationTime-dt);
    if(walking>0){
      const step=Math.min(dt,walking);
      steps+=step*7.4;
      walking-=step;
      if(walking<=0){side=-side;waiting=5.2;}
    }else{
      waiting=Math.max(0,waiting-dt);
      if(!waiting&&drivers.every(canCross))walking=crossingTime;
    }
    for(let i=0;i<drivers.length;i++)move(drivers[i],drivers[(i+1)%drivers.length],dt);
  }
  function snapshot(){
    const t=walking?1-walking/crossingTime:0;
    const heading=side>0?Math.PI:0;
    const turn=walking?0:smooth((waiting-4.1)/1.1);
    const look=walking?0:Math.sin(elapsed*1.6)*.32;
    const pedestrian={x:.15,z:road.roadZ+side*3.7*(1-2*t),yaw:heading+turn*Math.PI+look,walking:walking>0,steps};
    const lift=smooth(Math.min(stationTime,serviceDuration-stationTime)/.62);
    const pose=(v:Driver)=>({...road.sample(v.distance),...v});
    return {van:pose(van),car:pose(car),shuttle:pose(shuttle),pedestrian,lift,lastWeek,service:stationTime>0,pending:Number.isFinite(destination)};
  }
  return {road,request,snapshot,
    advance(delta:number){
      if(!Number.isFinite(delta)||delta<=0)return;
      // Independent of the renderer's frame cadence. The host clock already
      // caps a single visible frame to 100 ms and ignores paused frames.
      const dt=1/60;
      stepRemainder+=delta;
      while(stepRemainder+1e-10>=dt){tick(dt);stepRemainder-=dt;}
    },
  };
}

/** Tabs unmount the 3D view. Retain the motion only, never scene resources
 * or a reference to the game. A new game or a load gets a fresh session. */
export function createAvenueSession(){
  let current:ReturnType<typeof createAvenueMotion>|undefined;
  let width=0,depth=0,lastWeek=-1;
  return {
    reset(){current=undefined;lastWeek=-1;},
    report(week:number){
      lastWeek=Math.max(lastWeek,week);
      current?.request(lastWeek);
    },
    site(w:number,d:number){
      if(!current||width!==w||depth!==d){
        current=createAvenueMotion(w,d);
        width=w;depth=d;
        if(lastWeek>=0)current.request(lastWeek);
      }
      return current;
    },
  };
}
export type AvenueSession=ReturnType<typeof createAvenueSession>;
