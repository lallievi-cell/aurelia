import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {equipmentPose}=load("src/tycoon/engine/equipmentPlacement.ts"),{campusNavigation}=load("src/tycoon/engine/navigation.ts");
const apply=v=>{assert.equal(typeof v,"object",String(v));return v;};
export function shift(){
 const {game,errors}=sim.setupPilot(m.newGame("Riviera Due","sintesi",2));
 assert.deepEqual(errors,[]);
 let g=game;g.cash=1e7;g.guideHidden=true;g.tech.push("gmp","turni","scoperta");
 const lab=g.rooms.find(r=>r.type==="pilot").id;
 g=apply(m.installGear(g,lab,1,"cappa"));
 const idle=m.tick(g);
 const second=idle.candidates.find(s=>s.role==="operator").id;
 g=apply(m.hire(idle,second));
 g=apply(m.upgradeRoom(g,lab));g=apply(m.upgradeRoom(g,lab));g=apply(m.assign(g,second,lab));
 g=m.tick(g);
 const pair=g;
 g=apply(m.acceptOffer(g,g.offers.find(o=>o.intro).id));
 const working=m.tick(g);
 const room=idle.rooms.find(r=>r.id===lab);
 const pose=equipmentPose(room,1,campusNavigation(idle).doors.get(lab));
 const rotated=apply(m.moveEquipment(idle,lab,1,{...pose,turn:1}));
 const offline=structuredClone(rotated);
 offline.rooms.find(r=>r.id===lab).fault=1;
 const desk=apply(m.placeRoom(idle,"discovery",0,5));
 const transfer=apply(m.assign(desk,"p2",desk.rooms.find(r=>r.type==="discovery").id));
 return {idle,pair,working,next:m.tick(working),rotated,offline,desk,transfer};
}
