import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TechId } from "@/tycoon/model";
import type { technologyAtlasLayout } from "@/tycoon/engine/technologyOverview";

type Board = ReturnType<typeof technologyAtlasLayout>;
type Point = { x: number; y: number };
type View = { zoom: number; fit: boolean; nearest: TechId };
const maximum = 1.75;
const routeScale = .60, detailScale = 1.15;
const levelLabel = { overview: "Panoramica", route: "Percorso", detail: "Dettaglio" };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const centre = (n: Point & { width: number; height: number }) => ({ x: n.x + n.width / 2, y: n.y + n.height / 2 });

/** Scroll offsets remain native (keyboard, scrollIntoView, focus, minimap).
 * Pointer input has a single owner from first contact through last release.
 * Only entering or leaving the thumbnail view changes portrait requests. */
export function useTechnologyCamera(layout: Board, origin: TechId, selected: TechId | null) {
  const scroll = useRef<HTMLDivElement>(null);
  const extent = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const minimapViewport = useRef<SVGRectElement>(null);
  const reset = useRef<HTMLButtonElement>(null);
  const minus = useRef<HTMLButtonElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const controller = useRef<ReturnType<typeof attach> | null>(null);
  const saved = useRef<View | null>(null);
  const initial = useRef(origin);
  const current = useRef(selected);
  const [fullArt, setFullArt] = useState(true);

  useLayoutEffect(() => {
    const camera = attach(layout, scroll.current!, extent.current!, canvas.current!, minimapViewport.current!,
      reset.current!, minus.current!, plus.current!, setFullArt, () => current.current);
    controller.current = camera;
    camera.start(saved.current, initial.current);
    return () => {
      saved.current = camera.dispose();
      controller.current = null;
    };
  }, [layout]);

  useLayoutEffect(() => {
    if (selected !== current.current && selected) controller.current?.reveal(selected);
    current.current = selected;
  }, [selected]);

  const actions = useMemo(() => ({
    fit: () => controller.current?.fit(),
    step: (delta: number) => controller.current?.step(delta),
    jump: (id: TechId) => controller.current?.jump(id),
    navigate: (id: TechId) => controller.current?.navigate(id),
    locate: (x: number, y: number) => controller.current?.locate(x, y),
  }), []);

  return {
    scroll, extent, canvas, minimapViewport, minus, reset, plus, fullArt,
    ...actions,
  };
}

