import test from "node:test";
import assert from "node:assert/strict";
import {Box3, Raycaster, Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {ROOM_ART} from "../src/tycoon/art/direction.ts";
import {createRoomEnvelope, DOOR_WIDTH, SHELL_SIDES} from "../src/tycoon/art/roomEnvelope.ts";
import {ROOM_TILE_SIZE} from "../src/tycoon/engine/interiorGeometry.ts";
import {glazedWidth} from "../src/tycoon/engine/wallPlan.ts";

const {ROOMS, roomSizeAllowed, roomSizeLimits} = load("src/tycoon/model.ts");

// Include true extrema even for non-square maximum areas. HQ is fixed.
function testSizes(type) {
  const {minSide,maxSide} = roomSizeLimits(type), sizes = [];
  for (let w=minSide; w<=maxSide; w++) for (let h=minSide; h<=maxSide; h++) {
    if (roomSizeAllowed(type,{w,h})) sizes.push({w,h});
  }
  sizes.sort((a,b)=>a.w*a.h-b.w*b.h);
  const longest = sizes.reduce((a,b)=>a.w/a.h>b.w/b.h ? a : b);
  return new Set([sizes[0],sizes.at(-1),longest]);
}

test("G2.3 · even adjoining rooms keep the cornice, glass, door and cut ends on their own side", () => {
  const ray = new Raycaster(), bounds = new Box3(), eps = .00001;
  let cases = 0;
  for (const {type} of ROOMS) for (const {w,h} of testSizes(type)) {
    const width=w*ROOM_TILE_SIZE, depth=h*ROOM_TILE_SIZE;
    for (const [i,side] of SHELL_SIDES.entries()) {
      // Last or first real tile on the hosted edge, next to a corner.
      const offset = (i<2 ? -1 : 1) * ((i%2 ? depth : width)-ROOM_TILE_SIZE)/2;
      const level = i===0 ? 1 : 3;
      const shell = createRoomEnvelope({width,depth,roomType:type,accent:ROOM_ART[type].trim,
        height:1.65+.32*(level-1),level,door:{side,offset},online:true,windows:true});
      const {root} = shell, host = root.getObjectByName("envelope-"+side);
      const tag = type+" "+w+"×"+h+" "+side;
      try {
        // Raycast the wall's local geometry before applying world transforms.
        for (const x of [0,DOOR_WIDTH/2-.001,-DOOR_WIDTH/2+.001]) {
          ray.set(new Vector3(offset+x,1.42,.25),new Vector3(0,0,-1));
          assert.equal(ray.intersectObject(host,true).length,0,tag+" jamb");
        }
        // Includes raised + cut geometry. Keeping all four bounding planes
        // inside makes this independent of the neighbouring room's size.
        bounds.setFromObject(root);
        assert.ok(bounds.min.x>=-width/2-eps && bounds.max.x<=width/2+eps,tag+" east/west overhang");
        assert.ok(bounds.min.z>=-depth/2-eps && bounds.max.z<=depth/2+eps,tag+" north/south overhang");
        for (const pane of shell.glazing) {
          assert.ok(pane.width<=glazedWidth(ROOM_TILE_SIZE)+eps,tag+" reserved pier");
        }
        const angle=Math.PI/4+i*Math.PI/2;
        shell.setViewAngle(angle);
        assert.equal(root.userData.cutaways.length,2,tag);
        // A guest behind the far side must lower the shared wall, then
        // restore it after leaving. The doorway and plinth remain assembled.
        const z=(Math.cos(angle)>0 ? -1 : 1)*(depth/2+.22);
        const back=root.getObjectByName(z<0?"envelope-N":"envelope-S");
        assert.ok(shell.setViewAngle(angle,[new Vector3(0,.16,z)]),tag);
        assert.equal(back.getObjectByName("upper").visible,false,tag);
        assert.equal(back.getObjectByName("cutaway").visible,true,tag);
        assert.ok(shell.setViewAngle(angle),tag);
        assert.equal(back.getObjectByName("upper").visible,true,tag);
        cases++;
      } finally {
        const materials=new Set();
        root.traverse(m=>{
          if (!m.isMesh) return;
          if (m.isInstancedMesh) m.dispose();
          m.geometry.dispose();
          materials.add(m.material);
        });
        materials.forEach(m=>m.dispose());
      }
    }
  }
  assert.ok(cases>=ROOMS.length*4);
  console.log("G2.3 checked",cases,"room shells across",ROOMS.length,"room types");
});
