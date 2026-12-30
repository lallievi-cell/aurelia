type Result = string | undefined;
type Render = (wanted: () => boolean) => Promise<Result>;
type Job = {
  key: string;
  render: Render;
  promise: Promise<Result>;
  resolve: (value: Result) => void;
  owners: Set<AbortSignal>;
  retained: boolean;
};

type Options = {
  maxEntries?: number;
  maxChars?: number;
  nextFrame?: (callback: () => void) => number;
  cancelFrame?: (id: number) => void;
};

/** A portrait may be shared by the tree, its card and a detail panel. Only
 * drop a job when every requester has left. An unscoped request (for example
 * a catalogue export) keeps the shared promise alive until it completes. */
export function createPreviewQueue(release: () => void, {
  maxEntries = 64,
  maxChars = 4 * 1024 * 1024,
  nextFrame = callback => requestAnimationFrame(callback),
  cancelFrame = id => cancelAnimationFrame(id),
}: Options = {}) {
  const cache = new Map<string, string>();
  const pending = new Map<string, Job>();
  let chars = 0;
  let frame: number | undefined;
  let running = false;

  function remember(key: string, value: string) {
    // Limit both count and payload (base64 data URLs and layout keys).
    const size = key.length + value.length;
    if (size > maxChars || maxEntries < 1) return;
    while (cache.size >= maxEntries || chars + size > maxChars) {
      const oldest = cache.entries().next().value;
      if (!oldest) break;
      cache.delete(oldest[0]);
      chars -= oldest[0].length + oldest[1].length;
    }
    cache.set(key, value);
    chars += size;
  }

  function schedule() {
    if (running) return;
    if (pending.size) {
      if (frame === undefined) frame = nextFrame(draw);
    } else if (frame !== undefined) {
      cancelFrame(frame);
      frame = undefined;
      // A filter switch can abort the previous batch and enqueue its replacement
      // in the same event. Keep that context only until the end of the event.
      queueMicrotask(() => { if (!pending.size && !running) release(); });
    } else {
      release();
    }
  }

  async function draw() {
    frame = undefined;
    const job = pending.values().next().value;
    if (!job) return;
    running = true;
    const wanted = () => pending.get(job.key) === job;
    let value: Result;
    try {
      value = await job.render(wanted);
    } catch {
      // A failed preview leaves its fallback visible. A new request can retry.
    } finally {
      if (wanted()) {
        pending.delete(job.key);
        if (value) remember(job.key, value);
        job.resolve(value);
      }
      running = false;
      schedule();
    }
  }

  function request(key: string, render: Render, signal?: AbortSignal): Promise<Result> {
    if (signal?.aborted) return Promise.resolve(undefined);
    const cached = cache.get(key);
    if (cached !== undefined) {
      cache.delete(key);
      cache.set(key, cached);
      return Promise.resolve(cached);
    }

    let current = pending.get(key);
    if (!current) {
      let resolve!: Job["resolve"];
      const promise = new Promise<Result>(accept => { resolve = accept; });
      current = { key, render, promise, resolve, owners: new Set(), retained: false };
      pending.set(key, current);
    }
    const job = current;
    if (!signal) job.retained = true;
    else if (!job.retained && !job.owners.has(signal)) {
      job.owners.add(signal);
      const abort = () => {
        job.owners.delete(signal);
        if (job.retained || job.owners.size || pending.get(key) !== job) return;
        pending.delete(key);
        job.resolve(undefined);
        schedule();
      };
      signal.addEventListener("abort", abort, { once: true });
      void job.promise.then(() => signal.removeEventListener("abort", abort));
    }
    schedule();
    return job.promise;
  }
  return request;
}
