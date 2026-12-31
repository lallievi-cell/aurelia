import { roadLayout } from "./roadNetwork.ts";

/** Shared organic coastline, rockiness and exterior micro-elevation for G3.1.
 * Single source of truth consumed by parkIsland(), lakeWater.ts and perimeterLayout().
 * All coordinates are world-space metres (X east, Z south). Zero gameplay effects. */

export const ISLAND_BASE_Y = -0.32;
export const ISLAND_BASE_RADIUS = 20;

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function lobe(theta: number, center: number, width: number): number {
  const d = angleDiff(theta, center);
  return Math.exp(-(d * d) / (2 * width * width));
}

export interface CoastMetrics {
  /** Distance from the inner rounded-rect box (cx, cz) to the grass lip. */
  radius: number;
  /** Signed radial offset relative to ISLAND_BASE_RADIUS (20). */
  deltaR: number;
  /** 0 = sandy cove beach, 1 = stratified limestone headland cliff. */
  rockiness: number;
  /** Width of the beach/cliff transition down to wet shoreline under the lake. */
  bankWidth: number;
  /** 1 along the straight west lakefront quay, 0 elsewhere. */
  quayMask: number;
  /** Normalized coastal azimuth in [-PI, PI], consistent across 20x16 and 32x24. */
  theta: number;
}

/** Shared coastal silhouette in world coordinates (px = X, pz = Z). */
export function coastMetrics(w: number, d: number, px: number, pz: number): CoastMetrics {
  const cx = w * 0.5 + 3;
  const cz = d * 0.5 + 3;
  const theta = Math.atan2(pz / (cz + ISLAND_BASE_RADIUS), px / (cx + ISLAND_BASE_RADIUS));

  // Keep the west lakefront quay straight and flush at R = 20 so stairs, wall and boats align.
  const quayX = smoothstep(-w * 0.5 - 10, -w * 0.5 - 18, px);
  const quayZ = 1 - smoothstep(d * 0.5 - 1.5, d * 0.5 + 2.2, Math.abs(pz));
  const quayMask = quayX * quayZ;
  const free = 1 - quayMask;

  // Named coves and headlands framed around the existing Riviera landmarks.
  const nwCape = lobe(theta, -2.38, 0.27);
  const villageBeach = lobe(theta, -1.55, 0.34);
  const villagePoint = lobe(theta, -1.08, 0.20);
  const millChannel = lobe(theta, -0.74, 0.19);
  const eastPoint = lobe(theta, -0.26, 0.18);
  const millBay = lobe(theta, 0.16, 0.23);
  const belvedereCape = lobe(theta, 0.72, 0.25);
  const seCove = lobe(theta, 1.06, 0.18);
  const parkBeach = lobe(theta, 1.38, 0.26);
  const lightCove = lobe(theta, 1.96, 0.24);
  const lightCape = lobe(theta, 2.48, 0.24);

  const ripple = 0.48 * Math.sin(5 * theta + 0.7) + 0.28 * Math.cos(8 * theta - 1.1);

  let deltaR =
    (4.6 * nwCape +
      1.1 * villageBeach +
      3.3 * villagePoint -
      1.4 * millChannel +
      1.7 * eastPoint -
      2.1 * millBay +
      3.6 * belvedereCape -
      1.4 * seCove +
      2.3 * parkBeach -
      2.5 * lightCove +
      3.3 * lightCape +
      ripple) *
    free;

  // Keep comfortable lawn/beach behind the lakeside village.
  const behindVillage =
    (1 - smoothstep(w * 0.5 - 3, w * 0.5 + 2, Math.abs(px))) *
    smoothstep(-d * 0.5 - 4, -d * 0.5 - 12, pz);
  deltaR = lerp(deltaR, Math.max(-0.2, deltaR), behindVillage);

  let rock =
    (1.0 * nwCape +
      0.85 * villagePoint +
      0.25 * millChannel +
      0.82 * eastPoint +
      0.95 * belvedereCape +
      0.05 * seCove +
      0.95 * lightCape) *
    free;
  rock = clamp01(rock);

  let bankWidth = lerp(3.65, 2.45, rock);
  // On the straight east run, leave clear deep water for the sailing dinghy (x > w/2 + 26.4).
  const eastRun =
    smoothstep(w * 0.5 + 2, w * 0.5 + 10, px) *
    (1 - smoothstep(d * 0.5 - 1.5, d * 0.5 + 4, Math.abs(pz)));
  if (eastRun > 0) {
    const excess = Math.max(0, ISLAND_BASE_RADIUS + deltaR + bankWidth - 21.6);
    deltaR -= excess * eastRun;
    bankWidth -= Math.max(0, ISLAND_BASE_RADIUS + deltaR + bankWidth - 21.9) * eastRun;
  }

  return {
    radius: ISLAND_BASE_RADIUS + deltaR,
    deltaR,
    rockiness: rock,
    bankWidth,
    quayMask,
    theta,
  };
}

