// G2.0. Exercise the live model factories without a WebGL context. Only JSON
// goes to stdout. This tool never writes to the catalogue or a save file.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Box3, OrthographicCamera, Vector3 } from "three";
import { load } from "./aurelia-test-loader.mjs";
import { STARTER_ASSETS, createStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS, createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { EQUIPMENT_FOOTPRINTS } from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import { ROOM_ART, ART_SCALE } from "../src/tycoon/art/direction.ts";
import { createRoomEnvelope } from "../src/tycoon/art/roomEnvelope.ts";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";
import { ROOM_SIGN_CODES } from "../src/tycoon/art/roomSignage.ts";
import { ROOM_EXAMPLES } from "../src/tycoon/art/roomExamples.ts";
import { roomExampleAsset } from "../src/tycoon/art/roomExampleAsset.ts";
import { roomFloorFinish } from "../src/tycoon/art/floorCharacter.ts";
import { TECHNOLOGY_PORTRAITS } from "../src/tycoon/art/technologyPortraits.ts";
import { RESEARCH_STATION_ART } from "../src/tycoon/art/researchArt.ts";
import { staffWorkMotion } from "../src/tycoon/art/staffWorkMotion.ts";
import { workContactApproach } from "../src/tycoon/art/staffWorkContact.ts";
import { createWallDecorPreview, createFloorDecorPreview, decorWallKind } from "../src/tycoon/art/roomDecor.ts";
import { DECOR_CATALOG, decorZoneBlock } from "../src/tycoon/engine/roomComfort.ts";
import { glossaryEntry } from "../src/tycoon/engine/glossary.ts";

const { ROOMS, GEAR, TECH, STAGE_LABEL, newGame } = load("src/tycoon/model.ts");
const { technologyDossier } = load("src/tycoon/engine/technologyDossier.ts");
const assets = { ...STARTER_ASSETS, ...PRODUCTION_ASSETS };
const ids = items => items.map(item => item.id);
const counts = (items, key) => Object.fromEntries(Object.entries(Object.groupBy(items, key)).map(([k,a]) => [k,a.length]));
const sameKeys = (list, map) => assert.deepEqual([...list].sort(), Object.keys(map).sort());
const roomTypes = ROOMS.map(r => r.type);
for (const map of [ROOM_ART,ROOM_SIGN_CODES,ROOM_EXAMPLES]) sameKeys(roomTypes, map);
assert.equal(Object.keys(assets).length,Object.keys(STARTER_ASSETS).length+Object.keys(PRODUCTION_ASSETS).length);
sameKeys(ids(GEAR),assets);
sameKeys(ids(GEAR),EQUIPMENT_FOOTPRINTS);
sameKeys(ids(TECH),TECHNOLOGY_PORTRAITS);

// Inspect the standard level-one shell independently of additional props.
// A cut wall must leave the opposite upper walls visible when the view turns.
function shell(def) {
  const view = createRoomEnvelope({roomType:def.type,width:def.w*ART_SCALE.tileReference,
    depth:def.h*ART_SCALE.tileReference,height:1.65,windows:true,online:true,accent:ROOM_ART[def.type].trim});
  try {
    const cuts = new Set();
    for (const degrees of [45,-45,-135,135]) {
      view.setViewAngle(degrees*Math.PI/180);
      const hidden = ["N","E","S","W"].filter(side => {
        const panel = view.root.getObjectByName("envelope-"+side)?.getObjectByName("upper");
        assert.ok(panel,def.type+" "+side);
        return !panel.visible;
      });
      assert.equal(hidden.length,2,def.type);
      cuts.add(hidden.join(""));
    }
    assert.equal(cuts.size,4,def.type);
    return view.root.userData.character;
  } finally {
    const resources = new Set();
    view.root.traverse(m => {
      if (!m.isMesh) return;
      if (m.isInstancedMesh) resources.add(m);
      resources.add(m.geometry);
      for (const mat of [m.material].flat()) resources.add(mat);
    });
    resources.forEach(o=>o.dispose());
  }
}

// Check actual furnished examples, including fit and duplicate limits.
const rooms = ROOMS.map(def => {
  const {type} = def;
  const sample = roomExampleAsset(def);
  const items = ROOM_EXAMPLES[type];
  const floor = roomFloorFinish(type,true);
  try {
    assert.deepEqual(sample.root.children.map(o => o.name),items);
    assert.ok(items.length >= 2 && items.length <= def.anchors,type);
    const boxes = [];
    for (const child of sample.root.children) {
      const item = GEAR.find(g => g.id === child.name);
      assert.equal(item?.room,type,child.name);
      assert.ok(items.filter(i => i === item.id).length <= (item.limit ?? Infinity));
      const box = new Box3().setFromObject(child,true);
      assert.ok(!box.isEmpty() && boxes.every(b => !b.intersectsBox(box)),child.name);
      for (const [axis,n] of [["x",def.w],["z",def.h]]) {
        const half = n*ART_SCALE.tileReference/2-.13;
        assert.ok(Math.max(-box.min[axis],box.max[axis]) <= half,child.name);
      }
      boxes.push(box);
    }
    return { type, family:shell(def), sign:ROOM_SIGN_CODES[type], finish:floor.surface ?? floor.finish, items };
  } finally { sample.dispose(); }
});

// A changed light is a state signal, not movement. Compare transforms of
// visible meshes separately from their material and visibility changes.
function sample(asset,state,time) {
  asset.pose(state,time);
  asset.root.updateMatrixWorld(true);
  const transforms = [], surfaces = [];
  let triangles = 0;
  asset.root.traverseVisible(o => {
    if (!o.isMesh) return;
    const geo = o.geometry;
    const n = (geo.index ?? geo.attributes.position).count/3;
    triangles += n*(o.isInstancedMesh ? o.count : 1);
    transforms.push(o.matrixWorld.elements);
    surfaces.push([o.id, ...[o.material].flat().map(m => [m.color,m.emissive,m.emissiveIntensity])]);
  });
  assert.ok(triangles > 0 && Number.isInteger(triangles),asset.root.name);
  return { triangles, transforms:JSON.stringify(transforms), surfaces:JSON.stringify(surfaces) };
}

const gear = [];
for (const { id, room, maxLevel } of GEAR) {
  assert.equal(assets[id].room,room,id);
  assert.equal(assets[id].maxLevel,maxLevel,id);
  assert.equal(EQUIPMENT_FOOTPRINTS[id].length,maxLevel,id);
  for (let level=1;level<=maxLevel;level++) {
    // Match the material cases in aurelia-equipment-footprints.mjs.
    for (const mat of id==="scaffale" ? ["api","solvent","eccipient"] : [undefined]) {
      const model = Object.hasOwn(STARTER_ASSETS,id) ? createStarterAsset(id,level) : createProductionAsset(id,level,mat);
      const {asset,stats} = batchEquipment(model);
      try {
        const idle = sample(asset,"idle",0);
        const offline = sample(asset,"offline",0);
        const a = sample(asset,"working",.44), b = sample(asset,"working",1.52);
        const size = new Box3().setFromObject(asset.root,true).getSize(new Vector3());
        assert.ok(size.toArray().every(n => Number.isFinite(n) && n>0),id);
        gear.push({ id,room,level,mat,triangles:idle.triangles,parts:stats.drawParts,
          gesture:staffWorkMotion("working",id),approach:!!workContactApproach(id,asset.root),
          threeSignals:new Set([idle.surfaces,offline.surfaces,a.surfaces]).size===3,
          moving:a.transforms!==b.transforms });
      } finally { asset.dispose(); }
    }
  }
}

function portrait(spec) {
  assert.ok(spec.props.length>0);
  for (const {id,level=1} of spec.props) {
    assert.ok(assets[id] && Number.isInteger(level) && level>=1 && level<=assets[id].maxLevel,id);
  }
  return ids(spec.props);
}

const game = newGame("Controllo G2.0","sintesi",2);
const nodes = TECH.map(({id}) => {
  const {unlocks} = technologyDossier(game,id);
  for (const u of unlocks) {
    if (u.kind==="equipment" || u.kind==="upgrade") portrait({props:[{id:u.assetId,level:u.level}]});
    if (u.kind==="room") assert.ok(ROOM_EXAMPLES[u.roomType],u.id);
    if (u.kind==="decor") assert.ok(DECOR_CATALOG.some(d => "decor-"+d.id===u.id),u.id);
  }
  return { id,props:portrait(TECHNOLOGY_PORTRAITS[id]),unlocks };
});
const rewards = nodes.flatMap(n=>n.unlocks);
assert.equal(new Set(ids(rewards)).size,rewards.length);
const expected = new Map([
  ...ROOMS.map(r => ["room-"+r.type,r.tech]),
  ...DECOR_CATALOG.map(d => ["decor-"+d.id,d.tech]),
  ...GEAR.map(g => ["gear-"+g.id,g.tech]),
  ...GEAR.flatMap(g => Object.entries(g.levelTech ?? {}).map(([n,t])=>["upgrade-"+g.id+"-"+n,t])),
]);
for (const [key,tech] of expected) if (tech) {
  assert.ok(nodes.some(n => n.id===tech && n.unlocks.some(u=>u.id===key)),key);
}
for (const spec of Object.values(RESEARCH_STATION_ART)) portrait(spec);

// Mid-game canvas heights in CSS px, excluding the HUD and event strip.
// Pass --frames with the JSON output of g20-visual to audit a later build.
const input = process.argv.indexOf("--frames");
const frames = input<0 ? null : JSON.parse(readFileSync(process.argv[input+1],"utf8"));
function framing(roomType) {
  if (!frames) return [["phone",618,17],["wide",561,8]].flatMap(([format,h,detail]) =>
    [6.5,detail,26,52].map(zoom=>({format,h,zoom})));
  const selected = frames.filter(f=>f.id==="mid" && f.degrees===45 &&
    ["near-0","play-0","far-0",roomType+"-0"].includes(f.name));
  assert.ok(selected.length>0,"Expected mid-game G2.0 captures");
  return selected.map(({format,h,zoom})=>({format,h,zoom}));
}

// Project one live indicator mesh, not the surrounding sign. Use the
// orthographic framing from g20-visual, without occlusion or postprocessing.
function markerSizes(root,count,roomType) {
  root.updateMatrixWorld(true);
  const lights = [];
  root.traverseVisible(o => {
    if (o.isMesh && o.material.color?.getHex()===0x6ef0ce) lights.push(o);
  });
  assert.equal(lights.length,count,root.name);
  const lamp = lights[0], attr = lamp.geometry.attributes.position;
  const offset = cameraOffset(Math.PI/4);
  return framing(roomType).map(({format,h,zoom})=>{
    const camera = new OrthographicCamera(-1,1,1,-1,.01,100);
    camera.position.copy(offset);
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const box = new Box3(), point = new Vector3();
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i).applyMatrix4(lamp.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      box.expandByPoint(point);
    }
    const size = box.getSize(point).multiplyScalar(h/zoom);
    return {format,h,zoom,width:+size.x.toFixed(2), height:+size.y.toFixed(2)};
  });
}

