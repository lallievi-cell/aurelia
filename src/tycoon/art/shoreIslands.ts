import * as THREE from "three";
import {Masonry,ring,type Point} from "./scenicMesh.ts";

const cream=0xffecc8,dark=0x284454,ochre=0xffc15c,tiles=0xcb5032,tileLight=0xf0733b;
function patch(m:Masonry,x:number,y:number,z:number,r:number,color:number,n=10){
  const edge=ring(x,y,z,r,n);
  for(let i=0;i<n;i++)m.face(color,[x,y,z],edge[i],edge[(i+1)%n]);
}

/** A lopsided stone pine, using the same crown profile at two heights.
 * All the parts, including its dappled shadow, live in the island buffer. */
export function islandPine(m:Masonry,x:number,y:number,z:number,r:number){
  patch(m,x-.18*r,y+.02,z+.11*r,r*.69,0x597c3e);
  m.drum(x,y,z,.135*r,1.58*r,0x72442c,.105*r,6);
  for(const [u,v,size,h] of [[-.36,.1,.76,1.37],[.31,.27,.68,1.54],[.02,-.26,.78,1.71]]){
    const lower=ring(x+u*r,y+h*r,z+v*r,.61*r*size,7);
    const rim=ring(x+u*r,y+(h+.28)*r,z+v*r,r*size,7);
    const upper=ring(x+u*r,y+(h+.69)*r,z+v*r,.56*r*size,7);
    m.band(0x215c48,lower,rim);
    m.band(h<1.6?0x438645:0x5c9848,rim,upper);
    for(let i=0;i<7;i++)m.face(0x83a948,upper[i],upper[(i+1)%7],[x+u*r,y+(h+.85)*r,z+v*r]);
  }
}

export function keeperLanding(m:Masonry,h:number){
  // The keeper's timber stair lands on two piles. Short brackets under the
  // treads follow the strata all the way from the tower to the skiff.
  const first=3.69,last=6.01,high=h+.102,low=.778;
  for(let i=0;i<5;i++)m.box(.04,high-.13,2.66+i*.21,1.39,.14,.205,0xe29d5b);
  for(let i=0;i<13;i++){
    const z=first+(last-first)*i/12,top=high+(low-high)*i/12;
    m.box(.04,top-.24,z,1.32,.24,.209,0x85482e);
    m.box(.04,top-.06,z,1.39,.059,.213,i%2?0xffbe72:0xd98648);
    if(i%3===0)for(const s of [-1,1]){
      m.box(.04+s*.62,.01,z,.1,top+.33,.12,dark);
      m.box(.04+s*.62,top+.34,z,.15,.08,.16,cream);
    }
  }
  for(const s of [-1,1]){
    const x=.04+s*.62;
    const a:Point=[x-.045,high+.39,first],b:Point=[x+.045,high+.39,first];
    const c:Point=[x+.045,low+.39,last],d:Point=[x-.045,low+.39,last];
    m.face(0xffbf6d,b,a,d,c);
    m.face(0xaf6b35,[x+.045,high+.32,first],b,c,[x+.045,low+.32,last]);
    m.face(0xaf6b35,d,a,[x-.045,high+.32,first],[x-.045,low+.32,last]);
  }
  for(let i=0;i<13;i++)m.box((i-6)*.32,.454,6.43,.30,.15,1.28,i%2?0xbe713f:0xd99150);
  for(const x of [-1.89,1.89])for(const z of [5.96,6.91]){
    m.drum(x,0,z,.12,.89,dark,.12,7);m.drum(x,.89,z,.13,.076,ochre,.13,7);
  }
  const boat=(width:number,y:number):Point[]=>[
    [-1.72,y,8],[-1.11,y,8+width],[.81,y,8+width],[1.32,y,8+.69*width],
    [1.32,y,8-.69*width],[.81,y,8-width],[-1.11,y,8-width]
  ];
  m.band(0x126778,boat(.32,-.06),boat(.61,.32));
  m.band(cream,boat(.61,.32),boat(.62,.44));
  m.band(0x814128,boat(.62,.44),boat(.49,.44));
  m.band(0x9d6337,boat(.49,.44),boat(.36,.14));
  const inside=boat(.36,.14);
  for(let i=1;i<inside.length-1;i++)m.face(0x61332c,inside[0],inside[i],inside[i+1]);
  for(const x of [-.7,.4])m.box(x,.365,8,.27,.058,1.04,0xffb661);
}

