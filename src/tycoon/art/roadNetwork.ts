/** Single source of truth for the G3.2 Riviera road network and three tree-lined roundabouts.
 * Consumed by avenueMotion.ts, avenue.ts, roadDetails.ts, threeCampus.ts, belvedere.ts,
 * landscape.ts, coastProfile.ts, and tests. World-space metres (X east, Z south). */

export const ROAD_WIDTH = 5.4;
export const ROAD_HALF = ROAD_WIDTH * 0.5;
export const LANE_OFFSET = 1.35;
export const ROAD_LEVEL = -0.16;

export interface RoundaboutSpec {
  id: "sw" | "se" | "ne";
  x: number;
  z: number;
  rIn: number;
  rLane: number;
  rOut: number;
  rCurb: number;
  rFlare: number;
}

export interface RoadLayout {
  w: number;
  d: number;
  hw: number;
  hd: number;
  roadX: number;
  roadZ: number;
  /** Straight south asphalt deck spanning between SW and SE roundabouts (no dead-end stub). */
  southDeck: { x0: number; x1: number; z: number; length: number; centerX: number };
  /** Straight east asphalt deck spanning between NE and SE roundabouts (no dead-end stub). */
  eastDeck: { z0: number; z1: number; x: number; length: number; centerZ: number };
  /** SE Belvedere roundabout with olive tree island. */
  se: RoundaboutSpec & {
    beta: number;
    dx: number;
    xIn: number;
    zOut: number;
    rNw: number;
    nwZStart: number;
    nwXEnd: number;
  };
  /** SW lighthouse-side turnaround roundabout. */
  sw: RoundaboutSpec & { alpha: number; dx: number; xJoin: number };
  /** NE village-side turnaround roundabout with footpath link to Borgo. */
  ne: RoundaboutSpec & { alpha: number; dx: number; zJoin: number };
  roundabouts: [RoundaboutSpec, RoundaboutSpec, RoundaboutSpec];
}

export function roadLayout(w: number, d: number): RoadLayout {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const roadX = hw + 4.2;
  const roadZ = hd + 4.2;

  // SE roundabout (centered slightly SE of the two road axes for smooth entry/exit flares
  // while leaving a crisp diagonal promenade link to the Belvedere terrace at (hw+8.94, hd+8.94)).
  const seRIn = 1.65;
  const seRLane = 3.10;
  const seROut = 4.55;
  const seRCurb = 4.80;
  const seRFlare = 2.0;
  const seX = hw + 5.0;
  const seZ = hd + 5.0;
  const seDz = roadZ + LANE_OFFSET + seRFlare - seZ; // 2.55
  const seSum = seRLane + seRFlare; // 5.10
  const seDx = Math.sqrt(seSum * seSum - seDz * seDz); // 4.4167...
  const beta = Math.asin(seDx / seSum); // PI / 3
  const seXIn = seX - seDx;
  const seZOut = seZ - seDx;
  const rNw = 2.0;
  const nwZStart = roadZ - LANE_OFFSET - rNw; // hd + 0.85
  const nwXEnd = roadX - LANE_OFFSET - rNw; // hw + 0.85

  // SW and NE turnaround roundabouts replace the dead-end capsule stubs.
  const endRIn = 1.35;
  const endRLane = 2.75;
  const endROut = 4.15;
  const endRCurb = 4.40;
  const endRFlare = 2.0;
  const endDz = LANE_OFFSET + endRFlare; // 3.35
  const endSum = endRLane + endRFlare; // 4.75
  const endDx = Math.sqrt(endSum * endSum - endDz * endDz); // 3.3675...
  const alpha = Math.asin(endDx / endSum);
  const swX = -hw - 10.6;
  const neZ = -hd - 10.6;

  const sw: RoadLayout["sw"] = {
    id: "sw",
    x: swX,
    z: roadZ,
    rIn: endRIn,
    rLane: endRLane,
    rOut: endROut,
    rCurb: endRCurb,
    rFlare: endRFlare,
    alpha,
    dx: endDx,
    xJoin: swX + endDx,
  };
  const ne: RoadLayout["ne"] = {
    id: "ne",
    x: roadX,
    z: neZ,
    rIn: endRIn,
    rLane: endRLane,
    rOut: endROut,
    rCurb: endRCurb,
    rFlare: endRFlare,
    alpha,
    dx: endDx,
    zJoin: neZ + endDx,
  };
  const se: RoadLayout["se"] = {
    id: "se",
    x: seX,
    z: seZ,
    rIn: seRIn,
    rLane: seRLane,
    rOut: seROut,
    rCurb: seRCurb,
    rFlare: seRFlare,
    beta,
    dx: seDx,
    xIn: seXIn,
    zOut: seZOut,
    rNw,
    nwZStart,
    nwXEnd,
  };

  // Straight decks terminate cleanly inside the roundabout rings (no stubs past SE).
  const southX0 = sw.x;
  const southX1 = se.x - 1.5;
  const eastZ0 = ne.z;
  const eastZ1 = se.z - 1.5;

  return {
    w,
    d,
    hw,
    hd,
    roadX,
    roadZ,
    southDeck: {
      x0: southX0,
      x1: southX1,
      z: roadZ,
      length: southX1 - southX0,
      centerX: (southX0 + southX1) * 0.5,
    },
    eastDeck: {
      z0: eastZ0,
      z1: eastZ1,
      x: roadX,
      length: eastZ1 - eastZ0,
      centerZ: (eastZ0 + eastZ1) * 0.5,
    },
    se,
    sw,
    ne,
    roundabouts: [sw, se, ne],
  };
}

