import { Vector3, type Object3D } from "three";
import type { PointXZ } from "./staffStance.ts";

/** Approaches from stationApproaches run +Z, +X, -Z, -X. Project the
 * equipment's own front, not the room's rotation or the camera direction. */
export function stationFront(machine: Object3D, approaches: readonly PointXZ[]) {
  const d = machine.getWorldDirection(new Vector3());
  return approaches[Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 1 : 3) : (d.z > 0 ? 0 : 2)]!;
}

export function acceptsContact(machine: Object3D) {
  const { unavailable, equipmentState } = machine.userData;
  return !unavailable && equipmentState !== "unpowered" && equipmentState !== "blocked";
}

export const REACH_SECONDS = .48;
export const RELEASE_SECONDS = .34;

function ease(u: number) {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

/** Settle the turn before leaning into the controls. Both clocks are in
 * display seconds. A new task on the same station need not lift the hands. */
export function reachWeight(elapsed: number, yaw: number, machine: Object3D) {
  const e = machine.matrixWorld.elements;
  const facing = Math.atan2(e[8]!, e[10]!) + Math.PI;
  const angle = Math.abs(Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)));
  return ease(elapsed / REACH_SECONDS) * (1 - ease((angle - .34) / 1.05));
}

/** The traffic reservation covers only the fraction still held. Ease out
 * from the captured weight, even for an interruption mid-reach. */
export function releaseWeight(initial: number, elapsed: number) {
  return initial > 0 ? initial * (1 - ease(elapsed / (initial * RELEASE_SECONDS))) : 0;
}

// Let travel follow wall time down to about five frames per second at 1×.
// Recover at most half a tile per frame. Never slow the ordinary animation
// clock at high speed, and leave the final approach/withdrawal on that clock.
export function stationTravelSeconds(frame: number, elapsed: number, tileTime: number) {
  return Math.max(frame, Math.min(elapsed, tileTime * .5));
}