/** Signed distance outside an axis-aligned rectangle (0 inside, >0 outside). */
function rectDist(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number): number {
  const dx = Math.max(minX - x, 0, x - maxX);
  const dz = Math.max(minZ - z, 0, z - maxZ);
  return Math.hypot(dx, dz);
}

/** Gentle Riviera micro-relief strictly outside the playable grid, roads and built landmarks.
 * Capped at y <= 0.93 (+1.25 above ISLAND_BASE_Y) so overview raycasts and trees always ground cleanly. */
export function islandElevation(w: number, d: number, x: number, z: number): number {
  const hw = w * 0.5;
  const hd = d * 0.5;

  const net = roadLayout(w, d);
  // Keep every functional/built area and all three roundabouts flat at -0.32 with a gentle 5.0 u apron fade.
  const fade = (dist: number) => smoothstep(0, 5.0, dist);
  let rbDist = Infinity;
  for (const rb of net.roundabouts) {
    rbDist = Math.min(rbDist, Math.max(0, Math.hypot(x - rb.x, z - rb.z) - (rb.rCurb + 0.8)));
  }
  const southRoadDist = rectDist(x, z, -hw - 16.5, hw + 10.5, hd + 0.2, hd + 10.0);
  const eastRoadDist = rectDist(x, z, hw + 0.2, hw + 10.2, -hd - 16.0, hd + 10.5);
  const roadDist = Math.min(rbDist, southRoadDist, eastRoadDist);
  const flatMask =
    // Playable campus grid + podium + north/west/south/east immediate walks
    fade(rectDist(x, z, -hw - 3.6, hw + 3.6, -hd - 3.6, hd + 3.6)) *
    // Unified south/east road decks and three roundabouts (single smooth apron, no double-fade kink)
    fade(roadDist) *
    // Visitor parking + driveway
    fade(rectDist(x, z, 0.8, 16.2, hd + 6.5, hd + 19.8)) *
    // Lakeside village north plaza, steps and NE footpath bridge
    fade(rectDist(x, z, -hw - 1.0, hw + 2.0, -hd - 22.5, -hd - 3.2)) *
    // West utility yard (+ outer hedge planters)
    fade(rectDist(x, z, -hw - 9.2, -hw - 0.5, -10.0, 6.0)) *
    // West lakefront promenade & quay
    fade(rectDist(x, z, -hw - 26.0, -hw - 17.5, -hd - 0.5, hd + 0.5)) *
    // SE belvedere terrace and diagonal access walkway
    fade(rectDist(x, z, hw + 6.8, hw + 17.8, hd + 6.8, hd + 17.8));

  if (flatMask <= 1e-4) return ISLAND_BASE_Y;

  const coast = coastMetrics(w, d, x, z);
  const beyondQuay = smoothstep(hd + 0.5, hd + 8.0, Math.abs(z));
  const nwHill = lobe(coast.theta, -2.38, 0.24) * 1.15 * (0.2 + 0.8 * beyondQuay);
  const swHill = lobe(coast.theta, 2.48, 0.22) * 0.94 * beyondQuay;
  const nneHill = lobe(coast.theta, -1.08, 0.19) * 0.88;
  const seBerm = lobe(coast.theta, 0.72, 0.18) * 0.56;
  const eastKnoll = lobe(coast.theta, -0.26, 0.16) * 0.40;

  // Radial swell rising towards outer rocky headlands, dipping cleanly towards sandy coves.
  const qx = Math.max(0, Math.abs(x) - (hw + 3));
  const qz = Math.max(0, Math.abs(z) - (hd + 3));
  const outer = Math.hypot(qx, qz);
  const coastalWeight =
    smoothstep(7.0, 15.5, outer) * (1 - 0.24 * smoothstep(coast.radius - 3.2, coast.radius + 0.4, outer));

  const gentle =
    (0.14 + 0.10 * Math.sin(0.11 * x + 0.09 * z) + 0.08 * Math.cos(0.15 * z - 0.08 * x)) *
    (0.35 + 0.65 * coast.rockiness);

  const rise = Math.min(1.15, (nwHill + swHill + nneHill + seBerm + eastKnoll + gentle) * coastalWeight);
  return ISLAND_BASE_Y + Math.max(0, rise) * flatMask;
}