export function islandMill(m:Masonry,h:number){
  const lagoon=0x117f84;
  patch(m,-.18,h+.018,.2,2.38,0x60824a);
  m.drum(0,h+.025,0,2.18,.18,0xc79962,2.05,16);
  m.drum(0,h+.205,0,2.04,.07,cream,2.05,16);
  m.drum(0,h+.275,0,1.74,1.1,0xe7a350,1.64,16);
  m.drum(0,h+1.375,0,1.64,3.32,0xffe6af,1.29,16);
  m.drum(0,h+4.695,0,1.48,.19,0x7f402d,1.56,16);
  m.drum(0,h+4.885,0,1.62,1.48,tiles,.18,16);
  m.drum(0,h+6.365,0,.146,.26,ochre,.07,7);
  m.box(0,h+.27,1.66,1.01,1.74,.19,dark);
  m.box(0,h+.27,1.76,.78,1.59,.091,lagoon);
  m.box(0,h+1.72,1.83,.47,.12,.09,ochre);
  m.box(0,h+2.01,1.78,1.19,.15,.43,tiles);
  m.box(.2,h+1.14,1.82,.095,.086,.095,ochre);
  for(const s of [-1,1]){
    m.box(s*1.48,h+2.48,0,.12,.83,.57,dark);
    m.box(s*1.55,h+2.43,0,.22,.11,.79,cream);
    for(const k of [-1,1])m.box(s*1.43,h+2.48,k*.439,.135,.83,.274,lagoon);
  }
  // Rotor stands away from the door and eaves. Encode two displacement
  // bases for rigid rotation about the hub with no extra mesh or uploads.
  const hub=h+3.99;
  m.box(0,hub,1.69,.29,.29,.89,0x80472d);
  m.box(0,hub-.27,2.27,.53,.53,.30,ochre);
  const first=m.positions.length;
  for(let i=0;i<4;i++){
    const angle=Math.PI*i/2+.63,c=Math.cos(angle),s=Math.sin(angle);
    const panel=(start:number,end:number,lo:number,hi:number,tint:number,z:number)=>{
      const p=(u:number,v:number):Point=>[u*c-v*s,hub+u*s+v*c,z];
      const a=p(start,lo),b=p(end,lo),q=p(end,hi),e=p(start,hi);
      m.face(tint,a,b,q,e);m.face(tint,e,q,b,a);
    };
    panel(.12,3.37,-.074,.074,dark,2.23);
    panel(.97,3.23,.071,.74,cream,2.21);
    panel(2.84,3.23,.071,.74,tileLight,2.24);
    for(let j=0;j<=4;j++)panel(.97+.565*j,1.03+.565*j,.056,.78,0x9a542d,2.25);
  }
  return (mesh:THREE.Mesh)=>{
    const end=m.positions.length;
    const radial=new Float32Array(end),tangent=new Float32Array(end);
    for(let i=first;i<end;i+=3){
      const x=m.positions[i],y=m.positions[i+1]-hub;
      radial[i]=x;radial[i+1]=y;
      tangent[i]=-y;tangent[i+1]=x;
    }
    const geo=mesh.geometry;
    geo.morphTargetsRelative=true;
    geo.morphAttributes.position=[new THREE.BufferAttribute(radial,3),new THREE.BufferAttribute(tangent,3)];
    mesh.updateMorphTargets();
    // Bound the rotor's entire circle, independent of its current angle.
    geo.computeBoundingBox();
    geo.boundingBox!.setFromBufferAttribute(geo.getAttribute("position") as THREE.BufferAttribute);
    geo.boundingBox!.expandByPoint(new THREE.Vector3(-3.52,hub-3.52,2.2));
    geo.boundingBox!.expandByPoint(new THREE.Vector3(3.52,hub+3.52,2.3));
    geo.boundingSphere=geo.boundingBox!.getBoundingSphere(new THREE.Sphere());
    geo.userData.rotorStart=first/3;
  };
}