// Preview every decor id in a compatible room. The two signals from M5b.1
// are dynamic on the campus but illustrated by fixed examples in the shop.
const decor = DECOR_CATALOG.map((d,index) => {
  const roomType = roomTypes.find(t=>!decorZoneBlock(t,d));
  assert.ok(roomType,d.id);
  const kind = decorWallKind(d.id);
  assert.equal(!!kind,d.placement==="wall",d.id);
  const opts = { roomType,width:9.6,depth:9.6,height:2,windows:false,occupied:[],networkKw:5,serviceStops:2 };
  const art = kind ? createWallDecorPreview(kind,opts,true) : createFloorDecorPreview(d.id,roomType,true);
  try {
    assert.ok(art && !new Box3().setFromObject(art.root,true).isEmpty(),d.id);
    let indicator;
    if (kind==="networkMap" || kind==="serviceKeys") {
      const count = kind==="networkMap" ? opts.networkKw : opts.serviceStops;
      assert.equal(art.root.children[0].userData.signal,count);
      indicator = markerSizes(art.root,count,roomType);
    }
    return {id:d.id,placement:d.placement,index,cost:d.cost,indicator,
      type:d.weight>0 ? "comfort" : d.category==="ordine" ? "support" : "decor"};
  } finally { art?.dispose(); }
});

