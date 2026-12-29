import * as THREE from "three";

export type Point = [number, number, number];
/** Scenic geometry sits beyond the shadow camera. Bake the same NE-facing highlights
 * and a little bounce into the vertices, leaving no extra shadow passes. */
export class Masonry {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  private color = new THREE.Color();

  face(tint: number, a: Point, b: Point, c: Point, d?: Point, foot = 1) {
    const start = this.positions.length / 3;
    const [u,v,w] = [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
    const [i,j,k] = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    const nx = v*k-w*j, ny = w*i-u*k, nz = u*j-v*i;
    const norm = Math.hypot(nx,ny,nz);
    if (!norm) return;
    const light = (.48*nx + .78*ny - .39*nz)/norm;
    const sun = .68 + .47*Math.max(light,0) + .1*ny/norm;
    const { r,g,b:blue } = this.color.setHex(tint);
    for (const p of d ? [a,b,c,d] : [a,b,c]) {
      const t = (p === a || p === b) ? foot : 1;
      this.positions.push(...p);
      this.colors.push(r*sun*t, g*(sun+.04)*t, blue*(sun+.1)*t);
    }
    this.indices.push(start, start+1, start+2);
    if (d) this.indices.push(start, start+2, start+3);
  }

  band(color:number, lower:Point[], upper:Point[], foot=1) {
    for(let i=0; i<lower.length; i++) {
      const j = (i+1)%lower.length;
      this.face(color, lower[i], lower[j], upper[j], upper[i], foot);
    }
  }

  box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number, foot=1) {
    const corners = (v:number): Point[] => [
      [x+w/2,v,z+d/2], [x+w/2,v,z-d/2], [x-w/2,v,z-d/2], [x-w/2,v,z+d/2],
    ];
    const top = corners(y+h);
    this.band(tint,corners(y),top,foot);
    this.face(tint,top[0],top[1],top[2],top[3]);
  }

  drum(x:number,y:number,z:number,r:number,h:number,tint:number,top=r,n=10) {
    const lower = ring(x,y,z,r,n), upper = ring(x,y+h,z,top,n);
    this.band(tint,lower,upper,.77);
    for (let i=1;i<n-1;i++) this.face(tint,upper[0],upper[i],upper[i+1]);
  }

  mesh() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute("color",new THREE.Float32BufferAttribute(this.colors,3));
    geometry.setIndex(this.indices);
    return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  }
}

export function ring(x:number,y:number,z:number,r:number,n:number): Point[] {
  return Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n;
    return [x+r*Math.sin(a),y,z+r*Math.cos(a)];
  });
}
