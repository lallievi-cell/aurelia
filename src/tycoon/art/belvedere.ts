import * as THREE from "three";
import { indexScenicFaces } from "./scenicFaces.ts";

type Point = [number, number, number];
const { PI, sin, cos } = Math;
const marble = 0xfff0ce, sandstone = 0xd7b790, iron = 0x284a53;
const lagoon = 0x137c85, coral = 0xe94e3d, saffron = 0xffb629;

/** Static landmark between the two road ends. All offsets are measured
 * from the south-east corner of the grid. The two entrances start just
 * past the outer curbs and never participate in picking or pathfinding. */
export function createBelvedere(w: number, d: number): THREE.Group {
  const root = new THREE.Group();
  root.name = "aurelia-belvedere";
  root.position.set(w / 2, -.132, d / 2);
  const position: number[] = [], color: number[] = [], shade: number[] = [], alpha: number[] = [];
  const paint = new THREE.Color();

  function face(a: Point, b: Point, c: Point, tint: number) {
    position.push(...a, ...b, ...c);
    paint.setHex(tint);
    for (let i=0; i<3; i++) color.push(paint.r, paint.g, paint.b);
  }
  function sides(low: Point[], high: Point[], tint: number, stripe = tint) {
    for (let i=0; i<low.length; i++) {
      const j = (i+1) % low.length, fill = i%2 ? stripe : tint;
      face(low[i], low[j], high[j], fill);
      face(high[j], high[i], low[i], fill);
    }
  }
  function cap(rim: Point[], tint: number) {
    for (let i=2; i<rim.length; i++) face(rim[0], rim[i-1], rim[i], tint);
  }
  function circle(x: number, y: number, z: number, r: number, n = 8): Point[] {
    return Array.from({length:n}, (_,i) => [x + r*sin(i*2*PI/n), y, z + r*cos(i*2*PI/n)]);
  }
  function drum(x: number, y: number, z: number, r: number, h: number, tint: number, top = r, n = 8) {
    const rim = circle(x,y+h,z,top,n);
    sides(circle(x,y,z,r,n), rim, tint);
    cap(rim, tint);
  }
  function block(x: number, y: number, z: number, a: number, h: number, b: number, tint: number) {
    const rect = (v: number): Point[] => [
      [x-a/2,v,z+b/2],[x+a/2,v,z+b/2],[x+a/2,v,z-b/2],[x-a/2,v,z-b/2]
    ];
    sides(rect(y), rect(y+h), tint);
    cap(rect(y+h), tint);
  }
  function shadow(x: number, z: number, a: number, b: number, strength: number) {
    const rim = circle(x,.028,z,1,16).map(([u,y,v]) => [x+(u-x)*a,y,z+(v-z)*b]);
    for (let i=0; i<rim.length; i++) {
      shade.push(x,.028,z, ...rim[i], ...rim[(i+1)%rim.length]);
      for (const k of [strength,0,0]) alpha.push(.015,.043,.07,k);
    }
  }

  // Chamfer the terrace towards the lake. Two borders in glazed stone
  // echo the coloured tile inlay of the promenade on the opposite shore.
  function terrace(y: number, inset: number): Point[] {
    const a=8.94+inset, b=16.65-inset, c=14.85-.4*inset;
    return [[a,y,b],[c,y,b],[b,y,c],[b,y,a],[a,y,a]];
  }
  sides(terrace(-.21,0), terrace(0,0), sandstone);
  cap(terrace(0,0), marble);
  cap(terrace(.007,.15), lagoon);
  cap(terrace(.014,.24), 0xead1aa);
  // Wide diagonal travertine promenade connecting the SE Belvedere roundabout
  // outer curb directly to the inner corner of the terrace, framed by two low bollards.
  const dQuad=(s0:number,s1:number,hw:number,y:number,h:number,tint:number,lat=0)=>{
    const inv=Math.SQRT1_2, px=-inv, pz=inv;
    const a=lat-hw, b=lat+hw;
    const bot:Point[]=[
      [s0+px*b,y,s0+pz*b],[s1+px*b,y,s1+pz*b],[s1+px*a,y,s1+pz*a],[s0+px*a,y,s0+pz*a]
    ];
    const top:Point[]=bot.map(([u,v,t]):Point=>[u,v+h,t]);
    sides(bot,top,tint);
    cap(top,tint);
  };
  dQuad(8.24,9.90,1.36,-.195,.197,sandstone);
  dQuad(8.26,9.86,1.18,-.195,.202,marble);
  for(const s of [8.62,9.02,9.42])dQuad(s,s+.06,1.18,.006,.008,sandstone);
  for(const side of [-1,1]){
    dQuad(8.42,9.66,.09,.006,.010,lagoon,side*1.12);
    const off=side*1.12*Math.SQRT1_2;
    const bx=8.92-off, bz=8.92+off;
    drum(bx,-.02,bz,.16,.50,iron,.13,8);
    drum(bx,.48,bz,.18,.09,saffron,.15,8);
  }

  // Two fountain tiers, a fluted stem and eight curved jets. The four
  // faces of each jet follow its local tangent throughout the arc.
  const fountain = (r: number, y: number, h: number, tint: number, top = r) =>
    drum(12,y,12,r,h,tint,top,20);
  shadow(11.62,12.27,2.52,2.44,.78);
  fountain(1.81,.015,.10,0xc79973);
  fountain(1.74,.115,.07,marble);
  fountain(1.46,.185,.33,lagoon,1.52);
  fountain(1.6,.515,.12,marble);
  fountain(1.4,.635,.019,0x0e8fb3);
  fountain(1.31,.654,.008,0x4bd5e7);
  fountain(.46,.662,.52,sandstone,.22);
  fountain(.24,1.182,.21,marble,.63);
  fountain(.68,1.392,.10,marble);
  fountain(.58,1.492,.02,0x37bdd9);
  fountain(.21,1.512,.47,lagoon,.08);
  fountain(.085,1.982,.145,saffron,.20);
  fountain(.20,2.127,.16,saffron,.06);
  for (let i=0; i<8; i++) {
    const a = i*PI/4;
    const jet = (t: number): Point[] => {
      const u = .09+1.06*t, h = 1.86+.92*t-2.13*t*t;
      const slope = Math.atan2(.92-4.26*t,1.06);
      return Array.from({length:4}, (_,k) => {
        const r = .044*cos(k*PI/2), v = -.044*sin(k*PI/2);
        const radial = u-r*sin(slope);
        return [12+radial*sin(a)+v*cos(a), h+r*cos(slope), 12+radial*cos(a)-v*sin(a)];
      });
    };
    for(let j=0; j<6; j++) sides(jet(j/6),jet((j+1)/6),0x92eef6,0xeaffff);
    drum(12+1.15*sin(a),.662,12+1.15*cos(a),.14,.026,0xd7fbff,.10);
  }

  // A tiny gelateria. A strawberry, pistachio and vanilla cone doubles
  // as a sign readable from every camera angle, even with no textures.
  const x = 15.18, z = 10.64;
  shadow(x,z,1.51,1.52,.68);
  shadow(x-.7,z+.69,1.86,1.96,.68);
  block(x,.015,z,1.92,.94,1.97,lagoon);
  block(x,.95,z,2.19,.13,2.24,marble);
  for (const side of [-.85,.85]) {
    for (const dz of [-.87,.87]) block(x+side,1.08,z+dz,.10,.95,.10,iron);
    block(x+side,1.08,z,.07,.29,1.61,0x91dddf);
  }
  for (let i=0; i<5; i++) {
    block(x-.38+i*.19,1.08,z+.55,.16,.12,.43,[coral,marble,0x704440,0x92b851,saffron][i]);
  }
  for(const dir of [-1,1]){
    const v=z+dir*.997;
    block(x,.15,v,1.73,.09,.062,marble);
    block(x,.7,v,1.73,.072,.062,marble);
    for(const i of [-1,0,1])block(x+.48*i,.31,v,.23,.26,.09,i?coral:saffron);
  }
  const edge = circle(x,2.05,z,1.5,12);
  sides(circle(x,1.83,z,1.5,12),edge,coral,marble);
  sides(edge,circle(x,2.56,z,.26,12),coral,marble);
  drum(x,2.54,z,.14,.63,0xda8b38,.35);
  for (const [dx,y,tint] of [[-.19,3.18,0xa5cc69],[.19,3.20,marble],[0,3.47,0xff8193]]) {
    drum(x+dx,y-.19,z,.15,.23,tint,.31);
    drum(x+dx,y+.04,z,.31,.16,tint,.23);
    drum(x+dx,y+.20,z,.23,.09,tint,.075);
  }

  function table(x:number,z:number,tint:number,parasol=true) {
    shadow(x,z,.44,.44,.65);
    shadow(x-.48,z+.46,1.21,1.19,.50);
    drum(x,.015,z,.13,.69,iron,.07);
    drum(x,.705,z,.46,.08,marble);
    if(parasol)drum(x,.785,z,.04,1.37,iron);
    for (const t of [-.79,.79]) {
      shadow(x+t,z,.37,.31,.64);
      drum(x+t,.015,z,.13,.36,iron,.07);
      drum(x+t,.375,z,.24,.085,tint);
    }
    if(!parasol)return;
    const edge = circle(x,1.91,z,1.11,12);
    sides(circle(x,1.78,z,1.11,12),edge,tint,marble);
    sides(edge,circle(x,2.29,z,.08,12),tint,marble);
    drum(x,2.29,z,.085,.11,saffron);
  }
  table(10.72,14.91,coral);
  table(14.86,14.10,lagoon,false);
  // A shaded pergola overlooking the lake. Two shallow fan arches, slats
  // and a climbing bougainvillea keep the view to the fountain open.
  function pergola(x:number,z:number){
    const cypress=0x187272,shade=0x376f4d,leaf=0x73aa50;
    shadow(x-.34,z+.23,2.1,2.17,.57);
    shadow(x-.74,z+.63,1.97,1.72,.47);
    for(const dir of [-1,1]){
      const bay=z+dir*1.11;
      for(const post of [-1,1]){
        const u=x+post*1.18;
        block(u,.016,bay,.33,.36,.33,sandstone);
        block(u,.376,bay,.22,1.98,.22,marble);
        block(u,2.31,bay,.32,.13,.32,sandstone);
      }
      block(x,2.44,bay,2.93,.19,.25,cypress);
      block(x+dir*1.18,2.44,z,.22,.19,2.92,cypress);
      for(const side of [-1,1]){
        const edge=bay+.092*side;
        const arc=(i:number,outer:boolean):Point=>{
          const a=PI*i/10;
          return [x+1.12*side*cos(a),outer?2.45:1.75+.54*sin(a),edge];
        };
        for(let i=0;i<10;i++){
          face(arc(i+1,false),arc(i,false),arc(i,true),marble);
          face(arc(i,true),arc(i+1,true),arc(i+1,false),marble);
        }
      }
    }
    for(let i=0;i<8;i++)block(x-1.19+i*.34,2.63,z,.15,.13,2.96,0xa65e36);
    function spray(u:number,h:number,v:number,r:number,tone:number){
      const base=circle(u,h-r*.45,v,r*.67,6),edge=circle(u,h,v,r,6);
      sides(base,edge,tone===leaf?shade:tone);
      for(let j=0;j<6;j++)face(edge[j],edge[(j+1)%6],[u+.04,h+r*.72,v+.08],j%3||tone===leaf?tone:0xff9aaf);
    }
    for(let i=0;i<8;i++){
      const left=i<4, t=i%4;
      const u=x+(left?-.79+.47*t:1.04),v=z+(left?1.12:1.02-.57*t);
      const h=2.91+.12*Math.sin(i*1.7);
      spray(u,h,v,.46+.1*Math.cos(i),leaf);
      spray(u+.15,h+.21,v-.15,.19,0xe7416e);
      spray(u-.1,h+.26,v+.17,.25,i%3?0xef6194:0xad345f);
    }
    for(let i=0;i<5;i++){
      const h=1.1+i*.36;
      spray(x+1.15+.09*sin(i),h,z+1.18,.34,i%2?0xef6194:leaf);
    }
  }
  pergola(14.86,14.10);
  for(const [x,z] of [[10.95,9.52],[9.55,13.50],[13.31,15.95],[12.41,16.01],[15.18,15.83]]) {
    shadow(x-.09,z+.06,.57,.54,.56);
    drum(x,.015,z,.24,.42,0xba5e43,.35);
    drum(x,.435,z,.395,.10,sandstone);
    drum(x,.535,z,.38,.27,0x549047,.26);
    for(let i=0; i<5; i++) {
      const a=i*2*PI/5;
      drum(x+.22*sin(a),.743,z+.22*cos(a),.064,.14,i%2 ? saffron : coral,.11,5);
    }
  }

  function batch(name: string, xyz: number[], rgb: number[], contacts: boolean) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(rgb,contacts?4:3));
    if (!contacts) geo.computeVertexNormals();
    indexScenicFaces(geo);
    const material = contacts
      ? new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false})
      : new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
    const mesh = new THREE.Mesh(geo,material);
    mesh.name = name;
    root.add(mesh);
  }
  batch("aurelia-piazzetta",position,color,false);
  batch("aurelia-piazzetta-ombre",shade,alpha,true);
  return root;
}
