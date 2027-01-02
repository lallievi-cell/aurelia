import * as THREE from "three";
import { DOOR_WIDTH, WALL_THICKNESS, type ShellDoor } from "../engine/wallPlan.ts";
import { borderInk, borderUniforms, floorBorder, paintMedallion, roomFinishLevel } from "./floorProgression.ts";
import type { RoomType } from "../model.ts";
import { ROOM_ART } from "./direction.ts";
import { roomCharacter, type CharacterFamily } from "./roomProfile.ts";

// Original motifs cut in a 100 × 100 square. Reuse the silhouette in the
// enamel sign. The floor keeps the tile grain, daylight and contact shadows.
export const roomMotif = {
  hq: "M26 39 50 25 74 39ZM30 45H70M34 46V65M45 46V65M55 46V65M66 46V65M29 66H71M25 73H75",
  pilot: "M39 25H61M43 26V43L28 65Q25 72 34 72H66Q75 72 72 65L57 43V26M36 55Q43 51 50 55T64 55M44 63h1M54 46h.2",
  verification: "M38 29H29V75H70V29H61M39 25H60V36H39ZM37 54L46 63L62 46",
  qc: "M61 45A17 17 0 1 1 27 45A17 17 0 1 1 61 45M57 58L72 73M37 45L42 50 52 39",
  warehouse: "M28 37 50 26 72 37V62L50 74 28 62ZM28 37 50 49 72 37M50 49V74M39 32 61 43V54",
  discovery: "M49 73Q49 44 69 31M52 56C42 37 59 26 75 25 76 41 71 59 52 56ZM49 64C29 67 24 54 24 42 39 43 48 48 49 64Z",
  plant: "M34 32H66Q73 32 73 42V59Q73 68 66 68H34Q27 68 27 59V42Q27 32 34 32ZM34 33V67M66 33V67M43 32V25H57V32M43 45H57M43 54H57M38 69V74M62 69V74",
  pack: "M27 59H73A6 6 0 0 1 73 71H27A6 6 0 0 1 27 59ZM35 51V30H65V51ZM50 30V39M31 65h.2M50 65h.2M69 65h.2",
  cold: "M50 25V75M28 37 72 63M28 63 72 37M43 30 50 37 57 30M43 70 50 63 57 70M29 46 39 44 36 34M29 54 39 56 36 66M71 46 61 44 64 34M71 54 61 56 64 66",
  quarantine: "M50 25 70 33V47Q70 64 50 75 30 64 30 47V33ZM44 42V56M56 42V56",
  shipping: "M26 38H51V60H26M51 46H65L74 55V60H69M43 60H55M39 64A5 5 0 1 1 29 64A5 5 0 1 1 39 64M68 64A5 5 0 1 1 58 64A5 5 0 1 1 68 64M22 49H39",
  gown: "M38 33 46 27Q56 24 57 33 57 39 50 41V46L27 61Q23 66 30 67H70Q77 66 73 61L50 46",
  sterile: "M26 52Q48 50 50 26 52 50 74 52 52 54 50 76 48 54 26 52ZM65 25V37M59 31H71M30 63V73M25 68H35",
  stability: "M34 26H66M34 74H66M38 27V36L61 62V73M62 27V36L39 62V73M42 37H58M43 65H57",
  proto: "M28 62V38L48 26 68 38V62L48 74ZM28 38 48 50 68 38M48 50V74M61 28 72 39M71 27 60 38",
  devstudio: "M26 33H74V64H26ZM40 73H60M50 64V73M34 53 43 45 52 54 66 41",
  preclinical: "M32 70H68M46 69V61M31 58H56M39 45 50 26 61 32 50 51ZM59 40C78 45 73 65 51 66M38 50 45 54",
  phase1: "M27 47C18 27 42 21 50 36 58 21 82 27 73 47M21 53H39L45 44 52 61 58 51H79M34 60 50 74 66 60",
  phase23: "M27 66V51H37V66ZM45 66V39H55V66ZM63 66V27H73V66ZM25 74H75",
  regulatory: "M64 42A14 14 0 1 1 36 42A14 14 0 1 1 64 42M44 42 49 46 56 38M39 52 32 71 43 67 48 74 51 57M61 52 68 71 57 67 52 74",
  hr: "M57 38A7 7 0 1 1 43 38A7 7 0 1 1 57 38M36 68V61C36 47 64 47 64 61V68ZM31 41h.2M69 41h.2M24 64V59Q24 52 30 52M76 64V59Q76 52 70 52",
  meeting: "M28 31H61V55H43L31 64V55H28ZM38 43H51M69 42H74V65H69V73L56 65H49",
  lounge: "M32 48V39Q32 31 40 31H60Q68 31 68 39V48M27 63V46H36V54H64V46H73V66H27ZM34 66V72M66 66V72",
  classroom: "M25 35Q38 30 50 39 62 30 75 35V67Q62 62 50 71 38 62 25 67ZM50 39V70M33 45 41 47M59 47 67 45",
  canteen: "M26 60H74M30 60Q30 38 50 38 70 38 70 60M50 38V30M46 30H54M31 68H69",
  cafe: "M28 44H62V55Q62 68 45 68 28 68 28 55ZM62 46H68C79 46 76 59 63 59M28 74H69M39 36Q43 33 39 27M52 36Q56 33 52 27",
  wellness: "M50 71C30 71 24 58 24 43 38 45 50 54 50 71 50 54 62 45 76 43 76 58 70 71 50 71ZM39 48Q40 35 50 26 60 35 61 48",
  arcade: "M39 37H61Q71 37 76 61 76 72 65 66L58 59H42L35 66Q24 72 24 61 29 37 39 37ZM34 48H44M39 43V53M60 51h.2M66 45h.2",
  automation: "M36 50A6 6 0 1 1 24 50A6 6 0 1 1 36 50H42M58 50H64A6 6 0 1 1 76 50A6 6 0 1 1 64 50M43 40V60M50 32V68M57 40V60",
  energycenter: "M43 26H57V40H43ZM26 59H40V73H26ZM60 59H74V73H60ZM50 40V50M33 59V50H67V59",
  power: "M53 25 31 54H48L44 75 69 44H52Z",
  water: "M50 24Q68 45 68 55A18 18 0 1 1 32 55Q32 45 50 24ZM40 54Q40 62 48 64",
  workshop: "M54 37 62 45 74 34C79 49 68 59 55 56L37 74Q28 78 26 66L44 48C41 34 52 23 66 26Z",
} satisfies Record<RoomType, string>;

