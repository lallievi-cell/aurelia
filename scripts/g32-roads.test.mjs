import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Raycaster, Texture, Vector3 } from "three";
import { roadLayout, isOnPavedRoad, clearsRoundabouts, ROAD_LEVEL } from "../src/tycoon/art/roadNetwork.ts";
import { avenuePath, createAvenueMotion, createAvenueSession } from "../src/tycoon/art/avenueMotion.ts";
import { createAvenue } from "../src/tycoon/art/avenue.ts";
import { createRoadDetails } from "../src/tycoon/art/roadDetails.ts";
import { createBelvedere } from "../src/tycoon/art/belvedere.ts";
import { createEntrance, createParking, createUtilityYard, exteriorSitePlan } from "../src/tycoon/art/exteriorArchitecture.ts";
import { islandElevation, ISLAND_BASE_Y } from "../src/tycoon/art/coastProfile.ts";

const maps = [[48, 38.4], [76.8, 57.6]];
const vehicles = ["van", "car", "shuttle"];

test("G3.2 · avenuePath forms a C1 closed loop over three roundabouts with full corner clearance", (t) => {
  for (const [w, d] of maps) {
    const net = roadLayout(w, d);
    const road = avenuePath(w, d);
    const start = road.sample(0);
    const end = road.sample(road.length);
    assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 1e-6, "loop closure");
    const dyaw = Math.abs(Math.atan2(Math.sin(end.yaw - start.yaw), Math.cos(end.yaw - start.yaw)));
    assert.ok(dyaw < 1e-5, "yaw continuity");

    let minIslandClear = Infinity;
    for (let s = 0; s <= road.length; s += 0.04) {
      const p = road.sample(s);
      const next = road.sample(s + 0.01);
      assert.ok(Math.hypot(next.x - p.x, next.z - p.z) <= 0.0101, "arc-length param");
      assert.ok((next.x - p.x) * Math.sin(p.yaw) + (next.z - p.z) * Math.cos(p.yaw) > 0.0098, "forward tangent");

      for (const u of [-0.66, 0.66]) {
        for (const v of [-1.36, 1.36]) {
          const px = p.x + Math.sin(p.yaw) * v + Math.cos(p.yaw) * u;
          const pz = p.z + Math.cos(p.yaw) * v - Math.sin(p.yaw) * u;
          assert.ok(isOnPavedRoad(w, d, px, pz, 0), `corner off road at s=${s.toFixed(2)} (${px.toFixed(2)},${pz.toFixed(2)})`);
          for (const rb of net.roundabouts) {
            minIslandClear = Math.min(minIslandClear, Math.hypot(px - rb.x, pz - rb.z) - rb.rIn);
          }
        }
      }
    }
    assert.ok(minIslandClear > 0.35, `island clearance ${minIslandClear.toFixed(3)}`);
    t.diagnostic(`${w}x${d}: length=${road.length.toFixed(2)}, minIslandClear=${minIslandClear.toFixed(3)}`);
  }
});

test("G3.2 · no road deck or paint stubs remain past the SE roundabout", () => {
  for (const [w, d] of maps) {
    const net = roadLayout(w, d);
    assert.ok(net.southDeck.x1 < net.se.x + net.se.rCurb);
    assert.ok(net.eastDeck.z1 < net.se.z + net.se.rCurb);
    assert.ok(net.southDeck.x0 <= net.sw.x + 1e-6);
    assert.ok(net.eastDeck.z0 <= net.ne.z + 1e-6);

    const paint = createRoadDetails(w, d);
    assert.equal(paint.children.length, 2);
    for (const mesh of paint.children) {
      const g = mesh.geometry;
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        assert.ok(y > ROAD_LEVEL && y < -0.14, `paint y=${y}`);
        assert.ok(x <= net.se.x + net.se.rOut + 0.02, `east stub paint at x=${x}`);
        assert.ok(z <= net.se.z + net.se.rOut + 0.02, `south stub paint at z=${z}`);
        assert.ok(isOnPavedRoad(w, d, x, z, -0.02), `paint off road at (${x.toFixed(2)},${z.toFixed(2)})`);
      }
      g.dispose();
      mesh.material.dispose();
    }
  }
});

