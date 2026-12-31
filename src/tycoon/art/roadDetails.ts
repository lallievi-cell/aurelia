import * as THREE from "three";
import { Masonry, type Point } from "./scenicMesh.ts";
import { roadLayout, LANE_OFFSET, type RoundaboutSpec } from "./roadNetwork.ts";

const edge=0xb3b6a8, ivory=0xe7dfc7, brass=0xf5ae34;
const lane=LANE_OFFSET, verge=2.44;

/** Road paint is part of the diorama. Each avenue is one opaque mesh,
 * clear of asphalt surfaces and below the raised zebra stripes. */
export function createRoadDetails(w:number,d:number):THREE.Group {
  const root=new THREE.Group();
  root.name="aurelia-road-details";
  const net=roadLayout(w,d);
  const {roadX,roadZ,sw,se,ne}=net;

  // Helper to paint curved dashed arcs & CCW arrows directly in world XZ at y=-0.149.
  function worldArc(m:Masonry,cx:number,cz:number,r:number,start:number,sweep:number,width:number,color:number,steps=16){
    const t=width*.5;
    const at=(i:number,dr:number):Point=>{
      const a=start+sweep*i/steps;
      return [cx+(r+dr)*Math.cos(a),-.149,cz+(r+dr)*Math.sin(a)];
    };
    for(let i=0;i<steps;i++){
      if(sweep>=0)m.face(color,at(i,-t),at(i+1,-t),at(i+1,t),at(i,t));
      else m.face(color,at(i,t),at(i+1,t),at(i+1,-t),at(i,-t));
    }
  }
  function ccwArrow(m:Masonry,cx:number,cz:number,r:number,angle:number,color:number){
    // In XZ with angle measured from +X towards +Z, CCW motion from +Y decreases angle.
    const tx=Math.sin(angle), tz=-Math.cos(angle);
    const nx=Math.cos(angle), nz=Math.sin(angle);
    const px=cx+r*nx, pz=cz+r*nz;
    const tip:Point=[px+tx*.52,-.149,pz+tz*.52];
    const l:Point=[px-tx*.22-nx*.30,-.149,pz-tz*.22-nz*.30];
    const ri:Point=[px-tx*.22+nx*.30,-.149,pz-tz*.22+nz*.30];
    m.face(color,tip,l,ri);
    // Short stem behind arrowhead.
    const st:Point=[px-tx*.20-nx*.08,-.149,pz-tz*.20-nz*.08];
    const sr:Point=[px-tx*.20+nx*.08,-.149,pz-tz*.20+nz*.08];
    const br:Point=[px-tx*.76+nx*.08,-.149,pz-tz*.76+nz*.08];
    const bl:Point=[px-tx*.76-nx*.08,-.149,pz-tz*.76-nz*.08];
    m.face(color,st,bl,br,sr);
  }
  function ringMarkings(m:Masonry,rb:RoundaboutSpec,arrows:readonly number[]){
    // Crisp dashed lane ring around the landscaped island.
    const dashes=rb.id==="se"?12:10;
    for(let i=0;i<dashes;i++){
      const a0=i*Math.PI*2/dashes+.07;
      worldArc(m,rb.x,rb.z,rb.rIn+.26,a0,Math.PI*2/dashes*.56,.085,edge,4);
    }
    for(const a of arrows)ccwArrow(m,rb.x,rb.z,rb.rLane,a,ivory);
  }

  function avenue(east:boolean){
    const m=new Masonry();
    const uStart=east?ne.zJoin:sw.xJoin;
    const uEndInner=east?net.hd+1.5:net.hw+1.5;
    const uEndOuter=east?se.zOut:se.xIn;
    // Local u follows the avenue, v points to the driver's right.
    const point=(u:number,v:number):Point=>east?[roadX-v,-.149,u]:[u,-.149,roadZ+v];
    function stripe(u:number,v:number,length:number,width:number,color:number){
      const a=u-length/2,b=u+length/2,c=v-width/2,e=v+width/2;
      m.face(color,point(a,c),point(a,e),point(b,e),point(b,c));
    }
    function centerline(a:number,b:number){
      if(b-a<2)return;
      const n=Math.max(1,Math.round((b-a)/3.8));
      for(let i=0;i<n;i++)stripe(a+(b-a)*(i+.5)/n,0,Math.min(1.64,(b-a)/n*.55),.13,ivory);
    }
    function giveWay(u:number,approach:number){
      for(const delta of [-.69,0,.69]){
        const v=approach*(delta-lane);
        m.face(ivory,point(u,v-.24*approach),point(u,v+.24*approach),point(u+.42*approach,v));
      }
    }

    // Edge lines run cleanly between roundabout throats, breaking at crosswalk/bay/driveway.
    for(const side of [-1,1]){
      const uEnd=side<0?uEndInner:uEndOuter;
      const breaks=east?[]:side<0?[[-9.9,-5.1],[-2.9,2.9]]:[[-2.9,2.9],[4.5,7.1]];
      let a=uStart;
      for(const [b,next] of breaks){
        if(b>a)stripe((a+b)/2,side*verge,b-a,.075,edge);
        a=next;
      }
      if(uEnd>a)stripe((a+uEnd)/2,side*verge,uEnd-a,.075,edge);
    }

    // Straight-deck directional arrows (clear of crosswalk and loading bay).
    for(const direction of [-1,1]){
      const u=east?direction*7.0:direction*14.5;
      if(u<uStart+3||u>uEndInner-3)continue;
      const v=direction*lane;
      const p=(a:number,b:number)=>point(u+direction*a,v+direction*b);
      stripe(u-.17*direction,v,1.01,.147,ivory);
      m.face(ivory,p(.31,-.42),p(.31,.42),p(1,0));
    }

    // Storm drain grates tucked along curb edges.
    for(const direction of [-1,1]){
      const end=east?net.hd*.55:net.hw*.62;
      for(const location of [-1,1]){
        const at=location*end;
        if(at<uStart+3||at>uEndInner-3)continue;
        for(let i=-2;i<=2;i++)stripe(at+i*.14,2.24*direction,.105,.21,0x243945);
      }
    }

    if(east){
      centerline(uStart+1.0,uEndInner-1.0);
      // Yield triangles entering NE roundabout (northbound) & SE slip lane (southbound).
      giveWay(uStart+.45,-1);
      // Paint NE roundabout ring markings in the east road batch.
      ringMarkings(m,ne,[Math.PI*.5,Math.PI*1.0,Math.PI*1.5]);
      // Curved dashed edge guide on the inner SE slip turn.
      const cx=se.nwXEnd, cz=se.nwZStart;
      for(let i=0;i<3;i++){
        worldArc(m,cx,cz,se.rNw,(i+.18)*Math.PI/6,.64*Math.PI/6,.11,ivory,4);
      }
    }else{
      centerline(uStart+1.0,-3.3);
      centerline(3.3,uEndInner-1.0);
      // Yield triangles entering SW roundabout (westbound) & SE roundabout (eastbound).
      giveWay(uStart+.45,-1);
      giveWay(se.xIn-.45,1);
      giveWay(-3.02,-1);
      giveWay(3.02,1);

      // Paint SW & SE roundabout lane rings and CCW arrows.
      ringMarkings(m,sw,[Math.PI*.5,Math.PI*1.0,Math.PI*1.5]);
      ringMarkings(m,se,[Math.PI*.35,Math.PI*.85,Math.PI*1.38]);

      // Gatehouse loading stop at x = -7.5 with parcel emblem matching the van livery.
      const stop=-7.5;
      for(const side of [-1,1]){
        const v=-lane+side*1.04;
        for(let i=-2;i<=2;i++)stripe(stop+i*.92,v,.68,.105,brass);
        for(const end of [-1,1]){
          stripe(stop+end*2.13,v-side*.34,.10,.55,brass);
        }
      }
      const parcel=(x:number,z:number)=>point(stop+x,-lane+z);
      m.face(0xdd8e31,parcel(-.64,-.25),parcel(-.64,.35),parcel(-.04,.67),parcel(-.04,.07));
      m.face(brass,parcel(.64,-.25),parcel(.04,.07),parcel(.04,.67),parcel(.64,.35));
      const lid=(a:number,b:number,color:number)=>m.face(color,
        parcel(-.6+a,-.35-a*.53),parcel(a,-.032-a*.53),
        parcel(b,-.032-b*.53),parcel(-.6+b,-.35-b*.53));
      lid(0,.23,brass);lid(.23,.37,ivory);lid(.37,.6,brass);
    }

    const mesh=m.mesh();
    mesh.name=east?"aurelia-east-road-paint":"aurelia-south-road-paint";
    root.add(mesh);
  }
  avenue(false);
  avenue(true);
  return root;
}
