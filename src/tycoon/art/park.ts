import * as THREE from "three";
import { softenShadowBorder } from "./campusLighting.ts";
import { grove } from "./grove.generated.ts";

/** Shared template, fresh GPU resources per batch (owned by the campus). */
export function treeGeometry(kind: keyof typeof grove){
  const {xyz,shade,index}=grove[kind];
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(xyz.map(n=>n/1000),3));
  const colors=shade.flatMap((value,i)=>{
    const u=xyz[3*i]/1000,v=xyz[3*i+1]/1000,w=xyz[3*i+2]/1000;
    const t=value/255;
    const breakUp=Math.sin(16*u+9*v)*Math.cos(14*w-7*v);
    const tips=.89+.29*breakUp;
    // Keep the undersides cool. Match alternating ridges of the Blender
    // cypress and break the flat colour on sunny fruit-tree crowns.
    return kind==="cypress"
      ?[.08+1.23*t*t*tips,.26+.94*t*tips,.37+.31*t]
      :[.19+1.06*t*tips,.26+.89*t*tips,.34+.43*t*tips];
  });
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Stone pines spread in overlapping fans on a forked trunk. The branches
 * belong to this instanced mesh so they always follow its yaw and culling. */
export function umbrellaPine(){
  const pos:number[]=[],shade:number[]=[],index:number[]=[];
  const point=(x:number,y:number,z:number,tint:THREE.Color,light=1)=>{
    pos.push(x,y,z);shade.push(tint.r*light,tint.g*light,tint.b*light);
    return pos.length/3-1;
  };
  const branch=(x:number,z:number,endY:number)=>{
    const start=new THREE.Vector3(0,-.48,0),end=new THREE.Vector3(x,endY,z);
    const axis=end.clone().sub(start).normalize();
    const u=new THREE.Vector3().crossVectors(axis,new THREE.Vector3(0,0,1)).normalize();
    const v=new THREE.Vector3().crossVectors(axis,u);
    const wood=new THREE.Color("#9d6242"),first=pos.length/3;
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      const d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      const p=start.clone().addScaledVector(d,.038),q=end.clone().addScaledVector(d,.019);
      point(p.x,p.y,p.z,wood,.68);point(q.x,q.y,q.z,wood,1.12);
      const j=first+i*2,k=first+(i+1)%5*2;
      index.push(j,k,k+1,j,k+1,j+1);
    }
  };
  const fan=(x:number,z:number,y:number,w:number,d:number,h:number,twist:number,base:string)=>{
    const color=new THREE.Color(base);
    // Warm shoulders with shadow already painted under each skirt.
    const bottom=point(x,y-h*.8,z,new THREE.Color("#16443d"));
    const top=point(x-.04,y+h,z+.024,color,1.35);
    const n=10;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+twist;
      const rim=1-.075*Math.sin(3*a+twist);
      const xx=Math.sin(a)*w*rim,zz=Math.cos(a)*d*rim;
      point(x+xx,y+.028*Math.sin(a*2),z+zz,color,.39+.08*Math.sin(a*3));
      point(x+.73*xx-.013,y+.64*h+.027*Math.cos(a*3),z+.75*zz,color,1+.21*Math.sin(a*3+twist));
      const j=top+1+2*i,k=top+1+2*((i+1)%n);
      index.push(bottom,k,j,j,k,k+1,j,k+1,j+1,j+1,k+1,top);
    }
  };
  branch(-.27,.04,.16);branch(.19,.23,.15);branch(.20,-.2,.19);
  fan(-.233,.04,.12,.246,.243,.212,.12,"#559e62");
  fan(.18,.205,.135,.257,.244,.193,.94,"#6ab465");
  fan(.19,-.17,.179,.27,.25,.195,.5,"#5da655");
  fan(-.086,-.224,.207,.228,.226,.173,1.87,"#65a45b");
  fan(-.056,.02,.305,.296,.285,.188,2,"#8cbc5e");
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  mesh.setAttribute("color",new THREE.Float32BufferAttribute(shade,3));
  mesh.setIndex(index);
  mesh.computeVertexNormals();
  return mesh;
}

/** Soft contact plus a directional lobe, also present outside the shadow camera. */
export function treeShade(){
  const pos:number[]=[],rgba:number[]=[],indices:number[]=[];
  for(const [x,z,r,alpha] of [[0,0,.24,.63],[-.19,.15,.53,.58]] as const){
    const base=pos.length/3;
    pos.push(x,0,z);
    rgba.push(1,1,1,alpha);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      pos.push(x+r*Math.sin(a),0,z+r*Math.cos(a));
      rgba.push(1,1,1,0);
      indices.push(base,base+i+1,base+1+(i+1)%16);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(rgba,4));
  geo.setIndex(indices);
  return geo;
}

export const WATER=0x377f9b;

/** Rounded model landscape. A grass top, bevelled bank and sand.
 * Keep the whole playable site on flat ground, including the exterior roads. */
