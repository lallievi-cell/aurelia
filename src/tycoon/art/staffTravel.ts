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
  const sweep = u * u * (3 - 2 * u);
  return {
    z: reach * (2 * sweep - 1) - .042 * arch * lead,
    lift: .126 * arch * (1 + .26 * lead),
    pitch: arch * (.24 + .68 * lead),
  };
}
