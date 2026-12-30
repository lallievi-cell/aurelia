import * as THREE from "three";

const radius=.32;
const outfits=[
  {top:0x16877e,skin:0xffc28b,hair:0x743c26,hat:0xffbe38,pack:0xff773f},
  {top:0xe75a43,skin:0xc88158,hair:0x352433,hat:0xffedd1,pack:0x116c85},
  {top:0x307db8,skin:0x975434,hair:0x2d2335,hat:0xff8641,pack:0xf7ba44}
];

/** The return lane runs 64 cm inside the outbound one. Tangential turns
 * at each end avoid benches, planters and the stairs to the landing. */
export function promenadePose(depth:number,distance:number){
  const half=depth/2-3.85;
  const length=4*half+2*Math.PI*radius;
  const t=((distance%length)+length)%length;
  const sign=t<length/2?1:-1;
  const s=t%(length/2);
  const a=Math.max(0,(s-2*half)/radius);
  const x=1.91+sign*radius*Math.cos(a);
  const z=sign*(s<2*half?s-half:half+radius*Math.sin(a));
  return {x,z,yaw:(sign>0?0:Math.PI)-a,length};
}

/** One draw for the whole promenade. No staff slots, navigation or hit
 * targets. All transforms are relative to the moving pelvis, except feet. */
export function createPromenadeWalkers(w:number,d:number){
  const geometry=new THREE.SphereGeometry(1,8,5);
  const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({toneMapped:false}),outfits.length*32);
  mesh.name="aurelia-passeggiata";
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.position.set(-w/2-23,-.202,0);
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(1.91,.8,0),d/2-2);
  const basis=new THREE.Matrix4(),part=new THREE.Matrix4(),color=new THREE.Color();
  const p=new THREE.Vector3(),v=new THREE.Vector3(),scale=new THREE.Vector3(),q=new THREE.Quaternion();
  const up=new THREE.Vector3(0,1,0);
  const attr=geometry.getAttribute("position");
  const shade:number[]=[];
  for(let i=0;i<attr.count;i++){
    const f=.74+.25*attr.getY(i)+.08*attr.getX(i);
    shade.push(f,f+.02,f+.04);
  }
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(shade,3));
  mesh.material.vertexColors=true;
  let idx=0,tinted=false;
  function paint(tint:number){
    part.compose(p,q,scale).premultiply(basis);
    mesh.setMatrixAt(idx,part);
    if(!tinted)mesh.setColorAt(idx,color.setHex(tint));
    idx++;
  }
  function round(x:number,y:number,z:number,rx:number,ry:number,rz:number,tint:number){
    p.set(x,y,z);q.identity();scale.set(rx,ry,rz);paint(tint);
  }
  function limb(x:number,y:number,z:number,yy:number,zz:number,r:number,tint:number){
    p.set(x,(y+yy)/2,(z+zz)/2);
    v.set(0,yy-y,zz-z);
    scale.set(r,.5*v.length()+r*.65,r);
    q.setFromUnitVectors(up,v.normalize());
    paint(tint);
  }
  const leg=0x203950,white=0xfff8e4;
  const path=promenadePose(d,0);
  const steps=Math.round(path.length/1.05);
  function pose(clock:number){
    idx=0;
    for(let i=0;i<outfits.length;i++){
      const {top,hat,skin,hair,pack}=outfits[i];
      const dist=d/2-4.9+[0,path.length*.5+3.1,path.length*.5+4.8][i]+clock*1.04;
      const {x,z,yaw}=promenadePose(d,dist);
      const phase=2*Math.PI*steps*(dist/path.length);
      const size=i===2?.86:i===0?1:1.04;
      basis.makeRotationY(yaw).scale(v.setScalar(size)).setPosition(x,0,z);
      const lift=.021*Math.cos(2*phase);
      round(0,.66+lift,0,.179,.146,.142,leg);
      round(0,.881+lift,.015,.207,.28,.15,top);
      round(0,.908+lift,-.139,.166,.212,.11,pack);
      round(0,.863+lift,-.205,.127,.097,.058,hat);
      round(0,1.235+lift,.023,.209,.207,.197,skin);
      round(0,1.285+lift,-.052,.219,.189,.171,hair);
      round(0,1.38+lift,.055,.258,.025,.253,hat);
      round(0,1.416+lift,.005,.203,.09,.19,hat);
      for(const s of [-1,1]){
        const swing=s*Math.sin(phase),flight=Math.max(0,s*Math.cos(phase));
        const foot=.164*swing,ankle=.097+.098*flight;
        const knee=.09*swing+.105*flight+.031;
        limb(.092*s,.67+lift,0,.37+.067*flight,knee,.084,leg);
        limb(.092*s,.37+.067*flight,knee,ankle,foot,.069,leg);
        round(.092*s,ankle-.029,foot+.034,.085,.064,.139,white);
        const elbow=-.103*swing-.045;
        limb(.2*s,1.004+lift,0,.81+lift,elbow,.072,top);
        limb(.2*s,.81+lift,elbow,.648+lift,-foot+.027,.053,skin);
        round(.2*s,.63+lift,-foot+.027,.059,.078,.063,skin);
        round(.078*s,1.246+lift,.205,.021,.033,.014,leg);
      }
    }
    mesh.count=idx;
    mesh.instanceMatrix.needsUpdate=true;
    tinted=true;
  }
  return {mesh,pose};
}