test("G3.2 · roundabout asphalt, islands, NE Borgo footpath and SE Belvedere diagonal are seated cleanly", () => {
  for (const [w, d] of maps) {
    const net = roadLayout(w, d);
    // Flat -0.32 elevation under all three roundabouts, NE footpath bridge, and Belvedere diagonal.
    for (const rb of net.roundabouts) {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r = rb.rCurb + 0.4;
        assert.ok(Math.abs(islandElevation(w, d, rb.x + Math.cos(a) * r, rb.z + Math.sin(a) * r) - ISLAND_BASE_Y) < 1e-4);
      }
    }
    const bridgeX = (net.hw - 2.25 + (net.ne.x - net.ne.rCurb)) * 0.5;
    assert.ok(Math.abs(islandElevation(w, d, bridgeX, net.ne.z) - ISLAND_BASE_Y) < 1e-4);
    assert.ok(Math.abs(islandElevation(w, d, net.hw + 8.94, net.hd + 8.94) - ISLAND_BASE_Y) < 1e-4);

    // clearsRoundabouts keeps vegetation outside outer curb + pad.
    for (const rb of net.roundabouts) {
      assert.equal(clearsRoundabouts(w, d, rb.x, rb.z, 0), false);
      assert.equal(clearsRoundabouts(w, d, rb.x + rb.rCurb + 0.8, rb.z, 0.5), true);
    }

    // Verify avenue creates the exact 2 roundabout meshes within tight budgets.
    const entrance = createEntrance(exteriorSitePlan(w, d).entrance);
    const asphalt = new Texture();
    asphalt.repeat.set(net.southDeck.length / 4.5, 5.4 / 4.5);
    const view = createAvenue(w, d, entrance, createAvenueSession(), asphalt);
    try {
      const surface = view.root.getObjectByName("aurelia-apron-asphalt");
      const rims = view.root.getObjectByName("aurelia-turning-aprons");
      assert.ok(surface && rims);
      let calls = 0, triangles = 0;
      view.root.traverse((m) => {
        if (!m.isMesh) return;
        calls++;
        const copies = m.isInstancedMesh ? m.count : 1;
        triangles += copies * (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      });
      assert.ok(calls <= 26 && triangles <= 10500, `${calls} calls, ${triangles} triangles`);
      const box = new Box3().setFromObject(rims);
      assert.ok(box.min.x <= net.sw.x - net.sw.rCurb + 0.2);
      assert.ok(box.min.z <= net.ne.z - net.ne.rCurb + 0.2);
      assert.ok(box.max.x >= net.se.x + net.se.rCurb - 0.2);
      assert.ok(box.max.z >= net.se.z + net.se.rCurb - 0.2);
    } finally {
      asphalt.dispose();
      const gs = new Set(), ms = new Set();
      for (const root of [view.root, entrance]) root.traverse((o) => {
        if (!o.isMesh) return;
        if (o.isInstancedMesh) o.dispose();
        gs.add(o.geometry); ms.add(o.material);
      });
      for (const r of [...gs, ...ms]) r.dispose();
    }

    // Belvedere diagonal promenade links SE roundabout directly to the terrace corner.
    const plaza = createBelvedere(w, d);
    plaza.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(0, 20, 0), new Vector3(0, -1, 0));
    try {
      for (let i = 0; i <= 6; i++) {
        const s = 8.45 + i * 0.21;
        ray.ray.origin.set(plaza.position.x + s, 20, plaza.position.z + s);
        const hits = ray.intersectObject(plaza.children[0], false);
        assert.ok(hits.length > 0, `gap in diagonal promenade at s=${s}`);
        const y = hits[0].point.y - plaza.position.y;
        assert.ok(y > -0.02 && y < 0.05, `diagonal y=${y}`);
      }
    } finally {
      for (const m of plaza.children) { m.geometry.dispose(); m.material.dispose(); }
    }
  }
});

test("G3.2 · parking and utility yard upgrades stay within combined draw-call budget", () => {
  const plan = exteriorSitePlan(48, 38.4);
  const parking = createParking(plan.parking, plan.driveway);
  const utilities = createUtilityYard(plan.utilities);
  try {
    let pCalls = 0, uCalls = 0;
    parking.traverse((o) => { if (o.isMesh) pCalls++; });
    utilities.traverse((o) => { if (o.isMesh) uCalls++; });
    assert.ok(parking.getObjectByName("aurelia-parking-landscape"));
    assert.ok(utilities.getObjectByName("aurelia-utilities-screen"));
    assert.ok(pCalls <= 22 && uCalls <= 23 && pCalls + uCalls <= 45, `parking=${pCalls} utilities=${uCalls}`);
  } finally {
    const gs = new Set(), ms = new Set();
    for (const root of [parking, utilities]) root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh) o.dispose();
      gs.add(o.geometry); ms.add(o.material);
    });
    for (const r of [...gs, ...ms]) r.dispose();
  }
});

test("G3.2 · three vehicles circulate cleanly around all roundabouts without stalling", () => {
  for (const [w, d] of maps) {
    const sim = createAvenueMotion(w, d);
    let last = sim.snapshot(), between = Infinity, walker = Infinity, stall = 0;
    for (let i = 0; i < 60 * 360; i++) {
      if (i % (37 * 60) === 0) sim.request(i / 60);
      sim.advance(1 / 60);
      const s = sim.snapshot();
      if (vehicles.some((n) => !s[n].speed)) stall++; else stall = 0;
      assert.ok(stall < 60 * 8, "stalled traffic");
      for (let k = 0; k < 3; k++) {
        const a = s[vehicles[k]], b = s[vehicles[(k + 1) % 3]];
        between = Math.min(between, Math.hypot(a.x - b.x, a.z - b.z));
        walker = Math.min(walker, Math.hypot(s.pedestrian.x - a.x, s.pedestrian.z - a.z));
        assert.ok(last[vehicles[k]].speed - a.speed < 0.09);
      }
      last = s;
    }
    assert.ok(between > 2.65 && walker > 2.3);
    assert.ok(last.shuttle.distance > 4 * sim.road.length);
  }
});
