import * as THREE from "three";
import { Masonry, type Point } from "./scenicMesh.ts";

const edge=0xb3b6a8, ivory=0xe7dfc7, brass=0xf5ae34;
const lane=1.35, verge=2.44, bend=3.85;

/** Road paint is part of the diorama. Each avenue is one opaque mesh,
 * clear of both asphalt surfaces and below the raised zebra stripes. */
export function createRoadDetails(w:number,d:number):THREE.Group {
  const root=new THREE.Group();
  root.name="aurelia-road-details";
  const roadX=w/2+4.2, roadZ=d/2+4.2;

  function avenue(east:boolean){
    const m=new Masonry();
    const half=(east?d:w)/2+12;
    const junction=east?roadZ:roadX;
    // Local u follows the avenue, v points to the driver's right.
    const point=(u:number,v:number):Point=>east?[roadX-v,-.149,u]:[u,-.149,roadZ+v];
    function stripe(u:number,v:number,length:number,width:number,color:number){
      const a=u-length/2,b=u+length/2,c=v-width/2,e=v+width/2;
      m.face(color,point(a,c),point(a,e),point(b,e),point(b,c));
    }
    function arc(u:number,v:number,r:number,start:number,sweep:number,width:number,color:number){
      const steps=Math.ceil(sweep*6);
      function at(i:number,offset:number){
        const a=start+i*sweep/steps;
        return point(u+(r+offset)*Math.sin(a),v+(r+offset)*Math.cos(a));
      }
      const t=width/2;
      for(let i=0;i<steps;i++){
        m.face(color,at(i,-t),at(i,t),at(i+1,t),at(i+1,-t));
      }
    }
    function centerline(a:number,b:number){
      const n=Math.round((b-a)/3.8);
      for(let i=0;i<n;i++)stripe(a+(b-a)*(i+.5)/n,0,1.64,.13,ivory);
    }
    function giveWay(u:number,approach:number){
      for(const delta of [-.69,0,.69]){
        const v=approach*(delta-lane);
        m.face(ivory,point(u,v-.24*approach),point(u,v+.24*approach),point(u+.42*approach,v));
      }
    }

    // Gaps align with the driveway, pedestrian ramps and intersecting curbs.
    for (const side of [-1,1]){
      const breaks=east?[]:side<0?[[-9.9,-5.1],[-2.9,2.9]]:[[-2.9,2.9],[4.5,7.1]];
      breaks.push([junction-2.95,junction+2.95]);
      let a=-half;
      for(const [b,next] of breaks){
        stripe((a+b)/2,side*verge,b-a,.075,edge);
        a=next;
      }
      stripe((a+half)/2,side*verge,half-a,.075,edge);

      // The rounded asphalt caps are part of parkIsland. Keep the arrow
      // inside the lane even on the short approaches to the belvedere.
      const start=side<0?Math.PI:0;
      arc(side*half,0,verge,start,Math.PI,.075,edge);
      const turn=side*(half-(side<0?3.2:1.55));
      arc(turn,0,lane,start,Math.PI,.17,ivory);
      const tip=point(turn-side*.64,-side*lane);
      m.face(ivory,point(turn,-side*(lane-.36)),point(turn,-side*(lane+.36)),tip);
    }

    // Turn hints and drain grates sit on the approach, never in the
    // loading bay, zebra crossing or levelled driveway cut.
    for(const direction of [-1,1]){
      const u=east?direction*7.6:direction*15;
      const v=direction*lane;
      const p=(a:number,b:number)=>point(u+direction*a,v+direction*b);
      stripe(u-.17*direction,v,1.01,.147,ivory);
      m.face(ivory,p(.31,-.42),p(.31,.42),p(1,0));
      for(const location of [-.67,.67]){
        const end=(half-8.5)*location;
        for(let i=-2;i<=2;i++)stripe(end+i*.14,2.24*direction,.105,.21,0x243945);
      }
    }

    // Both minor arms yield to the continuous curved route to the village.
    giveWay(junction+3.26,1);
    if(east)centerline(-half+4.45,junction-bend);
    else {
      centerline(-half+4.45,-3.3);
      centerline(3.3,junction-bend);
      for(let i=0;i<4;i++){
        arc(roadX-bend,-bend,bend,(i+.2)*Math.PI/8,.6*Math.PI/8,.12,ivory);
      }
      giveWay(-3.02,-1);
      giveWay(3.02,1);

      // The missing piece of edge line is the gate stop. A little parcel
      // and the brass corner marks match the livery of the campus van.
      const stop=-7.5;
      for(const side of [-1,1]){
        const v=-lane+side*1.04;
        for(let i=-2;i<=2;i++)stripe(stop+i*.92,v,.68,.105,brass);
        for(const end of [-1,1]){
          stripe(stop+end*2.13,v-side*.34,.10,.55,brass);
        }
      }
      // Three faces separated by exposed asphalt, with a seal across the lid.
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