const surround = {
  office: "M50 6 63 18H82V37L94 50 82 63V82H63L50 94 37 82H18V63L6 50 18 37V18H37Z",
  utility: "M15 35V22L23 14H36M64 14H77L85 22V35M85 65V78L77 86H64M36 86H23L15 78V65",
  research: "M43 11A40 40 0 0 0 11 43M11 57A40 40 0 0 0 43 89M57 89A40 40 0 0 0 89 57M89 43A40 40 0 0 0 57 11M7 50h8M85 50h8M50 7V15M50 85V93",
  cleanroom: "M50 7 87 28V72L50 93 13 72V28Z",
  changing: "M12 30Q12 12 30 12H70Q88 12 88 30V70Q88 88 70 88H30Q12 88 12 70Z",
  logistics: "M13 34V15H32M68 15H87V34M87 66V85H68M32 85H13V66",
} satisfies Record<CharacterFamily, string>;

export function traceRoomMotif(ctx:CanvasRenderingContext2D,type:RoomType) {
  ctx.stroke(new Path2D(roomMotif[type]));
}

function paint(type:RoomType,level:1|2|3) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const ctx = tile.getContext("2d")!;
  const art = ROOM_ART[type], frame = new Path2D(surround[roomCharacter(type)!.family]);
  ctx.scale(2.56, 2.56);
  ctx.lineJoin = ctx.lineCap = "round";
  if(level>1)paintMedallion(ctx,type,level===3?3:2,new Path2D(roomMotif[type]));
  else for (const glint of [true,false]) {
    ctx.save();
    if (glint) ctx.translate(0, .95);
    ctx.strokeStyle = glint ? "#fff6cb" : art.sign;
    ctx.globalAlpha = glint ? .52 : .44;
    ctx.lineWidth = 2.4;
    ctx.stroke(frame);
    ctx.lineWidth = 5;
    traceRoomMotif(ctx,type);
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(tile);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {map, users:0};
}

const active = new Map<string,ReturnType<typeof paint>>();