export function parkIsland(w:number,d:number,grass:THREE.Texture){
  const group=new THREE.Group();
  group.name="campus-island";
  // The straight edges carry the pier and promenades. Subdivide them too:
  // a shoreline built from just four long edges looks like a picture frame.
  const outline:THREE.Vector2[]=[],normals:THREE.Vector2[]=[];
  for(let corner=0;corner<4;corner++){
    const cx=(corner===0||corner===3?1:-1)*(w/2+3);
    const cz=(corner<2?1:-1)*(d/2+3);
    for(let i=0;i<=12;i++){
      const a=(corner+i/12)*Math.PI/2;
      const normal=new THREE.Vector2(Math.cos(a),Math.sin(a));
      const start=new THREE.Vector2(cx,cz).addScaledVector(normal,20);
      const straight=corner%2===0?w+6:d+6;
      const samples=i===12?Math.ceil(straight/2):1;
      for(let j=0;j<samples;j++){
        outline.push(start.clone().addScaledVector(new THREE.Vector2(-normal.y,normal.x),straight*j/samples));
        normals.push(normal);
      }
    }
  }
  const top=new THREE.ShapeGeometry(new THREE.Shape(outline));
  const uv=top.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/12,uv.getY(i)/12);
  const lawn=new THREE.Mesh(top,new THREE.MeshStandardMaterial({map:grass,roughness:.92}));
  lawn.rotation.x=-Math.PI/2;
  lawn.position.y=-.32;
  lawn.receiveShadow=true;
  softenShadowBorder(lawn.material);
  group.add(lawn);

  const pos:number[]=[],colors:number[]=[],idx:number[]=[];
  const rings=[
    [0,-.32,0x93bd60],[.32,-.54,0x719643],[.52,-1.05,0x486642],
    [.65,-1.12,0xcfac7e],[.92,-2,0xa88064],[1,-2.14,0x846650],
    [1.25,-2.15,0xe9c999],[2.19,-2.22,0xffe6bc],[2.52,-2.27,0xe3c08e],
    // Wet sand disappears below the moving foam near offset 2.65.
    [2.78,-2.33,0xe8c98f]
  ] as const;
  const n=outline.length;
  rings.forEach(([offset,y,color],k)=>{
    const tint=new THREE.Color(color);
    outline.forEach(({x,y:z},i)=>{
      const swell=Math.sin(.23*x+.19*z)+.58*Math.cos(.47*z-.31*x)+.21*Math.sin(x+z);
      // Keep the walk and the earthen bank fixed, vary sand and water only.
      const distance=offset+Math.min(4,Math.max(0,offset-1.25))*.25*swell;
      const shade=k<6?1+swell*.055:1+(.95-Math.abs(swell))*.09;
      pos.push(x+distance*normals[i].x,y,-z-distance*normals[i].y);
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(k){
        const p=k*n+i,q=k*n+(i+1)%n;
        idx.push(p-n,p,q,p-n,q,q-n);
      }
    });
  });
  // Tide pools. Stagger outcrops along the beach, with pockets of clear
  // sand. Keep the jetty and moorings clear. Bake the stones into the bank.
  function stone(x:number,z:number,r:number,phase:number){
    const base=pos.length/3, sides=7;
    const sun=new THREE.Color(phase%2<1?0xe8c69d:0xc9ae95);
    for(let k=0;k<3;k++){
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides+phase;
        const rad=r*(1+.11*Math.cos(3*a+phase))*[1,.9,.51][k];
        const rise=k===0?-.42:k===1?.37:.89+.11*Math.sin(2*a);
        const f=k===0?.34:k===1?.67+.13*Math.cos(a+.47):.97;
        pos.push(x+Math.cos(a)*rad,-2.27+r*rise,z-Math.sin(a)*rad*.82);
        colors.push(sun.r*f,sun.g*f+(k===0?.08:0),sun.b*f+(k===0?.095:0));
        if(k){
          const p=base+k*sides+j,q=base+k*sides+(j+1)%sides;
          idx.push(p-sides,q-sides,q,p-sides,q,p);
        }
      }
    }
    const p=base+2*sides;
    for(let j=1;j<sides-1;j++)idx.push(p,p+j,p+j+1);
  }
  for(let i=3;i<n;i+=5+(i%3)){
    const o=outline[i],u=normals[i];
    if(u.x<-.55&&Math.abs(o.y)<d/2+2)continue;
    const count=3+(i%4);
    for(let j=0;j<count;j++){
      const along=(j-count/2)*1.03,phase=i*2.7+j*5.31;
      const r=.34+.29*(1+Math.sin(phase));
      const distance=2.12+.68*Math.cos(phase*.44);
      stone(o.x+distance*u.x+along*u.y,-o.y-distance*u.y+along*u.x,r,phase);
    }
  }
  // Rounded turning aprons close the old square asphalt cut ends.
  for(const sign of [-1,1]){
    for(const east of [false,true]){
      const x=east?w/2+4.2:sign*(w/2+12);
      const z=east?sign*(d/2+12):d/2+4.2;
      const base=pos.length/3;
      for(const [k,[radius,tint]] of ([[0,0x414849],[2.67,0x414849],[2.7,0xd3c6b3],[2.92,0xd3c6b3]] as const).entries()){
        const col=new THREE.Color(tint);
        for(let i=0;i<=16;i++){
          const a=(east?0:-Math.PI/2)+i*Math.PI/16;
          pos.push(x+sign*radius*Math.cos(a),-.16,z+sign*radius*Math.sin(a));
          colors.push(col.r,col.g,col.b);
          const p=base+k*17+i;
          if(k&&i){
            idx.push(p-18,p,p-1);
            if(k>1)idx.push(p-18,p-17,p);
          }
        }
      }
    }
  }
  const bank=new THREE.BufferGeometry();
  bank.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  bank.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  bank.setIndex(idx);
  group.add(new THREE.Mesh(bank,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})));
  return group;
}
