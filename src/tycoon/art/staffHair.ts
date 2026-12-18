import * as THREE from "three";
import type {StaffDetail} from "./staffDetail";
import type {HAIR_STYLES} from "./staffIdentity";
export type SculptedHair=Exclude<typeof HAIR_STYLES[number],"shaved">;
const cuts:Record<SculptedHair,{front:number;side:number;back:number;crown:number;wave:number;bias:number}>={
 crop:{front:1.04,side:1.32,back:1.53,crown:.035,wave:.015,bias:0},
 sweep:{front:1.13,side:1.44,back:1.65,crown:.09,wave:.045,bias:-.075},
 quiff:{front:1.01,side:1.36,back:1.56,crown:.135,wave:.025,bias:.060},
 curls:{front:1.13,side:1.52,back:1.70,crown:.085,wave:.075,bias:0},
 bob:{front:1.06,side:2.13,back:2.20,crown:.045,wave:.018,bias:0},
 bun:{front:1.05,side:1.50,back:1.77,crown:.025,wave:.014,bias:0},
 ponytail:{front:1.08,side:1.51,back:1.84,crown:.032,wave:.019,bias:0}
};
/** Original continuous hairline and crown. Angular deformation uses the same
 * functions at every LOD; a shared family per cut, never a family per person.
 * Keep front of eyes open and the upper scalp covered. */
export function staffHairShell(detail:StaffDetail="close",style:SculptedHair="crop"){
 const w=detail==="close"?20:detail==="medium"?12:8,h=detail==="close"?9:detail==="medium"?6:4;
 const g=new THREE.SphereGeometry(1,w,h,0,Math.PI*2,0,1.08),p=g.attributes.position,c=cuts[style];
 g.userData.staffShape="hair-"+style;g.userData.staffHair=style;
 for(let row=0;row<=h;row++){
  const t=row/h;
  for(let col=0;col<=w;col++){
   const phi=col/w*Math.PI*2,x=-Math.cos(phi),z=Math.sin(phi),front=Math.max(0,z),back=Math.max(0,-z);
   const hairline=c.side+(c.front-c.side)*front**2+(c.back-c.side)*back**2+c.bias*x*front;
   const theta=t*hairline,radial=Math.sin(theta);
   const texture=c.wave*Math.sin(phi*(style==="curls"?5:3)+t*5)*Math.sin(Math.PI*t)**2;
   const swell=1+c.crown*(1-t)*(.80+.20*front*Math.sin(Math.PI*t))+texture;
   // Long side/rear bob mass stays outside the head; no face-facing curtain.
   const hem=style==="bob"?1+.065*Math.sin(Math.PI*t/2)*(1-front):1;
   const i=row*(w+1)+col;
   p.setXYZ(i,x*radial*swell*hem,Math.cos(theta)*swell,z*radial*swell*hem);
  }
 }
 p.needsUpdate=true;g.computeVertexNormals();
 const n=g.attributes.normal,a=new THREE.Vector3(),b=new THREE.Vector3();
 for(let row=1;row<=h;row++){const i=row*(w+1),j=i+w;a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z);}
 a.set(0,0,0);for(let col=0;col<=w;col++)a.add(b.fromBufferAttribute(n,col));a.normalize();for(let col=0;col<=w;col++)n.setXYZ(col,a.x,a.y,a.z);
 n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
