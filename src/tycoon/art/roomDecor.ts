import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batchStaticTree } from "./staticBatch.ts";
import { WALL_THICKNESS } from "../engine/wallPlan.ts";
import { planRoomDecor, planWallDecor, type RoomDecorOptions } from "../engine/decorPlan.ts";
export * from "../engine/decorPlan.ts";
const FLOOR = 0.16;
// Woven fabric rugs strictly in office/hospitality; cleanroom/lab zones get
// authentic blue/teal adhesive tacky-mats at thresholds (no shedding fibers!).
const ROOM_MAT_COLOR: Partial<Record<string, { base: string; stripe: string; tacky?: true }>> = {
  hq: { base: "#5f7d6e", stripe: "#c8a363" },
  lounge: { base: "#b47353", stripe: "#f0e3c7" },
  wellness: { base: "#4f8b7e", stripe: "#e5efea" },
  arcade: { base: "#3b7a8c", stripe: "#f2c16b" },
  classroom: { base: "#466a83", stripe: "#f0bc63" },
  canteen: { base: "#4d827a", stripe: "#e7bf77" },
  regulatory: { base: "#5f7d6e", stripe: "#c8a363" },
  pilot: { base: "#6fa6ba", stripe: "#dceef4", tacky: true },
  plant: { base: "#629bb0", stripe: "#d7ebf2", tacky: true },
  sterile: { base: "#5c9cb5", stripe: "#eef7fa", tacky: true },
  qc: { base: "#7098ad", stripe: "#e1edf2", tacky: true },
  discovery: { base: "#6f9f9c", stripe: "#e2f0ef", tacky: true },
  gown: { base: "#5b98af", stripe: "#e6f3f7", tacky: true },
};

const CLEANROOM_TYPES = new Set([
  "pilot", "plant", "sterile", "qc", "discovery", "stability", "preclinical", "gown",
]);

function makeCache() {
  const geos = new Map<string, THREE.BufferGeometry>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  return {
    rbox(w: number, h: number, d: number, bevel = 0.02): THREE.BufferGeometry {
      const r = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
      const k = `rb:${w}:${h}:${d}:${r}`;
      let g = geos.get(k);
      if (!g) {
        g = new RoundedBoxGeometry(w, h, d, 1, r);
        geos.set(k, g);
      }
      return g;
    },
    cyl(rt: number, rb: number, h: number, seg = 12): THREE.BufferGeometry {
      const k = `cy:${rt}:${rb}:${h}:${seg}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.CylinderGeometry(rt, rb, h, seg);
        geos.set(k, g);
      }
      return g;
    },
    blob(r: number): THREE.BufferGeometry {
      const k = `bl:${r}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.IcosahedronGeometry(r, 1);
        geos.set(k, g);
      }
      return g;
    },
    mat(color: string, roughness = 0.8, metalness = 0, opacity = 1): THREE.MeshStandardMaterial {
      const k = `${color}:${roughness}:${metalness}:${opacity}`;
      let m = mats.get(k);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          transparent: opacity < 1,
          opacity,
        });
        mats.set(k, m);
      }
      return m;
    },
  };
}

/** Builds charming, low-poly, matte Atelier floor props and optional doorway mat.
 * Each floorProp is returned separately so the caller registers exact small AABBs
 * instead of unioning opposite corners across the room! */