function attach(layout: Board, el: HTMLDivElement, frame: HTMLDivElement, canvas: HTMLDivElement,
  mini: SVGRectElement, reset: HTMLButtonElement, minus: HTMLButtonElement, plus: HTMLButtonElement,
  setFullArt: (value: boolean) => void, selected: () => TechId | null) {
  let width = el.clientWidth, height = el.clientHeight;
  let rectLeft = 0, rectTop = 0;
  let zoom = 1, fitted = false;
  let lastX = "", lastY = "", lastW = "", lastH = "";
  const readRect = () => {
    const r = el.getBoundingClientRect();
    rectLeft = r.left;
    rectTop = r.top;
  };
  const midpoint = () => ({ x: width / 2, y: height / 2 });
  const minZoom = () => Math.max(.01, Math.min(1, (width - 8) / layout.width, (height - 8) / layout.height));
  // A short axis is centred by auto margins. Subtract the margins before
  // converting a screen point to map coordinates, including during pinch.
  const world = (p: Point) => ({
    x: (el.scrollLeft + p.x - Math.max(0, width - layout.width * zoom) / 2) / zoom,
    y: (el.scrollTop + p.y - Math.max(0, height - layout.height * zoom) / 2) / zoom,
  });
  const sync = () => {
    const sx = String(el.scrollLeft / zoom);
    const sy = String(el.scrollTop / zoom);
    const sw = String(Math.min(layout.width, width / zoom));
    const sh = String(Math.min(layout.height, height / zoom));
    if (sx !== lastX) { mini.setAttribute("x", sx); lastX = sx; }
    if (sy !== lastY) { mini.setAttribute("y", sy); lastY = sy; }
    if (sw !== lastW) { mini.setAttribute("width", sw); lastW = sw; }
    if (sh !== lastH) { mini.setAttribute("height", sh); lastH = sh; }
  };
  const setGesturing = (active: boolean) => {
    if (active) el.dataset.gesturing = "true";
    else delete el.dataset.gesturing;
  };
  const paint = (next: number, point = midpoint(), anchor = world(point)) => {
    const min = minZoom();
    zoom = Math.min(maximum, Math.max(min, next));
    fitted = zoom === min;
    frame.style.width = layout.width * zoom + "px";
    frame.style.height = layout.height * zoom + "px";
    canvas.style.transform = "scale(" + zoom + ")";
    // Never change card geometry between levels. CSS switches the labels
    // and the selected node facts in place while the gesture is active.
    const level = fitted || zoom < routeScale ? "overview" : zoom < detailScale ? "route" : "detail";
    if (el.dataset.zoomLevel !== level) {
      el.dataset.zoomLevel = level;
      reset.title = levelLabel[level] + " · Torna al 100%";
      setFullArt(level !== "overview");
    }
    const title = Math.min(56, Math.max(15, Math.round(11 / zoom))) + "px";
    if (canvas.style.getPropertyValue("--atlas-title-size") !== title) canvas.style.setProperty("--atlas-title-size", title);
    const label = Math.round(zoom * 100) + "%";
    if (reset.textContent !== label) reset.textContent = label;
    minus.disabled = fitted;
    plus.disabled = zoom >= maximum;
    el.scrollTo({ left: anchor.x * zoom - point.x, top: anchor.y * zoom - point.y, behavior: "instant" });
    sync();
  };

  let animation = 0;
  const stop = () => {
    cancelAnimationFrame(animation);
    animation = 0;
    setGesturing(false);
  };
  const find = (id: TechId) => layout.nodes.find(n => n.id === id)!;
  const focus = (id: TechId, scale = zoom) => {
    stop();
    const node = find(id);
    const anchor = centre(node);
    // Keep both introductory columns and the area title in frame when possible.
    const lane = layout.lanes.find(l => l.area === node.area)!;
    if (node.col <= 1 && (node.x + node.width - lane.x + 8) * scale <= width) anchor.x = lane.x + width / (2 * scale) - 6;
    if ((node.y + node.height - lane.y + 10) * scale <= height) anchor.y = lane.y + height / (2 * scale) - 6;
    paint(scale, midpoint(), anchor);
  };
  const reveal = (id: TechId) => {
    stop();
    const n = find(id), p = world({ x: 0, y: 0 });
    const x = (n.x - p.x) * zoom, y = (n.y - p.y) * zoom;
    if (x + n.width * zoom < 0 || y + n.height * zoom < 0 || x > width || y > height) {
      focus(id);
      return;
    }
    // A tap on an already visible card is not a request to zoom or recentre.
    const shift = (pos: number, size: number, limit: number) => size + 16 > limit
      ? pos + (size - limit) / 2 : Math.min(0, pos - 8) + Math.max(0, pos + size + 8 - limit);
    el.scrollBy({ left: shift(x, n.width * zoom, width), top: shift(y, n.height * zoom, height), behavior: "instant" });
  };
  const fit = () => { stop(); paint(minZoom()); };
  const resize = new ResizeObserver(() => {
    readRect();
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const anchor = world(midpoint());
    width = w;
    height = h;
    stop();
    if (fitted) fit();
    else {
      paint(zoom, midpoint(), anchor);
      const id = selected();
      if (id) reveal(id);
    }
  });

  const pointers = new Map<number, Point>();
  let start: Point, previous: Point, base: Point, previousTime = 0;
  let moved = false, vx = 0, vy = 0;
  let pinch: { distance: number; zoom: number; anchor: Point } | null = null;
  const local = (e: MouseEvent) => ({ x: e.clientX - rectLeft, y: e.clientY - rectTop });
  const pair = () => {
    const [a, b] = pointers.values();
    return { distance: Math.max(1, distance(a, b)), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };
  const begin = (time: number) => {
    vx = vy = 0;
    previousTime = time;
    pinch = null;
    if (pointers.size >= 2) {
      const p = pair();
      pinch = { distance: p.distance, zoom, anchor: world(p.mid) };
      setGesturing(true);
      moved = true;
    } else if (pointers.size === 1) {
      setGesturing(false);
      start = previous = [...pointers.values()][0];
      base = { x: el.scrollLeft, y: el.scrollTop };
    }
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    stop();
    readRect();
    if (!pointers.size) moved = false;
    pointers.set(e.pointerId, local(e));
    begin(e.timeStamp);
  };
  const move = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (!moved && distance(start, p) < 6) return;
    moved = true;
    if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
    if (pinch) {
      const now = pair();
      paint(pinch.zoom * now.distance / pinch.distance, now.mid, pinch.anchor);
      return;
    }
    const dt = Math.max(8, e.timeStamp - previousTime);
    vx = .4 * vx + .6 * (previous.x - p.x) / dt;
    vy = .4 * vy + .6 * (previous.y - p.y) / dt;
    previousTime = e.timeStamp;
    previous = p;
    el.scrollTo({ left: base.x + start.x - p.x, top: base.y + start.y - p.y, behavior: "instant" });
  };
  const glide = () => {
    const speed = Math.hypot(vx, vy);
    if (speed < .12 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setGesturing(false);
      return;
    }
    const factor = Math.min(1, 1.6 / speed);
    const x = el.scrollLeft, y = el.scrollTop, t0 = performance.now();
    let prevX = x, prevY = y, stepped = false;
    setGesturing(true);
    const tick = (now: number) => {
      const t = Math.max(0, now - t0);
      const d = factor * 130 * (1 - Math.exp(-t / 130));
      el.scrollTo({ left: x + vx * d, top: y + vy * d, behavior: "instant" });
      const clamped = stepped && Math.abs(el.scrollLeft - prevX) < .25 && Math.abs(el.scrollTop - prevY) < .25;
      prevX = el.scrollLeft;
      prevY = el.scrollTop;
      stepped = true;
      if (t < 450 && !clamped) animation = requestAnimationFrame(tick);
      else { animation = 0; setGesturing(false); }
    };
    animation = requestAnimationFrame(tick);
  };
  const end = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) begin(e.timeStamp);
    else if (moved && e.type === "pointerup" && e.pointerType === "touch" && e.timeStamp - previousTime < 80) glide();
    else setGesturing(false);
  };
  const lost = (e: PointerEvent) => {
    // Implicit capture moves from a child to the scroller on the first drag.
    if (e.target === el) end(e);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !el.hasPointerCapture(e.pointerId)) end(e);
  };
  const click = (e: MouseEvent) => {
    if (moved && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); }
  };
  const wheel = (e: WheelEvent) => {
    stop();
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    readRect();
    paint(zoom * Math.exp(-e.deltaY * (e.deltaMode === 1 ? .04 : .004)), local(e));
  };
  const cancel = () => { stop(); pointers.clear(); pinch = null; };
  const onVisibility = () => { if (document.hidden) cancel(); };
  const abort = new AbortController();
  const { signal } = abort;
  el.addEventListener("scroll", sync, { passive: true, signal });
  el.addEventListener("pointerdown", down, { signal });
  el.addEventListener("pointermove", move, { signal });
  el.addEventListener("pointerup", end, { signal });
  el.addEventListener("pointercancel", end, { signal });
  el.addEventListener("lostpointercapture", lost, { signal });
  el.addEventListener("pointerleave", leave, { signal });
  el.addEventListener("click", click, { capture: true, signal });
  el.addEventListener("wheel", wheel, { passive: false, signal });
  el.addEventListener("keydown", stop, { signal });
  window.addEventListener("blur", cancel, { signal });
  document.addEventListener("visibilitychange", onVisibility, { signal });
  resize.observe(el);
  return {
    start(saved: View | null, origin: TechId) {
      readRect();
      if (saved?.fit) fit();
      else focus(selected() ?? saved?.nearest ?? origin, saved?.zoom ?? 1);
    },
    fit, reveal,
    jump(id: TechId) {
      stop();
      paint(el.dataset.zoomLevel === "overview" ? 1 : zoom, midpoint(), centre(find(id)));
    },
    navigate(id: TechId) { focus(id, el.dataset.zoomLevel === "overview" ? 1 : zoom); },
    locate(x: number, y: number) { stop(); paint(zoom, midpoint(), { x: layout.width * x, y: layout.height * y }); },
    step(delta: number) {
      stop();
      const next = delta ? zoom + delta : 1;
      const id = selected();
      if (id && next > zoom) {
        const node = centre(find(id)), p = world({ x: 0, y: 0 });
        const point = { x: (node.x - p.x) * zoom, y: (node.y - p.y) * zoom };
        if (point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height) {
          paint(next, point, node);
          reveal(id);
          return;
        }
      }
      paint(next);
    },
    dispose() {
      cancel();
      abort.abort();
      resize.disconnect();
      const p = world(midpoint());
      const nearest = layout.nodes.reduce((a, b) => distance(centre(a), p) < distance(centre(b), p) ? a : b);
      return { fit: fitted, zoom, nearest: nearest.id };
    },
  };
}