// Validate IDs and dimensions of the stored thumbnails, not pixel freshness.
const qcDir = new URL("../src/tycoon/art/qc-catalog/",import.meta.url);
const qc = readdirSync(qcDir).filter(f=>f.endsWith(".png")).map(f=>f.slice(0,-4)).sort();
assert.deepEqual(qc,ids(GEAR.filter(g=>g.room==="qc")).sort());
for (const id of qc) {
  const png = readFileSync(new URL(id+".png",qcDir));
  assert.equal(png.toString("ascii",12,16),"IHDR");
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[240,180]);
}
const atlas = readFileSync(new URL("../src/components/atelier/decor.webp",import.meta.url));
assert.equal(atlas.toString("ascii",8,16),"WEBPVP8X");
const dimensions = [atlas.readUIntLE(24,3)+1,atlas.readUIntLE(27,3)+1];
assert.deepEqual(dimensions,[9*192,Math.ceil(decor.length/9)*192]);
const base = gear.filter(g=>g.level===1 && (!g.mat || g.mat==="api"));
const nodeModels = new Set(nodes.flatMap(n=>n.props));
const examples = new Set(rooms.flatMap(r=>r.items));
const summary = {
  rooms:rooms.length, wallFamilies:counts(rooms,r=>r.family), floorFamilies:counts(rooms,r=>r.finish), examples:examples.size,
  omittedFromRoomExamples:ids(base.filter(g=>!examples.has(g.id))),
  gear:GEAR.length, levels:GEAR.reduce((n,g)=>n+g.maxLevel,0), variants:gear.length,
  states:gear.filter(g=>g.threeSignals).length, missingStateSignals:ids(gear.filter(g=>!g.threeSignals)),
  moving:base.filter(g=>g.moving).length, fixed:ids(base.filter(g=>!g.moving)),
  gestures:counts(base,g=>g.gesture ?? "other"), approaches:ids(base.filter(g=>g.approach)),
  heaviestIdle:gear.toSorted((a,b)=>b.triangles-a.triangles).slice(0,5),
  technology:TECH.length, edges:TECH.reduce((n,t)=>n+t.need.length,0), portraits:nodeModels.size,
  unlocks:counts(rewards,u=>u.kind), research:Object.keys(RESEARCH_STATION_ART).length,
  noStationPortrait:Object.keys(STAGE_LABEL).filter(stage=>!RESEARCH_STATION_ART[stage]),
  decor:counts(decor,d=>d.type), placement:counts(decor,d=>d.placement),dimensions,qc,
  glossary:glossaryEntry("arredi-supporti")?.numbers,
  networkSignals:decor.filter(d=>d.indicator),
  network:gear.filter(g=>["console-rete","ripartitore","terminale-manutenzioni"].includes(g.id)),
};
console.log(JSON.stringify(process.argv.includes("--full") ? {summary,rooms,gear,nodes,decor} : summary,null,2));