// Orient the four distances in the doorway's frame. Z always measures
// distance from the entrance wall. Keep the falloff in metres when a room
// grows, independently of the tiled texture UVs and the inlay scale.
function skirting(geometry:THREE.BoxGeometry,width:number,depth:number,door?:ShellDoor) {
  const {position,normal}=geometry.attributes;
  const crosswise=door?.side==="E"||door?.side==="W";
  const dir=door?.side==="S"||door?.side==="E"?-1:1;
  const span=((crosswise?depth:width)-WALL_THICKNESS)/2;
  const reach=((crosswise?width:depth)-WALL_THICKNESS)/2;
  const distances=new THREE.BufferAttribute(new Float32Array(position.count*4).fill(1),4);
  for(let i=0;i<position.count;i++){
    if(normal.getY(i)<.99)continue;
    const across=crosswise?position.getZ(i):position.getX(i);
    const along=dir*(crosswise?position.getX(i):position.getZ(i));
    distances.setXYZW(i,span+across,span-across,reach+along,reach-along);
  }
  geometry.setAttribute("wallDistances",distances);
  return door?span+door.offset:-DOOR_WIDTH;
}

// Shade the wall-to-floor junctions and the fitted cabinet without a
// second plane, extra texture fetch or shadow caster in the cutaway.
const contactLight=`
{
  float jamb = max(0., ${DOOR_WIDTH*.5} - abs(vWallDist.x - openingCenter));
  float entrance = length(vec2(max(0.,vWallDist.z),jamb));
  vec2 nearestWall = min(vWallDist.xw,vec2(vWallDist.y,entrance));
  vec2 occlusion = 1.-smoothstep(0.,.61,nearestWall);
  float contact = occlusion.x + occlusion.y - .68*occlusion.x*occlusion.y;
  #if defined(USE_LIGHTMAP) && defined(RE_IndirectDiffuse)
    contact = max(contact, (1.-lightMapTexel.a)*2.);
  #endif
  reflectedLight.directDiffuse *= 1.-contact*vec3(.39,.34,.26);
  reflectedLight.indirectDiffuse *= 1.-contact*vec3(.20,.15,.09);
}
`;

/** One untiled inlay in physical coordinates. No extra layer of geometry
 * over paths or floor props. Lighting and shadows apply to the entire finish. */
export function applyRoomInlay(material:THREE.MeshStandardMaterial,geometry:THREE.BoxGeometry,type:RoomType,width:number,depth:number,requested=1,door?:ShellDoor) {
  if (!Object.hasOwn(roomMotif,type) || typeof Path2D === "undefined") return;
  const size = Math.min(3.55, Math.min(width, depth) * .54);
  const position = geometry.getAttribute("position"), normal = geometry.getAttribute("normal");
  const uv = new THREE.BufferAttribute(new Float32Array(position.count*2),2);
  for (let i=0;i<position.count;i++) {
    if (normal.getY(i)>.99) uv.setXY(i,.5+position.getX(i)/size,.5-position.getZ(i)/size);
  }
  geometry.setAttribute("inlayUv",uv);
  const opening=skirting(geometry,width,depth,door);
  const level=roomFinishLevel(type,requested);
  const key=type+":"+level;
  const slot = active.get(key) ?? paint(type,level);
  active.set(key,slot);
  slot.users++;
  function release(){
    material.removeEventListener("dispose", release);
    if (--slot.users === 0) {
      slot.map.dispose();
      active.delete(key);
    }
  }
  material.addEventListener("dispose",release);
  const border=level===1?undefined:floorBorder(type,level,width,depth,door);
  material.customProgramCacheKey=()=>border?"aurelia-room-border-2":"aurelia-room-inlay-2";
  material.onBeforeCompile = shader => {
    shader.uniforms.inlayMap = {value:slot.map};
    shader.uniforms.openingCenter = {value:opening};
    if(border){
      Object.assign(shader.uniforms,border);
      shader.vertexShader="varying vec3 vFloorPoint;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>", "$&\nvFloorPoint = vec3(position.xz,normal.y);");
      shader.fragmentShader=borderUniforms+shader.fragmentShader.replace("#include <color_fragment>","$&"+borderInk);
    }
    const varyings="varying vec2 vInlayUv; varying vec4 vWallDist;\n";
    shader.vertexShader = varyings+"attribute vec2 inlayUv; attribute vec4 wallDistances;\n" +
      shader.vertexShader.replace("#include <uv_vertex>", "$&\nvInlayUv = inlayUv; vWallDist = wallDistances;");
    shader.fragmentShader = varyings+"uniform sampler2D inlayMap; uniform float openingCenter;\n" +
      shader.fragmentShader.replace("#include <aomap_fragment>","$&"+contactLight).replace("#include <map_fragment>", `$&
        vec4 inlayInk = texture2D(inlayMap, vInlayUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, inlayInk.rgb, inlayInk.a);`);
  };
}