/** GLSL mirror of coastMetrics() for lakeWater.ts fragment shader.
 * Expects `vec2 p` in world XZ and `uniform vec2 campus` (w, d), `uniform vec2 coast` (w/2+3, d/2+3). */
export const COAST_SHADER_GLSL = `
float coastDiff(float a, float b){
  return atan(sin(a - b), cos(a - b));
}
float coastLobe(float theta, float center, float width){
  float d = coastDiff(theta, center);
  return exp(-(d * d) / (2.0 * width * width));
}
vec3 coastProfile(vec2 p, vec2 campusSize, vec2 coastBox){
  float hw = campusSize.x * 0.5;
  float hd = campusSize.y * 0.5;
  float theta = atan(p.y / (coastBox.y + 20.0), p.x / (coastBox.x + 20.0));
  float quayX = smoothstep(-hw - 10.0, -hw - 18.0, p.x);
  float quayZ = 1.0 - smoothstep(hd - 1.5, hd + 2.2, abs(p.y));
  float free = 1.0 - quayX * quayZ;

  float nwCape = coastLobe(theta, -2.38, 0.27);
  float villageBeach = coastLobe(theta, -1.55, 0.34);
  float villagePoint = coastLobe(theta, -1.08, 0.20);
  float millChannel = coastLobe(theta, -0.74, 0.19);
  float eastPoint = coastLobe(theta, -0.26, 0.18);
  float millBay = coastLobe(theta, 0.16, 0.23);
  float belvedereCape = coastLobe(theta, 0.72, 0.25);
  float seCove = coastLobe(theta, 1.06, 0.18);
  float parkBeach = coastLobe(theta, 1.38, 0.26);
  float lightCove = coastLobe(theta, 1.96, 0.24);
  float lightCape = coastLobe(theta, 2.48, 0.24);

  float ripple = 0.48 * sin(5.0 * theta + 0.7) + 0.28 * cos(8.0 * theta - 1.1);
  float deltaR = (
    4.6 * nwCape +
    1.1 * villageBeach +
    3.3 * villagePoint -
    1.4 * millChannel +
    1.7 * eastPoint -
    2.1 * millBay +
    3.6 * belvedereCape -
    1.4 * seCove +
    2.3 * parkBeach -
    2.5 * lightCove +
    3.3 * lightCape +
    ripple
  ) * free;

  float behindVillage = (1.0 - smoothstep(hw - 3.0, hw + 2.0, abs(p.x))) * smoothstep(-hd - 4.0, -hd - 12.0, p.y);
  deltaR = mix(deltaR, max(-0.2, deltaR), behindVillage);

  float rock = clamp((
    1.0 * nwCape +
    0.85 * villagePoint +
    0.25 * millChannel +
    0.82 * eastPoint +
    0.95 * belvedereCape +
    0.05 * seCove +
    0.95 * lightCape
  ) * free, 0.0, 1.0);

  float bankWidth = mix(3.65, 2.45, rock);
  float eastRun = smoothstep(hw + 2.0, hw + 10.0, p.x) * (1.0 - smoothstep(hd - 1.5, hd + 4.0, abs(p.y)));
  if (eastRun > 0.0) {
    float excess = max(0.0, 20.0 + deltaR + bankWidth - 21.6);
    deltaR -= excess * eastRun;
    bankWidth -= max(0.0, 20.0 + deltaR + bankWidth - 21.9) * eastRun;
  }
  return vec3(20.0 + deltaR, rock, bankWidth);
}
`;
