// Wall time belongs to the live session. Only completed weeks enter the save.
// Every running segment has its own duration, so changing speed preserves
// the share already simulated, never an absolute count of milliseconds.
export function weekSegment(fraction: number, duration: number, start: number) {
  const from = Math.min(1, Math.max(0, fraction));
  return {
    from,
    delay: Math.max(1, Math.ceil(duration * (1 - from))),
    progress: (at: number) => Math.min(1, from + Math.max(0, at - start) / duration),
  };
}
