import * as THREE from "three";
import { indexScenicFaces } from "./scenicFaces.ts";

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const ivory = 0xfff1d4, stone = 0xd8bc94, wood = 0xaf6340, iron = 0x254556;
const teal = 0x167e86, coral = 0xef5442, gold = 0xffb52c;

/**
 * The western shore is an orientation landmark, outside the playable grid.
 * Coordinates are relative to the lip of the bank. Positive x points inland.
 * The walk and the jetty meet via ten stone steps. Neither is a staff route.
 * Keep models and contact washes in separate static draws, also on low tier.
 */
export function createLakefront(w: number, d: number): THREE.Group {
  const root = new THREE.Group();
  root.name = "aurelia-lungolago";
  root.position.set(-w / 2 - 23, -.32, 0);
  const end = d / 2 - 1.65;
  const walk = .105, pier = -1.49, water = -1.97;
  const vertices: number[] = [], paint: number[] = [], shade: number[] = [], rgba: number[] = [];
  const tint = new THREE.Color();

  function tri(a: Point, b: Point, c: Point, color: number) {
    vertices.push(...a, ...b, ...c);
    tint.setHex(color);
    for (let i = 0; i < 3; i++) paint.push(tint.r, tint.g, tint.b);
  }
  function quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    tri(a, b, c, color);
    tri(c, d, a, color);
  }
  function wall(low: Point[], high: Point[], color: number, stripe?: number) {
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      quad(low[i], low[j], high[j], high[i], stripe && i % 2 ? stripe : color);
    }
  }
  function cap(ring: Point[], color: number) {
    for (let i = 1; i < ring.length - 1; i++) tri(ring[0], ring[i], ring[i+1], color);
  }
  function rect(x: number, y: number, z: number, w: number, l: number): Point[] {
    return [[x-w/2,y,z+l/2], [x+w/2,y,z+l/2], [x+w/2,y,z-l/2], [x-w/2,y,z-l/2]];
  }
  function block(x: number, y: number, z: number, w: number, h: number, l: number, color: number) {
    const bottom = rect(x, y, z, w, l);
    const top = rect(x, y + h, z, w, l);
    wall(bottom, top, color);
    cap(top, color);

  }
  function ring(x: number, y: number, z: number, rx: number, rz: number, n = 8): Point[] {
    return Array.from({length: n}, (_, i) => [x + rx*sin(2*PI*i/n), y, z + rz*cos(2*PI*i/n)]);
  }
  function post(x: number, y: number, z: number, r: number, h: number, color: number, top = r) {
    const rim = ring(x, y + h, z, top, top);
    wall(ring(x, y, z, r, r), rim, color);
    cap(rim, color);
  }
  function wash(x: number, y: number, z: number, rx: number, rz: number, opacity: number) {
    const rim = ring(x, y, z, rx, rz, 12);
    for (let i = 0; i < rim.length; i++) {
      shade.push(x,y,z, ...rim[i], ...rim[(i+1) % rim.length]);
      for (const alpha of [opacity,0,0]) rgba.push(.012,.049,.048,alpha);
    }
  }

  // Travertine path with a narrow glazed tile border and stone parapet.
  block(1.86, -.055, 0, 3.72, walk+.055, 2*end, 0xe7d4b0);
  for (const x of [.48, 3.49]) cap(rect(x, walk+.008, 0, .13, 2*end), teal);
  for (let z = 1.5; z < end; z += 1.5) {
    for (const side of [-1,1]) cap(rect(1.98,walk+.007,z*side,2.88,.026), 0xb5987b);
  }
  for (const sign of [-1,1]) {
    const len = end - 1.36, mid = sign*(1.36 + len/2);
    block(.04,-.48,mid,.40,.96,len,stone);
    block(.04,.48,mid,.51,.10,len,ivory);
    for (let z = 1.6; z < end; z += 3) {
      block(.04,.09,z*sign,.56,.58,.42,0xcdb494);
      block(.04,.67,z*sign,.64,.10,.53,ivory);
    }
    for (const z of [sign*1.6, sign*(end-1)]) {
      const y = Math.abs(z) < 2 ? .77 : .58;
      post(.04,y,z,.082,1.43,iron,.055);
      post(.04,y+1.38,z,.18,.08,gold);
      post(.04,y+1.46,z,.13,.35,0xffe6a1,.21);
      post(.04,y+1.81,z,.28,.16,iron,.04);
    }
  }

  // Splayed masonry revetment. The face follows the bank but sits clear of
  // its grass bevel. Every other landing retains an open strip of sand.
  for(const side of [-1,1]){
    const lanes=Math.floor((end-1.42)/2.8);
    const width=(end-1.42)/lanes;
    const profile=[[-1.27,-1.93],[-1.13,-1.44],[-1.11,-1.36],[-.44,-.13],[-.32,-.05],[-.15,.03]];
    const vertex=(offset:number,n:number):Point=>[profile[n][0],profile[n][1],side*offset];
    for(let lane=0;lane<lanes;lane++){
      const left=1.42+lane*width,right=left+width;
      for(let j=1;j<profile.length;j++){
        const a=side>0?left:right,b=side>0?right:left;
        const tint=[0,0x806455,stone,lane%2?0xdcbf9f:0xd9b492,ivory,stone][j];
        quad(vertex(a,j-1),vertex(b,j-1),vertex(b,j),vertex(a,j),tint);
      }
      // Inlaid glazed diamonds follow the rake of the retaining wall.
      const tile=(r:number,h:number,lift:number):Point=>[
        -1.11+.67*h-lift,-1.36+1.23*h,side*(left+right)*.5+r];
      const lozenge=(r:number,h:number,t:number,color:number)=>
        quad(tile(-r,.5,t),tile(0,.5-h,t),tile(r,.5,t),tile(0,.5+h,t),color);
      lozenge(.79,.37,.012,ivory);
      lozenge(.6,.27,.024,lane%2?teal:0x52667c);
      lozenge(.21,.105,.038,0xffcf70);
      if(lane===0||lane===lanes-1||lane%4===2){
        for(let i=0;i<4;i++){
          const a=cos(lane*13.4+i*3.48+side),b=sin(4.24*i+lane*6.79+side);
          const x=-1.87-.34*b, z=side*(left+width*(.145+.235*i));
          const h=-1.48+.23*a-.27*b;
          const base=ring(x,-2.14,z,.76+.19*a,.75+.17*b,6);
          const rim=ring(x+.12,h,z+.1*a,.46+.1*a,.45+.12*b,6);
          rim.forEach((v,j)=>v[1]+=.14*cos(j+lane*1.2));
          wall(base,rim,0xa5856a,0xb49278);
          cap(rim,i===1?0xe2c9a8:0xc2aa92);
        }
      }
    }
    const cut=(z:number,flip:boolean)=>{
      const inside:Point=[0,-1.92,side*z];
      for(let j=1;j<profile.length;j++)tri(inside,vertex(z,flip?j:j-1),vertex(z,flip?j-1:j),0xba8867);
    };
    cut(1.42,side>0);
    cut(end,side<0);

    // Compact stepped travertine end-curb + coastal limestone boulders nestling the quay into the sandy cove.
    // Every vertex stays at x >= -2.40 so lakeReflections.ts (x <= -2.6 filter) adds zero mirror triangles.
    block(1.86,-.055,side*(end+.16),3.72,walk+.01,.32,stone);
    block(.22,.02,side*(end+.28),.44,.46,.56,stone);
    block(.22,.48,side*(end+.28),.52,.09,.64,ivory);
    // Stratified headland boulders rising cleanly beside the seaward corner + lower waterline rocks.
    const boulders:readonly [number,number,number,number,number,number][]=[
      [-.82,end+.55,.68,.62,.32,.14],
      [-.05,end+.96,.58,.52,.16,.10],
      [-1.38,end+1.05,.56,.52,.06,.12],
      [-1.82,end+.62,.48,.46,-.78,.10],
      [-1.12,end+1.66,.52,.48,-1.18,.08],
      [-1.78,end+1.52,.44,.40,-1.42,.08],
    ];
    for(let b=0;b<boulders.length;b++){
      const [bx,dz,rx,rz,topY,tilt]=boulders[b];
      const bz=side*dz;
      const base=ring(bx,-2.14,bz,rx*1.12,rz*1.12,6);
      const rim=ring(bx+.08,topY,bz+.06*side,rx*.70,rz*.68,6);
      rim.forEach((v,j)=>v[1]+=tilt*cos(j*1.7+b+side));
      wall(base,rim,b%2?0xa4856a:0xb19376,0xbe9f82);
      cap(rim,b<2?0xe0c8a8:0xc5ae94);
    }
  }

  // Descend from the embankment onto the timber landing.
  for (let i = 0; i < 10; i++) {
    const y = walk - (i+1)*(walk-pier)/10;
    const x = -.19 - i*.38;
    block(x,-1.92,0,.38,y+1.86,2.68,stone);
    block(x,y-.06,0,.38,.06,2.77,ivory);
    cap(rect(x-.164,y+.006,0,.044,2.23),0xc19d74);
    for (const z of [-1.24,1.24]) block(x,y,z,.38,.24,.25,0xc09d76);
  }
  function deck(x: number, z: number, width: number, length: number, across: boolean) {
    block(x,pier-.27,z,width,.18,length,0x754338);
    const n = Math.round((across ? length : width)/.45);
    for (let i = 0; i < n; i++) {
      const shift = (i+.5)/n-.5;
      block(x+(across ? 0 : width*shift),pier-.09,z+(across ? length*shift : 0),
        across ? width : width/n-.019,.09,across ? length/n-.019 : length,
        [0xe19a59,0xd18c52,0xe1a46c,0xd68d55][i%4]);
    }
  }
  deck(-6.25,0,4.90,2.20,false);
  deck(-9.45,0,1.50,9.20,true);
  for (const sign of [-1,1]) {
    for (const [x,off] of [[-4.1,1.05],[-6.3,1.05],[-8.75,4.44],[-10.15,4.44],[-10.15,.85]]) {
      const z = off*sign;
      post(x,water-.11,z,.13,1.04,0x824331);
      post(x,pier+.10,z,.135,.17,ivory);
      post(x,pier+.45,z,.15,.08,coral);
      wash(x,water+.034,z,.44,.49,.52);
    }
    wash(-6.25,water+.03,sign*.67,3.54,1.04,.55);
    wash(-9.43,water+.03,sign*2,1.48,3.69,.55);
  }

  // Moor two open sailboats alongside the landing. The third is offshore.
  function sailboat(x: number, z: number, heading: number, size: number, livery: number) {
    const point = (u: number, h: number, v: number): Point => [
      x + size*(u*cos(heading)+v*sin(heading)), water + size*h,
      z + size*(v*cos(heading)-u*sin(heading))
    ];
    const hull = (h: number, s: number) =>
      [[0,2.08],[.52,1.27],[.73,.34],[.71,-.61],[.51,-1.60],[-.51,-1.60],
       [-.71,-.61],[-.73,.34],[-.52,1.27]].map(([u,v]) => point(u*s,h,v*s));
    const bilge = hull(-.09,.79), rail = hull(.32,1), lip = hull(.43,1.02);
    wall(bilge,rail,livery);
    wall(rail,lip,ivory);
    cap(lip,0xf6c385);
    cap(hull(.44,.80),0x6d4332);
    for (const v of [-1,-.38,.35,.95]) {
      const r = Math.abs(v) > .9 ? .46 : .60;
      quad(point(-r,.46,v+.11),point(r,.46,v+.11),point(r,.46,v-.11),point(-r,.46,v-.11),ivory);
    }
    post(x,water+.40*size,z,.043*size,3.65*size,wood,.03*size);
    // Camber and a diagonal boom keep a silhouette when seen end-on.
    for (const side of [-1,1]) {
      const sail = (t: number, u: number) => point(
        (.30*side*u + .24*sin(PI*u))*(1-t), .78+t*(side>0?2.54:3.01),
        side*(.067 + 1.52*u*(1-t)));
      let lower = 0;
      for (const upper of [.10,.37,.58,.995]) {
        const color = upper===.10 || (side<0 ? upper===.995 : upper===.58) ? livery : ivory;
        for (let j = 0; j < 3; j++) {
          const a = sail(lower,j/3), b = sail(lower,(j+1)/3);
          const c = sail(upper,(j+1)/3), e = sail(upper,j/3);
          quad(a,b,c,e,color);
          quad(e,c,b,a,color);
        }
        lower = upper;
      }
    }
    const a=point(0,4,0), b=point(.17,3.87,-.68), c=point(0,3.74,0);
    tri(a,b,c,coral);
    tri(c,b,a,coral);
    for (const v of [-.7,.67]) {
      const [u,,t] = point(-.15,0,v);
      wash(u-.13,water+.04,t+.13,1.24*size,1.27*size,.71);
    }
    for (const s of [-1,1]) {
      for (const v of [-.93,.74]) {
        const p = (u:number, dz:number) => point(s*u,.042/size,v+dz);
        const a=p(.88,-.54),b=p(.98,0),c=p(.88,.54),e=p(.90,0);
        if(s>0) quad(a,e,c,b,0xb6ebe0);
        else quad(a,b,c,e,0xb6ebe0);
      }
    }
  }
  sailboat(-6.46, 2.67, -1.42, 1, coral);
  sailboat(-6.38, -2.55, 1.67, .91, 0x1571b5);
  sailboat(-9.97, -.62*end, -.55, 1.06, gold);

  // A low boathouse behind the promenade, with a glazed ticket window and
  // a lifebuoy on the board gable. The west awning stops before the walk.
  const booth = 4.68;
  block(booth,0,0,2.38,.26,3.54,stone);
  block(booth,.26,0,2.29,1.98,3.42,teal);
  for(const x of [booth-1.11,booth+1.11]){
    const out=Math.sign(x-booth);
    block(x,.88,0,.16,1.13,2.74,ivory);
    block(x+.068*out,.95,0,.095,.99,2.55,iron);
    block(x+.093*out,1.025,0,.074,.79,2.44,0x68afbe);
    for(const z of [-.42,.42])block(x+.13*out,1,z,.05,.86,.06,iron);
    block(x+.17*out,.86,0,.41,.13,2.98,wood);
    for(const z of [-1.64,1.64])block(x,.24,z,.19,2.04,.15,ivory);
    const eave=booth+out*1.52;
    const roof=(s:number,z:number,dy=0):Point=>[booth+(eave-booth)*s,3.04-.76*s+dy,z];
    for(let i=0;i<4;i++){
      const lo=i/4,hi=lo+.25;
      quad(roof(lo,out*1.95),roof(hi,out*1.95),roof(hi,-out*1.95),roof(lo,-out*1.95),i%2?0xc74e35:0xda6242);
    }
    block(eave,2.18,0,.105,.1,3.92,ivory);
    tri([booth-1.28*out,2.23,1.71*out],[booth+1.28*out,2.23,1.71*out],[booth,3.02,1.71*out],0x27727b);
    const lip=[roof(0,out*1.96,-.13),roof(1,out*1.96,-.13),roof(1,out*1.96),roof(0,out*1.96)] as const;
    quad(...lip,ivory);
    const other=lip.map(([x,y,z]):Point=>[2*booth-x,y,z]);
    quad(other[1],other[0],other[3],other[2],ivory);
    const hoop=(i:number,r:number):Point=>[booth+out*r*sin(PI*i/8),1.31+r*cos(PI*i/8),out*1.74];
    for(let i=0;i<16;i++){
      quad(hoop(i,.35),hoop(i+1,.35),hoop(i+1,.59),hoop(i,.59),i%4<2?coral:ivory);
    }
    for(let n=0;n<9;n++){
      const z=out*((n/9-.5)*3.2);
      const canopy=(v:number,dx:number):Point=>[x+out*dx,2.14-dx*.29,z+out*v];
      const paint=n%2?ivory:0x137ba5;
      quad(canopy(3.2/9,.1),canopy(3.2/9,.87),canopy(0,.87),canopy(0,.1),paint);
    }
  }
  block(booth,3,0,.16,.13,4.03,0xffa064);
  wash(booth-.42,walk+.017,.35,2.2,2.71,.71);
  wash(booth+.32,.028,.33,2.54,2.84,.46);

  // Local compass rose marks the boarding point even when the ferry is away.
  const rose=(i:number,r:number,y:number):Point=>[1.9+r*sin(i*PI/8),walk+y,r*cos(i*PI/8)];
  cap(ring(1.9,walk+.012,0,1.16,1.16,16),teal);
  cap(ring(1.9,walk+.017,0,1.055,1.055,16),ivory);
  for(let i=0;i<16;i+=2){
    const c:Point=[1.9,walk+.023,0],tip=rose(i,i%4?.63:.99,.023);
    tri(c,tip,rose(i+1,.31,.023),teal);
    tri(c,rose(i-1,.31,.023),tip,i%4?0x368593:coral);
  }
  cap(ring(1.9,walk+.026,0,.16,.16,8),gold);

  function bench(z: number) {
    for (const t of [-.53,.53]) {
      block(3.13,walk,z+t,.41,.42,.085,iron);
      block(3.31,walk,z+t,.08,.90,.085,iron);
    }
    for (let i=0; i<3; i++) block(2.94+.16*i,walk+.42,z,.14,.08,1.55,wood);
    for (let i=0; i<2; i++) block(3.26,walk+.61+.17*i,z,.085,.14,1.55,wood);
    wash(3.04,walk+.015,z,.79,1.25,.69);
  }

  // Sculpted Tuscan cypresses, olive trees, lush Mediterranean borders and striped parasols.
  function blossom(cx: number, cy: number, cz: number, r: number, color: number) {
    const base = ring(cx, cy - .16*r, cz, r*.85, r*.85, 4);
    const top = ring(cx, cy + .55*r, cz, r*.42, r*.42, 4);
    wall(base, top, color);
    cap(top, color);
  }
  function puff(cx: number, cy: number, cz: number, r: number, dark: number, lit: number, seed: number) {
    const n = 5, rot = seed * .7;
    const at = (yy: number, rad: number): Point[] =>
      Array.from({length: n}, (_, i) => {
        const a = 2*PI*i/n + rot;
        const wob = 1 + .12*sin(i*2.3 + seed);
        return [cx + rad*wob*sin(a), yy, cz + rad*wob*cos(a)];
      });
    const lo = at(cy - .18*r, r*.88), top = at(cy + .46*r, r*.52);
    wall(lo, top, dark);
    cap(top, lit);
  }
  function olivePuff(cx: number, cy: number, cz: number, r: number, dark: number, lit: number, seed: number) {
    const n = 5, rot = seed * .7;
    const at = (yy: number, rad: number): Point[] =>
      Array.from({length: n}, (_, i) => {
        const a = 2*PI*i/n + rot;
        const wob = 1 + .12*sin(i*2.3 + seed);
        return [cx + rad*wob*sin(a), yy, cz + rad*wob*cos(a)];
      });
    const lo = at(cy - .26*r, r*.74), mid = at(cy + .10*r, r), top = at(cy + .48*r, r*.48);
    wall(lo, mid, dark);
    wall(mid, top, lit);
    cap(top, lit);
  }
  function sculptedCypress(x: number, z: number, height: number, seed: number) {
    const bend = .14*sin(seed*2.1), bendZ = .08*cos(seed*1.7);
    const tLow = ring(x, -.02, z, .11, .11, 5), tHi = ring(x, .72, z, .08, .08, 5);
    wall(tLow, tHi, 0x6e4733);
    const tier = (t: number, r: number): Point[] => {
      const sway = t*t;
      const cx = x + bend*sway, cz = z + bendZ*sway, yy = t*height;
      return Array.from({length: 6}, (_, i) => {
        const a = i*PI/3 + seed*.8 + t*1.1;
        const flute = 1 + .12*cos(i*2 + seed);
        return [cx + r*flute*sin(a), yy, cz + r*flute*cos(a)];
      });
    };
    let rim = tier(.13, .20);
    for (const [t, r, color] of [[.25, .34, 0x1c5947], [.52, .37, 0x2f7553], [.77, .23, 0x4b935d], [.97, .05, 0x70ad66]] as const) {
      const next = tier(t, r);
      wall(rim, next, color);
      rim = next;
    }
    cap(rim, 0x7ab46a);
    wash(x, .016, z, .52, .60, .54);
    wash(x - .42, .016, z + .38, 1.08, 1.40, .58);
  }
  function medOlive(x: number, z: number, scale: number, seed: number) {
    const leanX = .08*scale*sin(seed*1.5), leanZ = .06*scale*cos(seed*1.1);
    const low = ring(x, -.02, z, .12*scale, .12*scale, 5);
    const hi = ring(x + leanX, .88*scale, z + leanZ, .085*scale, .085*scale, 5);
    wall(low, hi, 0x744f38);
    const cx = x + leanX, cz = z + leanZ, cy = 1.00*scale;
    const lobes: readonly [number, number, number, number, number, number][] = [
      [-.24, .02, .15, .41, 0x3b764d, 0x5b9657],
      [.25, .08, .08, .38, 0x3b764d, 0x649f5c],
      [.01, .05, -.24, .39, 0x336846, 0x538d53],
      [.02, .36, .02, .43, 0x4c8551, 0x87b86a],
    ];
    for (let i = 0; i < lobes.length; i++) {
      const [dx, dy, dz, r, dark, lit] = lobes[i];
      const ca = cos(seed), sa = sin(seed);
      olivePuff(cx + (dx*ca - dz*sa)*scale, cy + dy*scale, cz + (dx*sa + dz*ca)*scale, r*scale, dark, lit, seed + i*1.9);
    }
    wash(x - .28, .016, z + .22, 1.18*scale, 1.12*scale, .56);
  }
  function medPlanter(z: number, color: number, seed: number) {
    const x = 4.46, len = 1.98 + .26*sin(seed);
    block(x, 0, z, 1.12, .22, len, stone);
    block(x, .22, z, 1.20, .08, len + .08, ivory);
    // Overlapping rounded foliage mounds instead of a single flat slab.
    puff(x - .12, .46, z - .52, .40, 0x347552, 0x5f9954, seed + .2);
    puff(x + .06, .50, z, .45, 0x3b7c54, 0x73a852, seed + 1.1);
    puff(x - .08, .44, z + .54, .38, 0x2f6d4d, 0x599252, seed + 2.3);
    // Clustered blossom tufts nestled inside the greenery.
    for (let i = 0; i < 4; i++) {
      const u = x + .24*sin(2.4*i + seed), v = z - .56 + .38*i;
      blossom(u, .68 + .06*sin(seed + i), v, .15, i%3 ? color : ivory);
    }
    wash(x, .018, z, .96, len*.82, .52);
  }
  for (const sign of [-1, 1]) {
    const n = Math.max(2, Math.floor((end - 1)/5.5));
    for (let i = 0; i < n; i++) {
      const z = sign*(3.46 + i*(end - 7.5)/(n - 1));
      const seed = i*1.7 + (sign > 0 ? .5 : 2.8);
      bench(z);
      // Break the metronomic 1-cypress-per-bench march with olives and varied cypress pairs.
      if (i % 3 === 1) {
        medOlive(4.94, z + sign*.22, 1.08 + (i%2)*.08, seed);
      } else {
        sculptedCypress(4.86 + .16*sin(seed), z + sign*.18*cos(seed), 3.40 + .45*((i + (sign > 0 ? 1 : 0))%3), seed);
        if (i === 0 && sign > 0) sculptedCypress(5.42, z + 1.05, 2.85, seed + 1.9);
      }
      if (i > 0) medPlanter(sign*(Math.abs(z) - 2.36), i%2 ? coral : gold, seed + .7);
    }
    const z=sign*(end-1.36), x=4.24;
    post(x,0,z,.17,2.23,wood,.063);
    post(x,.77,z,.68,.11,ivory);
    const rim=ring(x,2.04,z,1.43,1.43,12);
    const color=sign>0 ? coral : teal;
    wall(ring(x,1.89,z,1.42,1.42,12),rim,color,ivory);
    wall(rim,ring(x,2.54,z,.14,.14,12),color,ivory);
    post(x,2.49,z,.14,.16,gold);
    for (const t of [-1,1]) {
      post(x,.01,z+t*.91,.15,.42,iron,.10);
      post(x,.43,z+t*.91,.32,.11,color);
    }
    wash(x,.016,z,1.52,1.57,.54);
    wash(3.08,walk+.016,z,.64,1.32,.37);
  }

  const model = new THREE.BufferGeometry();
  model.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  model.setAttribute("color",new THREE.Float32BufferAttribute(paint,3));
  model.computeVertexNormals();
  indexScenicFaces(model);
  const objects = new THREE.Mesh(model,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84}));
  objects.name = "aurelia-imbarcadero";
  const contacts = new THREE.BufferGeometry();
  contacts.setAttribute("position",new THREE.Float32BufferAttribute(shade,3));
  contacts.setAttribute("color",new THREE.Float32BufferAttribute(rgba,4));
  indexScenicFaces(contacts);
  const shadows = new THREE.Mesh(contacts,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,toneMapped:false
  }));
  shadows.name = "aurelia-lungolago-ombre";
  root.add(objects,shadows);
  return root;
}