/** True when (x, z) sits within the paved carriageway (straight decks or roundabout rings,
 * strictly outside central islands). Used by mechanical clearance tests. */
export function isOnPavedRoad(w: number, d: number, x: number, z: number, margin = 0): boolean {
  const net = roadLayout(w, d);
  for (const rb of net.roundabouts) {
    const dist = Math.hypot(x - rb.x, z - rb.z);
    if (dist >= rb.rIn + margin && dist <= rb.rOut - margin) return true;
  }
  if (
    x >= net.sw.xJoin - 0.1 &&
    x <= net.se.xIn + 0.1 &&
    Math.abs(z - net.roadZ) <= ROAD_HALF - margin
  ) {
    return true;
  }
  if (
    z >= net.ne.zJoin - 0.1 &&
    z <= net.se.zOut + 0.1 &&
    Math.abs(x - net.roadX) <= ROAD_HALF - margin
  ) {
    return true;
  }
  // Check the corner slip lane apron between the inner road edges and the SE island.
  if (
    x >= net.hw + 1.5 + margin &&
    x <= net.roadX + ROAD_HALF - margin &&
    z >= net.hd + 1.5 + margin &&
    z <= net.roadZ + ROAD_HALF - margin
  ) {
    const distSe = Math.hypot(x - net.se.x, z - net.se.z);
    if (distSe >= net.se.rIn + margin) return true;
  }
  // Straight deck bounds approaching roundabouts inside the flares.
  if (x >= net.southDeck.x0 && x <= net.southDeck.x1 && Math.abs(z - net.roadZ) <= ROAD_HALF - margin) {
    if (Math.hypot(x - net.sw.x, z - net.sw.z) >= net.sw.rIn + margin && Math.hypot(x - net.se.x, z - net.se.z) >= net.se.rIn + margin) {
      return true;
    }
  }
  if (z >= net.eastDeck.z0 && z <= net.eastDeck.z1 && Math.abs(x - net.roadX) <= ROAD_HALF - margin) {
    if (Math.hypot(x - net.ne.x, z - net.ne.z) >= net.ne.rIn + margin && Math.hypot(x - net.se.x, z - net.se.z) >= net.se.rIn + margin) {
      return true;
    }
  }
  return false;
}

/** True when (x, z) is outside all three roundabout outer curbs plus optional pad. */
export function clearsRoundabouts(w: number, d: number, x: number, z: number, pad = 0): boolean {
  const net = roadLayout(w, d);
  for (const rb of net.roundabouts) {
    if (Math.hypot(x - rb.x, z - rb.z) < rb.rCurb + pad) return false;
  }
  return true;
}
