import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// CPU templates only. Keep the face normals of sharp boxes and the rounded
// corners of the original one-segment bevel. No wall finish uses a UV map.
function template(source: THREE.BufferGeometry) {
  source.deleteAttribute("uv");
  const indexed = mergeVertices(source);
  const position = indexed.getAttribute("position");
  const normal = indexed.getAttribute("normal");
  const vertices = Array.from({ length: position.count }, (_, i) => ({
    sx: Math.sign(position.getX(i)), sy: Math.sign(position.getY(i)), sz: Math.sign(position.getZ(i)),
    nx: normal.getX(i), ny: normal.getY(i), nz: normal.getZ(i),
  }));
  return { vertices, indices: indexed.getIndex()!.array };
}

const flat = template(new THREE.BoxGeometry());
const rounded = template(new RoundedBoxGeometry(1, 1, 1, 1, .1));

type WallInsert={xyz:number[];index:number[];colors:THREE.Color[];normals:THREE.Vector3[]};

/** Blender splits the vertices at each hard edge. Keep shared vertices inside
 * each coplanar face, with one normal and finish per vertex. */
export function prepareInsert(data:{xyz:number[];index:number[];paint:number[];palette:string[]}):WallInsert{
  const {xyz,index,paint,palette}=data;
  const colors:THREE.Color[]=[],normals:THREE.Vector3[]=[];
  const surface=palette.map(hex=>new THREE.Color("#"+hex));
  const point=(i:number)=>new THREE.Vector3().fromArray(xyz,index[i]!*3);
  for(let i=0;i<index.length;i+=3){
    const normal=THREE.Triangle.getNormal(point(i),point(i+1),point(i+2),new THREE.Vector3());
    for(let j=0;j<3;j++){
      const v=index[i+j]!;
      colors[v]=surface[paint[i/3]!]!;
      normals[v]=normal;
    }
  }
  return {xyz,index,colors,normals};
}
type Finish = { color: THREE.Color; roughness: number };
export function wallFinish(color: THREE.ColorRepresentation, roughness = .78): Finish {
  return { color: new THREE.Color(color), roughness };
}

// Shade lower panels while preserving the upper paint and door signals. Use local height so a
// cutaway or a change of viewing angle never changes the baked tint.
function panelLight(height:number){
  return 1-.34*(1-THREE.MathUtils.smoothstep(height,-.20,1.28));
}

// Use signed normalized shorts for panels whose normals stay unit length
// after packing. Curved profiles can require the original float precision.
function wallNormals(source:number[]){
  const packed=new Int16Array(source.length);
  for(let i=0;i<source.length;i+=3){
    const x=Math.round(source[i]!*32767),y=Math.round(source[i+1]!*32767),z=Math.round(source[i+2]!*32767);
    const residual=x*x+y*y+z*z-32767**2;
    const tolerance=1.95e-5*32767**2;
    packed[i]=x;packed[i+1]=y;packed[i+2]=z;
    if(Math.abs(residual)>tolerance){
      // A compressed bevel can land halfway between two quantisation steps.
      // Try its next closest unit vector before promoting the entire panel.
      let best=Math.abs(residual),axis=-1,adjustment=0;
      for(let j=i;j<i+3;j++){
        const component=packed[j]!;
        if(!component)continue;
        const delta=-Math.sign(residual)*Math.sign(component);
        if(Math.abs(component+delta)>32767)continue;
        const error=Math.abs(residual+2*delta*component+1);
        if(error<best){best=error;axis=j;adjustment=delta;}
      }
      if(axis===-1||best>tolerance)return new THREE.Float32BufferAttribute(source,3);
      packed[axis]+=adjustment;
    }
  }
  return new THREE.BufferAttribute(packed,3,true);
}

