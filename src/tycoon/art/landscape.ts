import * as THREE from "three";

/** Art-only site furniture: no tile ownership, route, collision, or utility effects. */
type Part="box"|"trunk"|"crown"|"spire"|"bloom"|"disc";
type Piece={part:Part;color:string;x:number;y:number;z:number;sx:number;sy:number;sz:number;angle:number;cast:boolean};
export type GardenPoint={x:number;z:number};
const P={wood:"#A77952",bark:"#745744",ink:"#405956",stone:"#D8CBB3",curb:"#E7DFCC",soil:"#786957",sage:"#8EA580",olive:"#6F946B",pine:"#406B58",light:"#AFC29A",rose:"#D69489",cream:"#F2D9AE",path:"#C6C9B6",teal:"#367C78"};
function seed(x:number,z:number){const a=Math.sin(x*12.9898+z*78.233)*43758.5453;return a-Math.floor(a);}
class Layout{
  pieces:Piece[]=[];
  add(part:Part,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,angle=0,cast=true){
    this.pieces.push({part,color,x,y,z,sx,sy,sz,angle,cast});
  }
  tree(x:number,y:number,z:number,kind:"cypress"|"olive"|"flower",s=1){
    const a=seed(x,z)*Math.PI*2;
    this.add("trunk",P.bark,x,y+.55*s,z,.17*s,1.1*s,.17*s,a);
    if(kind==="cypress"){
      this.add("spire",P.pine,x,y+1.85*s,z,.78*s,2.65*s,.78*s,a);
      this.add("spire",P.olive,x+.09*s,y+2.35*s,z,.48*s,1.45*s,.49*s,a);
    }else{
      const primary=kind==="flower"?P.rose:P.olive,secondary=kind==="flower"?P.cream:P.sage;
      this.add("crown",primary,x,y+1.35*s,z,1.38*s,.91*s,1.19*s,a);
      for(let i=0;i<3;i++){
        const t=a+i*Math.PI*2/3;
        this.add("crown",i===1?secondary:primary,x+Math.cos(t)*.43*s,y+(1.53+i*.06)*s,z+Math.sin(t)*.36*s,.89*s,.80*s,.83*s,t);
      }
    }
  }
  bench(x:number,y:number,z:number,a=0,s=1){
    const put=(color:string,lx:number,ly:number,lz:number,w:number,h:number,d:number)=>{
      this.add("box",color,x+(lx*Math.cos(a)+lz*Math.sin(a))*s,y+ly*s,z+(-lx*Math.sin(a)+lz*Math.cos(a))*s,w*s,h*s,d*s,a);
    };
    for(const v of [-.42,.42]){put(P.ink,v,.19,0,.09,.38,.38);put(P.ink,v,.40,-.18,.065,.66,.07);}
    for(let i=0;i<3;i++)put(P.wood,0,.40,-.135+i*.135,1.13,.07,.11);
    for(let i=0;i<2;i++)put(P.wood,0,.57+i*.13,-.19,1.13,.10,.055);
  }
  planter(x:number,y:number,z:number,s=1){
    this.add("box",P.curb,x,y+.13*s,z,.78*s,.26*s,.61*s);
    this.add("box",P.soil,x,y+.266*s,z,.65*s,.02*s,.48*s,0,false);
    for(let i=0;i<3;i++)this.add("crown",i===1?P.light:P.sage,x+(i-1)*.19*s,y+.39*s,z,.30*s,.28*s,.38*s);
    this.add("bloom",P.rose,x-.15*s,y+.52*s,z,.12*s,.10*s,.12*s);
    this.add("bloom",P.cream,x+.14*s,y+.51*s,z+.06*s,.12*s,.10*s,.12*s);
  }
  bollard(x:number,y:number,z:number,s=1){
    this.add("trunk",P.ink,x,y+.25*s,z,.085*s,.50*s,.085*s);
    this.add("disc",P.cream,x,y+.50*s,z,.13*s,.08*s,.13*s,0,false);
  }
  lamp(x:number,y:number,z:number,a=0){
    this.add("trunk",P.ink,x,y+1.35,z,.12,2.7,.12);
    this.add("box",P.ink,x+.23*Math.cos(a),y+2.68,z-.23*Math.sin(a),.58,.075,.09,a);
    this.add("box",P.cream,x+.46*Math.cos(a),y+2.62,z-.46*Math.sin(a),.32,.08,.19,a,false);
  }
}
/** Deterministic garden tile arrangement, all pieces stay within their tile's footprint. */
export function gardenLayout(points:readonly GardenPoint[]){
  const l=new Layout();
  for(const {x,z} of points){
    const variant=Math.floor(seed(x,z)*3);
    l.add("disc",P.stone,x-.38,.033,z+.34,.78,.065,.69,0,false);
    l.add("disc",P.stone,x+.25,.033,z+.34,.57,.065,.69,0,false);
    if(variant===0){
      l.tree(x+.28,0,z-.30,"olive",.76);
      l.bench(x-.10,0,z+.77,0,.81);
    }else if(variant===1){
      l.tree(x-.25,0,z-.29,"flower",.75);
      l.planter(x+.55,0,z+.15,.84);
      l.bollard(x-.77,0,z+.79,.82);
    }else{
      l.tree(x+.40,0,z-.38,"cypress",.70);
      l.bench(x-.14,0,z+.72,0,.79);
      l.planter(x-.65,0,z-.45,.68);
    }
  }
  return l.pieces;
}
/** Outside the grid; no intersections with the south/east vehicle lanes or west utility yard. */
export function perimeterLayout(w:number,d:number){
  const l=new Layout(),north=-d/2-2.2,south=d/2+8.05,east=w/2+8.05;
  l.add("box",P.path,0,-.22,north,w+3,.17,1.6,0,false);
  l.add("box",P.curb,0,-.15,north-.87,w+3,.14,.12,0,false);
  l.add("box",P.path,0,-.22,south,w+16,.17,1.5,0,false);
  l.add("box",P.path,east,-.22,0,1.5,.17,d+12,0,false);
  for(let i=0;i<Math.floor(w/6);i++){
    const x=-w/2+3+i*6;
    l.tree(x,-.32,north-2.2,i%3===0?"cypress":"olive",.9+seed(x,north)*.25);
    l.tree(x,-.32,south+1.7,i%3===1?"flower":"olive",.92);
    if(i%2===0){l.bench(x,-.13,north+.25,Math.PI,.98);l.planter(x+1.8,-.13,north,.85);}
    else l.lamp(x,-.13,south,Math.PI);
  }
  for(let i=0;i<Math.floor(d/6);i++){
    const z=-d/2+3+i*6;
    l.tree(east+1.8,-.32,z,i%2?"olive":"cypress",1);
    if(i%2===0)l.lamp(east,-.13,z,-Math.PI/2);
    else l.bench(east,-.13,z,-Math.PI/2,.95);
  }
  return l.pieces;
}
function geometry(part:Part):THREE.BufferGeometry{
  switch(part){
    case "box":return new THREE.BoxGeometry(1,1,1);
    case "trunk":return new THREE.CylinderGeometry(.42,.5,1,8);
    case "crown":return new THREE.IcosahedronGeometry(.5,2);
    case "spire":return new THREE.CylinderGeometry(.10,.5,1,10,2);
    case "bloom":return new THREE.IcosahedronGeometry(.5,1);
    case "disc":return new THREE.CylinderGeometry(.5,.5,1,12);
  }
}
/** At most one draw batch per part/cast combination. Vertex colors carry the palette. */
export function createLandscape(pieces:readonly Piece[],name:string){
  const root=new THREE.Group();root.name=name;
  const buckets=new Map<string,Piece[]>();
  for(const p of pieces){const key=p.part+":"+p.cast;const list=buckets.get(key)??[];list.push(p);buckets.set(key,list);}
  const dummy=new THREE.Object3D();
  for(const list of buckets.values()){
    const first=list[0]!;
    const mesh=new THREE.InstancedMesh(geometry(first.part),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),list.length);
    mesh.name=name+":"+first.part+":"+first.cast;
    list.forEach((p,i)=>{
      dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.rotation.set(0,p.angle,0);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));
    });
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.castShadow=first.cast;mesh.receiveShadow=true;root.add(mesh);
  }
  root.userData={pieces:pieces.length,batches:buckets.size};
  return root;
}
