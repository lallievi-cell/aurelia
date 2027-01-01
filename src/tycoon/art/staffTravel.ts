import { MathUtils } from "three";

/** Fraction of one full left/right cycle spent on each foot. At normal
 * speed the sole retreats by exactly one support length while in contact.
 * Preserve a readable contact at extreme fast-forward instead of spinning
 * the legs faster than the renderer can show them. */
export function travelDuty(speed: number, frequency: number, reach: number) {
  return speed > 0 ? Math.max(.12, Math.min(.5, 2 * reach * frequency / speed)) : .5;
}

/** +Z forward. Phase starts at touchdown. Positive pitch rolls onto the toe.
 * The heel folds up early, then the knee leads and the foot unfolds. */
export function travelLeg(phase: number, duty: number, reach: number) {
  if (phase <= duty) return {z: reach * (1 - 2 * phase / duty), lift: 0, pitch: 0};
  const u = (phase - duty) / (1 - duty);
  const arch = Math.sin(Math.PI * u), lead = Math.cos(Math.PI * u);
  const swing = MathUtils.clamp((phase - duty - .018) / (1 - duty - .036), 0, 1);
  const sweep = swing * swing * (3 - 2 * swing);
  // Match horizontal velocity at heel strike and toe-off, with a soft
  // limit to avoid overextension as the opposite leg takes the weight.
  const edge = Math.min(phase - duty, 1 - phase);
  const distance = 2 * reach * edge / duty;
  const roll = Math.min(.016, distance) + .016 * Math.tanh(Math.max(0, distance - .016) / .016);
  const weight = 1 - MathUtils.smoothstep(edge, .022, .145);
  return {
    z: reach * (2 * sweep - 1) - lead * roll * weight,
    lift: .126 * arch * (1 + .26 * lead),
    pitch: arch * (.24 + .68 * lead),
  };
}
