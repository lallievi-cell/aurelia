import { useEffect, useRef, useState } from "react";

export type StudyArt = typeof import("@/tycoon/art/catalogPreviews");
type Load = (art: StudyArt) => Promise<string | undefined> | undefined;
type Result = { load: Load; src?: string };

/** A stable callback describes one portrait. Only a visible host can request
 * an image, and a late response from a previous card is never displayed. */
export function useStudyPortrait(load: Load, enabled = true) {
  const host = useRef<HTMLSpanElement>(null);
  const [result, setResult] = useState<Result>();
  const current = result?.load === load ? result : undefined;
  useEffect(() => {
    const element = host.current;
    if (!enabled || current || !element) return;
    let active = true;
    const start = () => {
      import("@/tycoon/art/catalogPreviews")
        .then((art) => active ? load(art) : undefined)
        .then((src) => { if (active) setResult({ load, src }); })
        .catch(() => { if (active) setResult({ load }); });
    };
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      const root = element.closest(".aurelia-tech-map-scroll, .aurelia-research-map-scroll, .aurelia-atlas-inspector");
      observer = new IntersectionObserver((entries) => {
        if (active && entries.some((entry) => entry.isIntersecting)) {
          observer?.disconnect();
          start();
        }
      }, { root, rootMargin: "32px" });
      observer.observe(element);
    } else start();
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [enabled, current, load]);

  return {
    host,
    src: enabled ? current?.src : undefined,
    state: !enabled ? "idle" : !current ? "loading" : current.src ? "ready" : "unavailable",
    fail: () => setResult({ load }),
  };
}