// A wall is the smallest independently hidden unit. Upper and lower groups
// share materials but own separate indexed geometry and raycast bounds.
export function wallBuilder() {
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  type Bucket = { positions: number[]; normals: number[]; colors: number[]; indices: number[] };
  const pending = new Map<THREE.Group, Map<number, Bucket>>();

  function bucketFor(parent:THREE.Group,roughness:number){
    let groups = pending.get(parent);
    if (!groups) pending.set(parent, groups = new Map());
    let bucket = groups.get(roughness);
    if (!bucket) groups.set(roughness, bucket = { positions: [], normals: [], colors: [], indices: [] });
    return bucket;
  }

  // Baked faces join the same independently hidden material bucket as trim.
  function insert(parent:THREE.Group,roughness:number,model:WallInsert,x:number,y:number,width:number,z=0,face=1){
    const bucket=bucketFor(parent,roughness);
    const start=bucket.positions.length/3,normal=new THREE.Vector3();
    for(let i=0;i<model.xyz.length;i+=3){
      const tint=model.colors[i/3]!;
      bucket.positions.push(x+model.xyz[i]!*width/1000,y+model.xyz[i+1]!/1000,z+face*model.xyz[i+2]!/1000);
      // Inverse transpose of the local X-only stretch.
      normal.copy(model.normals[i/3]!);
      normal.x/=width;
      normal.z*=face;
      normal.normalize();
      bucket.normals.push(normal.x,normal.y,normal.z);
      const value=panelLight(y+model.xyz[i+1]!/1000);
      bucket.colors.push(tint.r*value,tint.g*value,tint.b*value);
    }
    for(let i=0;i<model.index.length;i+=3){
      const a=model.index[i]!,b=model.index[i+1]!,c=model.index[i+2]!;
      bucket.indices.push(start+a,start+(face>0?b:c),start+(face>0?c:b));
    }
  }

  function box(parent: THREE.Group, w: number, h: number, d: number,
    x: number, y: number, z: number, finish: Finish, bevel = .014) {
    if (Math.min(w,h,d) <= 1e-6) return;
    const bucket = bucketFor(parent,finish.roughness);
    const radius = Math.min(bevel, w*.18, h*.18, d*.18);
    const shape = radius > 0 ? rounded : flat;
    const start = bucket.positions.length / 3;
    const { r, g, b } = finish.color;
    for (const v of shape.vertices) {
      // Offset the corner centres, then add a circular bevel of constant
      // radius. Scaling a unit rounded box would stretch narrow profiles.
      const vy = y + (h/2-radius)*v.sy + radius*v.ny;
      const ao = panelLight(vy);
      bucket.positions.push(
        x + (w/2-radius)*v.sx + radius*v.nx,
        vy,
        z + (d/2-radius)*v.sz + radius*v.nz,
      );
      bucket.normals.push(v.nx, v.ny, v.nz);
      bucket.colors.push(r * ao, g * ao, b * ao);
    }
    for (const index of shape.indices) bucket.indices.push(start + index);
  }

  // A printed motif has no rear or edge faces. Its host already supplies them.
  function inlay(parent:THREE.Group,w:number,h:number,x:number,y:number,d:number,side:number,finish:Finish){
    const b=bucketFor(parent,finish.roughness),start=b.positions.length/3;
    const {r,g,b:blue}=finish.color;
    for(const dx of [-w/2,w/2])for(const dy of [-h/2,h/2]){
      b.positions.push(x+side*dx,y+dy,side*d);
      b.normals.push(0,0,side);
      const ao=panelLight(y+dy);
      b.colors.push(ao*r,ao*g,ao*blue);
    }
    b.indices.push(start,start+2,start+1,start+2,start+3,start+1);
  }

  // Flush enamel strips on the exposed X end of a pilaster. The four
  // hidden sides and rear face of a box would always be inside the wall.
  function endInlay(parent:THREE.Group,x:number,y:number,d:number,h:number,side:number,finish:Finish){
    const b=bucketFor(parent,finish.roughness),start=b.positions.length/3;
    const {r,g,b:blue}=finish.color;
    for(const dy of [-h/2,h/2])for(const dz of [-d/2,d/2]){
      b.positions.push(x,y+dy,dz*side);
      b.normals.push(side,0,0);
      const ao=panelLight(y+dy);
      b.colors.push(ao*r,ao*g,ao*blue);
    }
    b.indices.push(start,start+2,start+1,start+2,start+3,start+1);
  }

  // A continuous bevel along the run, with solid end returns. A round
  // box would tessellate the concealed underside and all eight corners.
  function rail(parent:THREE.Group,w:number,c:number,bottom:number,top:number,r:number,finish:Finish){
    const bucket=bucketFor(parent,finish.roughness),left=c-w/2,right=c+w/2;
    const lip=top-(top-bottom)*.37;
    const ring=[[bottom,-r],[bottom,r],[lip,r],[top,r*.72],[top,-r*.72],[lip,-r]] as const;
    function put(x:number,i:number,nx:number,ny:number,nz:number){
      const [y,z]=ring[i]!,ao=panelLight(y),{r,g,b}=finish.color;
      bucket.positions.push(x,y,z);
      bucket.normals.push(nx,ny,nz);
      bucket.colors.push(ao*r,ao*g,ao*b);
    }
    for(let i=0;i<ring.length;i++){
      const end=(i+1)%ring.length,base=bucket.positions.length/3;
      const dy=ring[end]![0]-ring[i]![0],dz=ring[end]![1]-ring[i]![1];
      const len=Math.hypot(dy,dz);
      for(const k of [i,end]){
        put(left,k,0,-dz/len,dy/len);
        put(right,k,0,-dz/len,dy/len);
      }
      bucket.indices.push(base,base+1,base+2,base+1,base+3,base+2);
    }
    for(const side of [-1,1]){
      const base=bucket.positions.length/3;
      for(let i=0;i<ring.length;i++)put(side===1?right:left,i,side,0,0);
      for(let i=1;i<ring.length-1;i++)bucket.indices.push(base,base+i+(side>0?1:0),base+i+(side<0?1:0));
    }
  }

  // Flat enamel on the top of a sill or cornice. Offsetting the two edges
  // along X gives a slanted tab with no back faces inside the moulding.
  function topInlay(parent:THREE.Group,x:number,y:number,z:number,w:number,d:number,skew:number,finish:Finish){
    const b=bucketFor(parent,finish.roughness),start=b.positions.length/3;
    const {r,g,b:blue}=finish.color,ao=panelLight(y);
    for(const side of [-1,1])for(const end of [-1,1]){
      b.positions.push(x+(end*w+side*skew)/2,y,z+side*d/2);
      b.normals.push(0,1,0);
      b.colors.push(ao*r,ao*g,ao*blue);
    }
    b.indices.push(start,start+2,start+1,start+2,start+3,start+1);
  }

  function flush(shell?:{inside:number;halfDepth:number}) {
    for (const [parent, groups] of pending) {
      for (const [roughness, data] of groups) {
        let mat = materials.get(roughness);
        if (!mat) {
          const metalness = roughness <= .25 ? .08 : roughness <= .62 ? .10 : 0;
          mat = new THREE.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
          materials.set(roughness, mat);
        }
        // Neighbours share a property line. The outer halves of the ribs,
        // jambs and reliefs reached up to .198 past the centre of a .16 wall.
        // Map depth smoothly into its own half, retaining the order of every
        // glass and enamel layer. Flat clipping would cause flickering faces.
        // Interior faces stay exactly where the decor planner expects them.
        if(shell){
          const limit=shell.halfDepth-.001;
          const p=data.positions,n=data.normals;
          for(let i=2;i<p.length;i+=3)if(shell.inside*p[i]!<0){
            const scale=1/Math.sqrt(1+(p[i]!/limit)**2);
            p[i]*=scale;
            if(n[i]!==0&&Math.abs(n[i]!)!==1){
              // Inverse derivative of the depth mapping on bevel normals.
              n[i]/=scale**3;
              const len=Math.hypot(n[i-2]!,n[i-1]!,n[i]!);
              n[i-2]/=len;n[i-1]/=len;n[i]/=len;
            }
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute("normal", wallNormals(data.normals));
        // All finishes are opaque linear RGB in [0,1]. Normalised 16-bit
        // samples preserve dark paints while halving colour attribute storage.
        const colors=Uint16Array.from(data.colors,component=>Math.round(THREE.MathUtils.clamp(component,0,1)*65535));
        geometry.setAttribute("color",new THREE.BufferAttribute(colors,3,true));
        geometry.setIndex(data.indices);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.name = "envelope-" + parent.name + "-batch";
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
      }
    }
    pending.clear();
  }
  return { box, insert, rail, endInlay, inlay, topInlay, flush };
}