export function createRoomDecor(o: RoomDecorOptions): {
  floorProps: THREE.Group[];
  mat: THREE.Group | null;
} {
  const placements = planRoomDecor(o);
  const c = makeCache();
  const floorProps: THREE.Group[] = [];

  for (const p of placements) {
    const g = new THREE.Group();
    g.name = `aurelia-decor-${p.kind}`;
    g.position.set(p.x, FLOOR, p.z);
    g.rotation.y = p.rotation;

    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      rx = 0,
      rz = 0,
      sx = 1,
      sy = 1,
      sz = 1,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, 0, rz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    if(p.kind==="ficus"){
      add(c.cyl(.14,.10,.26,16),c.mat("#ca6b49"),0,.13,0);
      add(c.cyl(.015,.021,.72,8),c.mat("#83502e"),0,.59,0);
      for(let j=0;j<9;j++){
        const a=j*2.4;
        const leaf=add(c.cyl(.09,.09,.028,12),c.mat(j%2?"#266952":"#66aa60"),.12*Math.cos(a),.38+j*.077,.12*Math.sin(a),0,.42,1.55,1,1);
        leaf.rotation.order="YXZ";leaf.rotation.y=-a;
      }
    }else if(p.kind==="arc"){
      const brass=c.mat("#bf8a43");
      add(c.cyl(.105,.115,.045,20),brass,-.17,.024,0);
      add(c.cyl(.013,.013,.93,10),brass,-.17,.49,0);
      for(let j=0;j<12;j++){
        const a=(j+.5)*Math.PI/12;
        add(c.cyl(.013,.013,.05,8),brass,-.01-.16*Math.cos(a),.955+.16*Math.sin(a),0,0,-a);
      }
      add(c.cyl(.065,.14,.16,18),brass,.15,.89,0);
      add(c.cyl(.13,.13,.025,18),c.mat("#ffedb1"),.15,.81,0);
    }else if(p.kind==="waves"){
      add(c.rbox(.82,.018,.54,.008),c.mat("#f4dda9"),0,.014,0);
      for(let j=-1;j<=1;j++)for(let i=-6;i<=6;i++){
        add(c.rbox(.071,.009,.038,.004),c.mat(j?"#277689":"#4dbaa6"),i*.058,.025,j*.135+Math.sin(i*.8)*.04).rotation.y=-Math.atan(.55*Math.cos(i*.8));
      }
    }else if (p.kind === "plant") {
      // Mediterranean terracotta pot with soft olive/ficus crown.
      add(c.cyl(0.16, 0.115, 0.25, 12), c.mat("#bf6f4c", 0.84), 0, 0.125, 0);
      add(c.cyl(0.175, 0.168, 0.048, 12), c.mat("#cc7e5b", 0.8), 0, 0.255, 0);
      add(c.cyl(0.145, 0.145, 0.018, 10), c.mat("#523e31", 0.96), 0, 0.268, 0);
      add(c.cyl(0.022, 0.032, 0.36, 8), c.mat("#73563e", 0.9), 0, 0.42, 0, 0.06, -0.04);
      add(c.blob(0.155), c.mat("#5c855d", 0.86), 0, 0.62, 0, 0, 0, 1.05, 0.86, 1.02);
      add(c.blob(0.115), c.mat("#729e6c", 0.84), 0.10, 0.68, 0.04, 0, 0, 1.0, 0.88, 0.96);
      add(c.blob(0.105), c.mat("#85b07a", 0.82), -0.09, 0.72, -0.03, 0, 0, 0.95, 0.85, 0.95);
    } else if (p.kind === "cooler") {
      // Crisp ivory water dispenser with aqua glass carboy & cup stack.
      add(c.rbox(0.32, 0.54, 0.29, 0.028), c.mat("#f2ede0", 0.72), 0, 0.27, 0);
      add(c.rbox(0.28, 0.03, 0.12, 0.008), c.mat("#35685f", 0.6), 0, 0.42, 0.115);
      add(c.rbox(0.20, 0.11, 0.02, 0.006), c.mat("#d8dfd6", 0.78), 0, 0.49, 0.145);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#c7604c", 0.55), -0.055, 0.49, 0.16);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#4b99b0", 0.55), 0.055, 0.49, 0.16);
      // Translucent aqua water jug on top collar.
      add(c.cyl(0.125, 0.125, 0.04, 12), c.mat("#d9d5c5", 0.7), 0, 0.56, 0);
      add(c.cyl(0.122, 0.122, 0.28, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.72, 0);
      add(c.cyl(0.075, 0.122, 0.07, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.895, 0);
      add(c.cyl(0.045, 0.045, 0.04, 10), c.mat("#3c84a8", 0.5), 0, 0.94, 0);
      // Stacked paper cups on right side.
      add(c.cyl(0.032, 0.024, 0.09, 8), c.mat("#fbf8ef", 0.85), 0.165, 0.44, 0.02);
      add(c.cyl(0.034, 0.034, 0.015, 8), c.mat("#d9b974", 0.7), 0.165, 0.49, 0.02);
    } else if (p.kind === "checkerLamp") {
      // Checkered shade floor lamp for Tempo libero series.
      add(c.cyl(0.145, 0.16, 0.04, 14), c.mat("#263f43", 0.55), 0, 0.02, 0);
      add(c.cyl(0.02, 0.024, 0.92, 10), c.mat("#c7a055", 0.38, 0.44), 0, 0.48, 0);
      add(c.rbox(0.28, 0.24, 0.28, 0.02), c.mat("#faf4e6", 0.72), 0, 1.00, 0);
      for (const [cx, cy, cz] of [
        [-0.07, 1.06, 0.142], [0.07, 0.94, 0.142],
        [0.07, 1.06, -0.142], [-0.07, 0.94, -0.142],
        [0.142, 1.06, 0.07], [0.142, 0.94, -0.07],
        [-0.142, 1.06, -0.07], [-0.142, 0.94, 0.07],
      ] as const) {
        const faceX = Math.abs(cx) > 0.1;
        add(c.rbox(faceX ? 0.012 : 0.12, 0.11, faceX ? 0.12 : 0.012, 0.002), c.mat("#263f43", 0.6), cx, cy, cz);
      }
      add(c.cyl(0.03, 0.03, 0.025, 10), c.mat("#e69c5d", 0.5), 0, 1.135, 0);
    } else if (p.kind === "lamp") {
      // Warm brass floor lamp with cream linen drum shade.
      add(c.cyl(0.14, 0.155, 0.04, 14), c.mat("#a88342", 0.38, 0.42), 0, 0.02, 0);
      add(c.cyl(0.018, 0.022, 0.96, 10), c.mat("#c7a055", 0.36, 0.45), 0, 0.50, 0);
      const shadeMat = new THREE.MeshStandardMaterial({ color: "#faf1d6", emissive: "#f5d78e", emissiveIntensity: 0.24, roughness: 0.78 });
      const shade = new THREE.Mesh(c.cyl(0.135, 0.175, 0.24, 16), shadeMat);
      shade.position.set(0, 1.02, 0);
      shade.castShadow = true;
      g.add(shade);
      add(c.cyl(0.032, 0.032, 0.025, 10), c.mat("#b8914b", 0.4, 0.4), 0, 1.15, 0);
    } else if (p.kind === "jukebox") {
      // Riviera: enamel arch, recessed vinyl disc and gilt speaker grille.
      const enamel=c.mat("#b83d36",.42),gold=c.mat("#e6b35a",.4,.28);
      const cream=c.mat("#fff0bc",.55),ink=c.mat("#183741",.6),aqua=c.mat("#48b9b0",.5);
      add(c.rbox(.78,.89,.45,.065),enamel,0,.49,0);
      add(c.cyl(.39,.39,.45,32),enamel,0,.9,0,Math.PI/2);
      add(c.rbox(.82,.09,.50,.024),ink,0,.05,0);
      add(c.rbox(.76,.035,.49,.01),gold,0,.11,0);
      for(const [r,z,mat] of [[.352,.229,cream],[.30,.237,gold],[.273,.246,aqua],[.206,.251,ink],[.075,.26,cream],[.027,.268,enamel]] as const)
        add(c.cyl(r,r,.012,28),mat,0,.9,z,Math.PI/2);
      // Cutaway cameras often see the rear from above.
      add(c.cyl(.35,.35,.024,28),gold,0,.9,-.226,Math.PI/2);
      add(c.cyl(.287,.287,.024,28),aqua,0,.9,-.238,Math.PI/2);
      add(c.cyl(.21,.21,.014,28),ink,0,.9,-.254,Math.PI/2);
      add(c.cyl(.075,.075,.015,18),cream,0,.9,-.263,Math.PI/2);
      add(c.rbox(.58,.47,.026,.012),ink,0,.391,-.226);
      for(const y of [.23,.31,.39,.47,.55])add(c.rbox(.505,.027,.02,.006),gold,0,y,-.248);
      for(const side of [-1,1]){
        add(c.rbox(.063,.724,.045,.016),cream,.331*side,.529,-.224);
        add(c.rbox(.03,.70,.096,.011),gold,.39*side,.521,0);
        add(c.rbox(.077,.735,.046,.017),cream,.316*side,.529,.228);
        add(c.rbox(.081,.046,.052,.009),gold,.316*side,.30,.23);
      }
      add(c.rbox(.52,.46,.026,.012),ink,0,.383,.226);
      for(const x of [-.18,-.09,0,.09,.18])
        add(c.rbox(.032,.38,.023,.009),gold,x,.377,.249);
      add(c.rbox(.58,.095,.07,.02),enamel,0,.612,.235);
      for(let i=-3;i<=3;i++)add(c.rbox(.049,.034,.024,.004),i===0?aqua:cream,i*.065,.616,.266);
    } else if (p.kind === "prism") {
      const navy=c.mat("#22485c",.52),gilt=c.mat("#e1b45e",.38,.38);
      add(c.cyl(.255,.255,.073,16),navy,0,.04,0);
      add(c.cyl(.165,.214,.55,8),c.mat("#ebe7d8",.6),0,.345,0);
      add(c.cyl(.222,.189,.064,16),gilt,0,.634,0);
      add(c.cyl(.20,.20,.035,16),navy,0,.683,0);
      for(const [x,z,r,h,color] of [[-.105,.045,.086,.37,"#1cb7b1"],[.044,-.058,.132,.60,"#2372a5"],[.113,.09,.07,.26,"#ed9551"]] as const){
        const mat=c.mat(color,.26,.12);
        add(c.cyl(r,r*.8,h*.68,5),mat,x,.7+h*.34,z);
        add(c.cyl(0,r,h*.32,5),mat,x,.7+h*.84,z);
      }
    } else if (p.kind === "bookshelf") {
      // Low oak bookcase with colorful spines (offices & common rooms only).
      add(c.rbox(0.68, 0.62, 0.26, 0.018), c.mat("#a87e52", 0.8), 0, 0.31, 0);
      add(c.rbox(0.72, 0.045, 0.29, 0.012), c.mat("#eae5d7", 0.74), 0, 0.642, 0);
      for (const y of [0.18, 0.43]) {
        add(c.rbox(0.60, 0.16, 0.02, 0.004), c.mat("#6f5236", 0.86), 0, y, 0.125);
        const books: readonly [number, string, number][] = [
          [-0.22, "#3c7a69", 0.14],
          [-0.14, "#c98b3f", 0.13],
          [-0.06, "#5d7fa0", 0.15],
          [0.03, "#b8624b", 0.13],
          [0.12, "#d8bc78", 0.145],
          [0.21, "#4f6d63", 0.135],
        ];
        for (const [bx, col, bh] of books) {
          add(c.rbox(0.062, bh, 0.18, 0.008), c.mat(col, 0.78), bx, y - 0.075 + bh / 2, 0.045);
        }
      }
    } else {
      // Paired rounded bins: wipeable stainless steel in GMP/lab rooms, warm ivory elsewhere.
      const sterileBin = CLEANROOM_TYPES.has(o.roomType);
      const bodyCol = sterileBin ? "#ced7d8" : "#efeadd";
      const bodyRough = sterileBin ? 0.36 : 0.78;
      const bodyMetal = sterileBin ? 0.42 : 0;
      const lids: readonly [number, string][] = sterileBin
        ? [[-0.135, "#3d7e94"], [0.135, "#c98b32"]]
        : [[-0.135, "#4d8f6e"], [0.135, "#d4a046"]];
      for (const [bx, lid] of lids) {
        add(c.rbox(0.22, 0.36, 0.24, 0.028), c.mat(bodyCol, bodyRough, bodyMetal), bx, 0.18, 0);
        add(c.rbox(0.235, 0.048, 0.255, 0.016), c.mat(lid, 0.56), bx, 0.382, 0);
        add(c.rbox(0.11, 0.02, 0.045, 0.006), c.mat("#2f4a44", 0.58), bx, 0.412, 0.06);
      }
    }
    batchStaticTree(g, "decor-batch");
    if (p.ownedIndex !== undefined) g.userData.ownedIndex = p.ownedIndex;
    floorProps.push(g);
  }

  // Flat doorway mat: woven rug in office/hospitality, peel-off blue tacky-mat in GMP/lab.
  let mat: THREE.Group | null = null;
  const matStyle = ROOM_MAT_COLOR[o.roomType];
  if (o.door && matStyle) {
    mat = new THREE.Group();
    mat.name = matStyle.tacky ? "aurelia-tacky-mat" : "aurelia-door-mat";
    const h = o.door.side === "N" || o.door.side === "S";
    const inset = WALL_THICKNESS + 0.25;
    const mx = h ? o.door.offset : (o.door.side === "W" ? -1 : 1) * (o.width / 2 - inset);
    const mz = h ? (o.door.side === "N" ? -1 : 1) * (o.depth / 2 - inset) : o.door.offset;
    mat.position.set(mx, FLOOR + 0.006, mz);
    mat.rotation.y = h ? 0 : Math.PI / 2;
    if (matStyle.tacky) {
      const frame = new THREE.Mesh(c.rbox(1.06, 0.01, 0.44, 0.004), c.mat(matStyle.stripe, 0.52));
      frame.receiveShadow = true;
      mat.add(frame);
      const pad = new THREE.Mesh(c.rbox(0.96, 0.013, 0.36, 0.003), c.mat(matStyle.base, 0.38));
      pad.position.y = 0.001;
      pad.receiveShadow = true;
      mat.add(pad);
    } else {
      const body = new THREE.Mesh(c.rbox(1.04, 0.014, 0.42, 0.006), c.mat(matStyle.base, 0.94));
      body.receiveShadow = true;
      mat.add(body);
      const stripe = new THREE.Mesh(c.rbox(0.92, 0.016, 0.052, 0.004), c.mat(matStyle.stripe, 0.9));
      stripe.position.set(0, 0.001, 0.13);
      stripe.receiveShadow = true;
      mat.add(stripe);
      const stripe2 = stripe.clone();
      stripe2.position.z = -0.13;
      mat.add(stripe2);
    }
  }

  return { floorProps, mat };
}

/** Attaches wall clocks, cork noticeboards and cleanroom/safety posters directly
 * into each envelope wall's cutaway `upper` group so props disappear seamlessly
 * with their wall when rotating the camera. */
export function attachWallDecor(envelopeRoot: THREE.Group, o: RoomDecorOptions): number {
  const placements = planWallDecor(o);
  if (!placements.length) return 0;
  const c = makeCache();
  let count = 0;

  for (const p of placements) {
    const wall = envelopeRoot.getObjectByName(`envelope-${p.side}`);
    const upper = wall?.getObjectByName("upper");
    if (!upper) continue;

    const g = new THREE.Group();
    g.name = `aurelia-wall-${p.kind}`;
    g.position.set(p.x, p.y, p.inside * (WALL_THICKNESS / 2 + 0.014));
    if (p.inside < 0) g.rotation.y = Math.PI;

    if (["rapidShelf","checkCalendar","windows","renewals","vacancy","cups","shiftClock","register","badges","handouts","gridPanel","toolWall","cog","enamel","patent","factoryClock","cageLight","magazines","moon","bookends","cards","insight","orbit","mobile","geometry","hourglass"].includes(p.kind)) {
      const tile=(w:number,h:number,x:number,y:number,z:number,color:string,angle=0)=>{
        const m=new THREE.Mesh(c.rbox(w,h,.014,.003),c.mat(color));
        m.position.set(x,y,z);m.rotation.z=angle;g.add(m);
      };
      const disk=(r:number,x:number,y:number,z:number,color:string)=>{
        const m=new THREE.Mesh(c.cyl(r,r,.014,28),c.mat(color));
        m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);
      };
      const ink="#183d50",mint="#4ba999",ivory="#fff2cf",honey="#f6af3b",red="#d9544c";
      if(p.kind==="rapidShelf"){
        tile(.44,.34,0,0,0,ink);
        tile(.40,.30,0,0,.016,ivory);
        tile(.36,.024,0,.015,.034,ink);
        tile(.36,.024,0,-.10,.034,ink);
        tile(.12,.024,-.11,.108,.034,honey);
        disk(.022,.135,.108,.034,mint);
        for(let i=0;i<4;i++){
          const x=(i-1.5)*.084;
          tile(.064,.096,x,-.04,.032,i<Math.min(4,o.rapidOrders??0)?mint:ivory);
          tile(.048,.014,x,-.02,.048,ink);
        }
      }else if(p.kind==="checkCalendar"){
        tile(.44,.34,0,0,0,ink);
        tile(.40,.30,0,0,.016,ivory);
        const weeks=Math.max(0,o.selfCheckWeeks??0);
        tile(.36,.052,0,.102,.034,o.selfCheckQueued?honey:weeks>0?mint:ink);
        for(let row=0;row<2;row++){
          for(let col=0;col<3;col++){
            const i=row*3+col;
            const x=(col-1)*.114,y=.018-row*.095;
            const color=i<weeks?mint:o.selfCheckQueued&&i===weeks?honey:"#d2dbd8";
            tile(.094,.074,x,y,.034,color);
            tile(.052,.014,x,y,.048,ink);
          }
        }
      }else if(p.kind==="privacyScreen"){
        // Acoustic folding divider mounted behind the wellness recovery bed.
        for(const x of [-.16,0,.16]){
          tile(.145,.34,x,0,.02,x===0?mint:ivory);
          for(let row=0;row<4;row++)tile(.115,.018,x,.11-row*.075,.038,honey);
        }
        if(o.recoveryReturnWeek!==undefined)disk(.042,.16,.11,.05,mint);
      }else if(p.kind==="scoreboard"){
        // Arcade scoreboard listing up to 4 recent cooperative pairs.
        tile(.49,.35,0,0,0,ink);
        tile(.44,.048,0,.122,.022,honey);
        const count=o.arcadePairs??0;
        for(let i=0;i<4;i++){
          const y=.052-i*.064;
          tile(.41,.046,0,y,.024,ivory);
          disk(.018,-.15,y,.04,i<count?mint:"#cbd5d5");
          tile(.16,.014,.02,y,.042,ink);
          disk(.018,.15,y,.04,i<count?red:"#cbd5d5");
        }
      }else if(p.kind==="neonDice"){
        // Retro pair of glowing dice on a dark plaque.
        tile(.46,.30,0,0,0,ink);
        for(const [dx,dy,rot,col] of [[-.10,-.01,.14,mint],[.10,.02,-.14,honey]] as const){
          tile(.14,.14,dx,dy,.026,col,rot);
          disk(.014,dx,dy,.044,ivory);
          disk(.014,dx-.032,dy+.032,.044,ivory);
          disk(.014,dx+.032,dy-.032,.044,ivory);
        }
      }else if(p.kind==="arcadePoster"){
        // Framed retro arcade poster with starship silhouette and score bars.
        tile(.36,.44,0,0,0,ink);
        tile(.31,.39,0,0,.02,ivory);
        tile(.27,.06,0,.145,.034,red);
        tile(.05,.09,0,-.06,.036,mint);
        tile(.14,.04,0,-.08,.036,mint);
        for(const [bx,by,col] of [[-.09,.04,honey],[0,.07,ink],[.09,.03,honey]] as const){
          tile(.045,.045,bx,by,.036,col);
        }
      }else if(p.kind==="pennants"){
        // Colorful triangular bunting garland across a wall bar.
        tile(.48,.018,0,.085,.02,ink);
        const colors=[red,honey,mint,ink,honey];
        for(let i=0;i<5;i++){
          const x=(i-2)*.09;
          tile(.07,.07,x,.028,.026,colors[i]!,Math.PI/4);
        }
      }else if(p.kind==="pixelArt"){
        // Framed geometric pixel-tile mosaic.
        tile(.42,.34,0,0,0,ink);
        tile(.37,.29,0,0,.018,ivory);
        const palette=[mint,honey,red,ink];
        for(let r=0;r<3;r++){
          for(let col=0;col<4;col++){
            tile(.072,.072,(col-1.5)*.082,(1-r)*.082,.032,palette[(r*2+col)%4]!);
          }
        }
      }else if(p.kind==="windows"){
        tile(.48,.346,0,0,0,ink);
        for(let i=0;i<2;i++){
          const y=.076-i*.152;
          tile(.431,.124,0,y,.024,ivory);
          disk(.045,-.142,y,.045,o.receiptSlots?.[i]?red:mint);
          tile(.193,.028,.051,y,.055,ink);
        }
      }else if(p.kind==="renewals"){
        tile(.492,.35,0,0,0,ink);
        tile(.449,.25,0,-.026,.018,ivory);
        for(let i=0;i<7;i++){
          const x=(i-3)*.062;
          tile(.024,.043,x,.133,.037,honey);
          for(let j=0;j<3;j++)tile(.046,.052,x,.05-j*.075,.04,o.renewalDue!==undefined&&o.renewalDue%21===i+7*j?red:mint);
        }
      }else if(p.kind==="cups"){
        tile(.49,.043,0,-.077,.036,honey);
        for(let i=0;i<3;i++){
          const x=(i-1)*.15;
          tile(.093,.102,x,.001,.04,i<(o.missedCoffee??0)?red:ivory);
          tile(.035,.045,x+.055,.009,.043,ink);
        }
      }else if(p.kind==="vacancy"){
        tile(.49,.342,0,0,0,ink);
        tile(.438,.26,0,0,.025,ivory);
        disk(.063,-.119,.022,.043,o.recruiting?honey:mint);
        for(const y of [-.037,.018,.074])tile(.169,.023,.081,y,.045,ink);
      }else if(p.kind==="shiftClock"){
        tile(.48,.30,0,0,0,ink);
        disk(.12,-.087,0,.018,ivory);
        tile(.02,.104,-.087,.048,.036,ink);tile(.082,.022,-.055,0,.039,red);
        disk(.053,.133,.05,.024,o.booked?honey:mint);
        tile(.115,.029,.133,-.064,.024,ivory);
      }else if(p.kind==="register"){
        tile(.48,.35,0,0,0,honey);tile(.447,.317,0,0,.018,ink);
        for(const x of [-.14,0,.14]){
          tile(.119,.21,x,0,.036,ivory);
          tile(.061,.061,x,.039,.054,x===0?red:mint,Math.PI/4);
          tile(.077,.016,x,-.044,.054,ink);
        }
      }else if(p.kind==="badges"){
        tile(.45,.32,0,0,0,ink);
        for(const x of [-.108,.108]){
          tile(.157,.206,x,-.018,.02,ivory);
          tile(.053,.06,x,.095,.04,honey);
          disk(.034,x,.005,.046,mint);
          tile(.11,.022,x,-.066,.046,red);
        }
      }else if(p.kind==="handouts"){
        tile(.42,.34,0,0,0,mint);
        for(let i=0;i<3;i++){
          const y=.12-i*.106;
          tile(.31,.09,0,y,.024+i*.025,ivory);
          tile(.23,.015,0,y+.016,.04+i*.025,ink);
          tile(.38,.052,0,y-.045,.056+i*.025,i===1?honey:ink);
        }
      }else if(p.kind==="gridPanel"){
        tile(.48,.35,0,0,0,ink);
        tile(.34,.014,0,.068,.018,ivory);
        for(const x of [-.16,0,.16]){
          tile(.014,.13,x,.005,.018,ivory);
          disk(.045,x,-.075,.035,o.shedding&&x===.16?red:mint);
        }
        tile(.095,.06,0,.1,.036,honey);
      }else if(p.kind==="toolWall"){
        tile(.48,.34,0,0,0,honey);
        for(const x of [-.15,-.05,.05,.15]){
          const color=o.toolsOut?ink:ivory;
          tile(.032,.19,x,-.015,.022,color);disk(.038,x,.083,.022,color);disk(.017,x,.083,.042,honey);
        }
      }else if(p.kind==="cog"||p.kind==="factoryClock"){
        const clock=p.kind==="factoryClock";
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          tile(.045,.07,.155*Math.sin(a),.155*Math.cos(a),0,clock?ink:honey,-a);
        }
        disk(.168,0,0,.016,clock?ink:honey);disk(.135,0,0,.035,clock?ivory:ink);
        if(clock){tile(.018,.122,.025,.048,.054,red,-.45);tile(.025,.092,-.033,.025,.054,ink,.96);}
        else{disk(.072,0,0,.052,honey);disk(.036,0,0,.069,ink);}
      }else if(p.kind==="enamel"){
        tile(.49,.23,0,0,0,ivory);tile(.46,.20,0,0,.016,red);
        for(const x of [-.10,0,.10])for(const s of [-1,1])tile(.036,.105,x,s*.037,.035,ivory,s*.75);
      }else if(p.kind==="patent"){
        tile(.32,.39,0,0,0,ink);
        for(const x of [-.068,.068]){
          disk(.064,x,.036,.018,ivory);disk(.054,x,.036,.034,ink);
          tile(.018,.146,x,0,.052,ivory,.52);
        }
        tile(.24,.019,0,-.116,.02,mint);
      }else if(p.kind==="cageLight"){
        tile(.21,.32,0,0,0,ink);tile(.17,.254,0,0,.02,honey);
        for(const x of [-.05,0,.05])tile(.012,.28,x,0,.038,ink);
        for(const y of [-.08,.08])tile(.19,.012,0,y,.038,ink);
      }else if(p.kind==="magazines"){
        tile(.5,.32,0,0,0,ink);
        for(let i=0;i<3;i++){
          const x=(i-1)*.15,y=i===(o.readingIndex??0) ? .06 : 0;
          tile(.135,.21,x,y,.018,[honey,mint,red][i]!);
          tile(.10,.024,x,y+.066,.036,ivory);
          disk(.033,x,y,.038,ink);
        }
        tile(.52,.092,0,-.11,.055,honey);
      }else if(p.kind==="moon"){
        tile(.46,.36,0,0,0,honey);tile(.43,.33,0,0,.016,ink);
        disk(.115,-.04,0,.032,ivory);disk(.098,.007,.024,.048,ink);
        for(const [x,y] of [[.14,.09],[.096,-.09],[-.16,.11]])disk(.013,x!,y!,.064,honey);
      }else if(p.kind==="bookends"){
        tile(.52,.04,0,-.14,0,ink);
        for(const x of [-.16,.16])disk(.083,x,-.036,.022,mint);
        for(let i=-1;i<=1;i++)tile(.052,.22+i*.035,i*.055,i*.0175-.01,.04,i?red:honey);
      }else if(p.kind==="cards"){
        tile(.42,.34,0,0,0,ink);
        const ready=o.ideaStatus==="ready",pending=o.ideaStatus==="pending";
        for(const x of [-.092,.092]){
          tile(.157,.22,x,.025,.02,x<0?ivory:ready?mint:pending?honey:"#587382");
          for(const y of [.09,.04])tile(.1,.012,x,y,.04,ink);
        }
        tile(.39,.113,0,-.092,.058,ready?mint:pending?honey:"#87959a");
        disk(.028,0,-.092,.078,ivory);
      }else if(p.kind==="insight"){
        tile(.37,.37,0,0,0,honey);tile(.34,.34,0,0,.018,ink);
        disk(.071,0,.024,.036,honey);tile(.068,.042,0,-.05,.05,honey);
        for(const y of [-.086,-.113])tile(.064,.013,0,y,.05,ivory);
        for(const a of [-1.4,-.7,0,.7,1.4])tile(.014,.04,Math.sin(a)*.11,.024+Math.cos(a)*.11,.04,ivory,-a);
      }else if(p.kind==="orbit"){
        disk(.182,0,0,0,ink);disk(.155,0,0,.016,honey);disk(.145,0,0,.032,ink);
        for(const a of [0,2,4])disk(.026,Math.sin(a)*.151,Math.cos(a)*.151,.048,[red,ivory,mint][a/2]!);
        tile(.015,.13,.033,.046,.054,ivory,-.62);tile(.08,.017,-.036,.016,.06,ivory,-.35);disk(.023,0,0,.078,red);
      }else if(p.kind==="mobile"){
        tile(.024,.09,0,.137,.025,ink);tile(.395,.017,0,.1,.041,honey,.15);
        for(const [x,y,color] of [[-.145,-.046,red],[0,-.122,mint],[.143,.002,honey]] as const){
          tile(.009,.1+.15*x-y,x,(.1+.15*x+y)/2,.057,ink);disk(.055,x,y,.076,color);
        }
      }else if(p.kind==="geometry"){
        tile(.42,.36,0,0,0,ink);tile(.39,.33,0,0,.018,ivory);
        disk(.088,-.079,.044,.036,red);tile(.17,.17,.061,-.027,.052,mint,.785);
        tile(.32,.021,0,-.087,.07,ink);disk(.045,.127,.097,.07,honey);
      }else{
        tile(.14,.35,0,0,0,ink);
        for(const sign of [-1,1]){
          const shade=new THREE.Mesh(c.cyl(sign>0?.108:.036,sign>0?.036:.108,.138,20),c.mat(honey));
          shade.position.set(0,sign*.08,.11);g.add(shade);
          tile(.21,.02,0,sign*.15,.12,ivory);
        }
        tile(.11,.036,0,0,.13,ink);
      }
    } else if (p.kind === "map") {
      const tile=(w:number,h:number,x:number,y:number,z:number,color:string)=>{
        const m=new THREE.Mesh(c.rbox(w,h,.012,.003),c.mat(color));
        m.position.set(x,y,z);
        g.add(m);
      };
      tile(p.width,p.height,0,0,0,"#195160");
      tile(.544,.365,0,0,.012,"#fff8df");
      tile(.46,.032,0,.135,.024,"#2a6870");
      for(const [x,y,w,h,color] of [[-.168,.046,.12,.08,"#5baf92"],[.125,.046,.21,.08,"#4197ad"],
        [-.142,-.088,.174,.098,"#e8ac55"],[.17,-.088,.116,.10,"#5baf92"]] as const)
        tile(w,h,x,y,.024,color);
      tile(.028,.12,-.044,.05,.024,"#ca6445");
      tile(.146,.026,.015,-.021,.024,"#ca6445");
      tile(.028,.106,.075,-.061,.024,"#ca6445");
      tile(.055,.055,.075,-.112,.037,"#b53928");
    } else if (p.kind === "clock") {
      // Brass-rimmed enamel clock in offices; flush stainless bezel in cleanrooms/labs.
      const sterileClock = CLEANROOM_TYPES.has(o.roomType);
      const rim = new THREE.Mesh(
        c.cyl(0.145, 0.145, 0.028, 18),
        c.mat(sterileClock ? "#b6c5c8" : "#c8a258", sterileClock ? 0.36 : 0.42, sterileClock ? 0.45 : 0.35),
      );
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      const face = new THREE.Mesh(c.cyl(0.122, 0.122, 0.032, 18), c.mat("#faf6ea", 0.72));
      face.rotation.x = Math.PI / 2;
      face.position.z = 0.002;
      g.add(face);
      const h1 = new THREE.Mesh(c.rbox(0.014, 0.068, 0.012, 0.003), c.mat("#22403a", 0.5));
      h1.position.set(-0.02, 0.022, 0.02);
      h1.rotation.z = 0.85;
      g.add(h1);
      const h2 = new THREE.Mesh(c.rbox(0.011, 0.088, 0.012, 0.003), c.mat("#22403a", 0.5));
      h2.position.set(0.028, 0.026, 0.021);
      h2.rotation.z = -0.82;
      g.add(h2);
      const pin = new THREE.Mesh(c.cyl(0.016, 0.016, 0.018, 10), c.mat("#c96b4e", 0.5));
      pin.rotation.x = Math.PI / 2;
      pin.position.z = 0.022;
      g.add(pin);
    } else if (p.kind === "board") {
      // Framed oak corkboard with colorful pinned notes.
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.024, 0.008), c.mat("#a67d52", 0.8));
      g.add(frame);
      const cork = new THREE.Mesh(c.rbox(p.width - 0.06, p.height - 0.06, 0.028, 0.004), c.mat("#c99d6e", 0.94));
      cork.position.z = 0.002;
      g.add(cork);
      const notes: readonly [number, number, string, number][] = [
        [-0.16, 0.06, "#f7dc88", -0.06],
        [-0.01, 0.07, "#9ed1be", 0.04],
        [0.16, 0.05, "#faf6ea", -0.03],
        [-0.09, -0.07, "#efa489", 0.07],
        [0.10, -0.07, "#f7dc88", -0.05],
      ];
      for (const [nx, ny, col, rot] of notes) {
        const note = new THREE.Mesh(c.rbox(0.11, 0.115, 0.008, 0.002), c.mat(col, 0.85));
        note.position.set(nx, ny, 0.018);
        note.rotation.z = rot;
        g.add(note);
      }
    } else if (p.kind === "botanical") {
      // Framed Mediterranean herbarium botanical print (offices/common rooms only).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.024, 0.008), c.mat("#9f7649", 0.76));
      g.add(frame);
      const paper = new THREE.Mesh(c.rbox(p.width - 0.055, p.height - 0.055, 0.028, 0.003), c.mat("#fbf6e8", 0.84));
      paper.position.z = 0.002;
      g.add(paper);
      const stem = new THREE.Mesh(c.rbox(0.016, 0.22, 0.009, 0.002), c.mat("#54724f", 0.8));
      stem.position.set(0, -0.02, 0.017);
      g.add(stem);
      for (const [lx, ly, rz] of [[-0.055, 0.02, 0.65], [0.055, 0.04, -0.62], [-0.048, -0.05, 0.75], [0.05, -0.04, -0.72]] as const) {
        const leaf = new THREE.Mesh(c.rbox(0.095, 0.04, 0.009, 0.012), c.mat("#6f9a69", 0.78));
        leaf.position.set(lx, ly, 0.018);
        leaf.rotation.z = rz;
        g.add(leaf);
      }
    } else if (p.kind === "sop") {
      // Wipeable stainless-steel GMP SOP whiteboard (safe in labs & cleanrooms).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.022, 0.006), c.mat("#aebec2", 0.38, 0.42));
      g.add(frame);
      const board = new THREE.Mesh(c.rbox(p.width - 0.05, p.height - 0.05, 0.026, 0.003), c.mat("#f6faf9", 0.35));
      board.position.z = 0.002;
      g.add(board);
      const band = new THREE.Mesh(c.rbox(p.width - 0.10, 0.05, 0.009, 0.002), c.mat("#3d7e94", 0.45));
      band.position.set(0, 0.11, 0.016);
      g.add(band);
      for (const [ly, col] of [[0.03, "#4f9a78"], [-0.035, "#8da4ab"], [-0.10, "#d4a046"]] as const) {
        const line = new THREE.Mesh(c.rbox(p.width - 0.16, 0.022, 0.008, 0.002), c.mat(col, 0.55));
        line.position.set(0, ly, 0.016);
        g.add(line);
      }
    } else {
      // Framed Atelier safety / process poster (clean geometric bars, zero gibberish).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.022, 0.006), c.mat("#31544d", 0.65));
      g.add(frame);
      const paper = new THREE.Mesh(c.rbox(p.width - 0.048, p.height - 0.048, 0.026, 0.003), c.mat("#f7f2e4", 0.82));
      paper.position.z = 0.002;
      g.add(paper);
      const header = new THREE.Mesh(c.rbox(p.width - 0.10, 0.055, 0.01, 0.002), c.mat("#3f8b72", 0.72));
      header.position.set(0, 0.105, 0.016);
      g.add(header);
      const bars: readonly [number, number, string][] = [
        [-0.08, 0.08, "#e3b358"],
        [0.0, 0.125, "#4c969f"],
        [0.08, 0.095, "#cf7456"],
      ];
      for (const [bx, bh, col] of bars) {
        const bar = new THREE.Mesh(c.rbox(0.058, bh, 0.009, 0.002), c.mat(col, 0.72));
        bar.position.set(bx, -0.095 + bh / 2, 0.016);
        g.add(bar);
      }
    }
    batchStaticTree(g, "wall-decor-batch");
    if (p.ownedIndex !== undefined) g.userData.ownedIndex = p.ownedIndex;
    upper.add(g);
    count++;
  }
  return count;
}
