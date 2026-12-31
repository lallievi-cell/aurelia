import { memo, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { createPortal } from "react-dom";
import { Flag, X } from "lucide-react";
import { euro, type TechId } from "@/tycoon/model";
import type { technologyAtlasLayout, technologyOverview } from "@/tycoon/engine/technologyOverview";
import type { technologyRoute } from "@/tycoon/engine/technologyRoute";
import type { TechnologyTrail } from "@/tycoon/engine/technologyTrail";
import { MapChoiceVisibility } from "./MapChoices";
import { technologyStates } from "./technologyStates";
import { technologyThumbnail } from "./technologyThumbs";

type Board = ReturnType<typeof technologyAtlasLayout>;
type Row = ReturnType<typeof technologyOverview>["rows"][number];
type Atlas = {
  layout: Board;
  links: Board["edges"];
  rows: Map<TechId, Row>;
  trail: TechnologyTrail | null;
};
type Navigation = {
  selected: TechId | null;
  positions: Map<TechId, number>;
  visit: (id: TechId) => void;
};
type Route = ReturnType<typeof technologyRoute>;
const onTrail = (trail: Atlas["trail"], edge: Board["edges"][number]) =>
  !!trail && trail.ids.has(edge.from) && trail.ids.has(edge.to);

export const TechnologyEdges = memo(function TechnologyEdges({ layout, links, trail, rows, revealFrom, revealed, celebrationMotion }: Atlas & {
  revealFrom?: TechId; revealed: Set<TechId>; celebrationMotion?: "active" | "done" | "reduced";
}) {
  // Paint active routes last. A narrow, solid underlay keeps the dashes
  // legible where multiple links share an aisle.
  const sorted = trail ? [...links].sort((a, b) => Number(onTrail(trail, a)) - Number(onTrail(trail, b))) : links;
  const pulses = celebrationMotion === "active" && revealFrom && revealed.size > 0
    ? sorted.filter(edge => edge.from === revealFrom && revealed.has(edge.to))
    : [];
  return <svg width={layout.width} height={layout.height} className="aurelia-tech-map-edges" aria-hidden="true">
    <defs><marker id="aurelia-tech-arrow" markerWidth="14" markerHeight="12" refX="13" refY="6"
      orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L9 6 L0 12 Z" fill="context-stroke"/></marker></defs>
    {sorted.filter(edge => onTrail(trail, edge)).map(edge =>
      <path key={"border-" + edge.from + edge.to} className="trail-underlay" d={edge.path}/>)}
    {sorted.map(edge => {
      const key = edge.from + "-" + edge.to, active = onTrail(trail, edge);
      const state = rows.get(edge.from)!.state;
      return <path key={key} data-edge={key} data-cross={edge.crossBranch}
        data-reveal={edge.from === revealFrom && revealed.has(edge.to)}
        data-highlight={active} data-dim={!!trail && !active} data-met={state === "owned" || state === "mastered"}
        d={edge.path} markerEnd="url(#aurelia-tech-arrow)"/>;
    })}
    {pulses.map(edge => (
      <path key={"pulse-" + edge.from + edge.to} className="reveal-pulse" pathLength={100} d={edge.path}/>
    ))}
  </svg>;
});

export const TechnologyMinimap = memo(function TechnologyMinimap({ layout, links, trail, rows, selected, route, positions, viewport, locate, visit }: Atlas & Navigation & {
  route: Route | null;
  viewport: Ref<SVGRectElement>;
  locate: (x: number, y: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const move = (button: HTMLButtonElement, x: number, y: number) => {
    const r = button.querySelector("svg")!.getBoundingClientRect();
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    locate(clamp((x - r.left) / r.width), clamp((y - r.top) / r.height));
  };
  return <>
    <button type="button" className="aurelia-atlas-minimap" data-testid="technology-minimap"
      aria-label={trail ? "Apri percorso per " + rows.get(trail.target)!.tech.name : "Minimappa: centra mappa"}
      aria-haspopup={trail ? "dialog" : undefined} title={trail ? "Apri percorso o trascina per spostarti" : "Tocca o trascina per spostarti"}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
        d.moved = true;
        move(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerCancel={() => { drag.current = null; }}
      onClick={e => {
        if (e.detail && drag.current?.moved) return;
        if (trail) setOpen(true);
        else if (e.detail) move(e.currentTarget, e.clientX, e.clientY);
        else locate(.5, .5);
      }}>
      <svg viewBox={"0 0 " + layout.width + " " + layout.height} preserveAspectRatio="none" aria-hidden="true">
        {layout.lanes.map(l => <rect key={l.area} x={l.x} y={l.y} width={l.width} height={l.height} rx="10" fill="#22557a"/>)}
        {links.filter(edge => onTrail(trail, edge)).map(edge =>
          <path key={edge.from + edge.to} d={edge.path} fill="none" stroke="#ffca4b" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
        {layout.nodes.map(n => <rect key={n.id} x={n.x} y={n.y} width={n.width} height={n.height} rx="12"
          fill={n.id === selected ? "#fff" : trail?.ids.has(n.id) ? "#ffcf63" : trail ? "#427395" : "#95d4e5"}/>)}
        <rect ref={viewport} fill="#b9ffff26" stroke="#70f8ee" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      </svg>
      {trail && <span aria-hidden="true">Percorso</span>}
    </button>
    {open && route && trail && createPortal(
      <RouteMap {...{ rows, selected, route, positions, trail, visit }} dismiss={() => setOpen(false)}/>, document.body)}
  </>;
});

// A shorter display turns the graph sideways. Measure the rendered slots
// instead of hard-coding a second set of coordinates for each orientation.
function useRouteLines(trail: TechnologyTrail) {
  const graph = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = graph.current!;
    const slots = new Map(Array.from(el.querySelectorAll<HTMLElement>("[data-place]"), n => [n.dataset.place!, n]));
    const lines = el.querySelectorAll<SVGPathElement>("path[data-segment]");
    const draw = () => {
      const sideways = getComputedStyle(el).flexDirection === "row";
      // Spread siblings along the edge in their on-screen order. Each
      // incoming arrow stays visible even on a three-way join.
      const centre = (key: string) => {
        const n = slots.get(key)!;
        return sideways ? n.offsetTop + n.offsetHeight / 2 : n.offsetLeft + n.offsetWidth / 2;
      };
      function port(key: string, peer: string, output: boolean) {
        const n = slots.get(key)!;
        const x = n.offsetLeft + n.offsetWidth / 2, y = n.offsetTop + n.offsetHeight / 2;
        if (n.tagName !== "BUTTON") return [x, y];
        const peers = trail.segments.filter(link => (output ? link.from : link.to) === key)
          .map(link => output ? link.to : link.from).sort((a, b) => centre(a) - centre(b));
        const spacing = Math.min(24, (sideways ? n.offsetHeight : n.offsetWidth) / (peers.length + 1));
        const shift = (peers.indexOf(peer) - (peers.length - 1) / 2) * spacing;
        const extra = n.hasAttribute("aria-current") ? 6 : 0;
        const end = (length: number) => (output ? 1 : -1) * (length / 2 + extra);
        return sideways ? [x + end(n.offsetWidth), y + shift] : [x + shift, y + end(n.offsetHeight)];
      }
      trail.segments.forEach(({ from, to }, i) => {
        const [x, y] = port(from, to, true), [u, v] = port(to, from, false);
        const mid = sideways ? (x + u) / 2 : (y + v) / 2;
        const controls = sideways ? [mid, y, mid, v] : [x, mid, u, mid];
        lines[i].setAttribute("d", "M" + x + " " + y + " C" + controls.join(" ") + " " + u + " " + v);
      });
    };
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    slots.forEach(n => observer.observe(n));
    draw();
    return () => observer.disconnect();
  }, [trail]);
  return graph;
}

function RouteMap({ rows, selected, route, positions, trail, visit, dismiss }: Navigation & {
  rows: Atlas["rows"]; route: Route; trail: TechnologyTrail; dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const notify = useContext(MapChoiceVisibility);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    notify(true);
    return () => { el.close(); notify(false); };
  }, [notify]);
  const graph = useRouteLines(trail);
  const columns = Math.max(...trail.layers.map(layer => layer.length));
  const title = rows.get(trail.target)!.tech.name;
  return <dialog className="atlas-route-map" ref={dialog} data-testid="atlas-route-map"
    aria-label={"Percorso per " + title} onCancel={dismiss} onClick={e => {
      if (e.target === e.currentTarget) dismiss();
    }}>
    <header>
      <span><Flag size={24} fill="currentColor"/></span>
      <div><small>Percorso per</small><strong>{title}</strong></div>
      <button type="button" aria-label="Chiudi percorso" onClick={dismiss}><X size={21}/></button>
    </header>
    <div className="trail-cost">{route.steps.length
      ? <><b>{route.steps.length} da fare</b> {euro(route.cash)} · {route.science} conoscenza</>
      : <b>Percorso completato</b>}</div>
    <div className="trail-view">
      <div ref={graph} className="trail-graph" style={{ "--columns": columns, "--levels": trail.layers.length } as CSSProperties}>
        <svg aria-hidden="true">
          <defs><marker id="atlas-stop-arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="12" refX="8" refY="6" orient="auto">
            <path d="M0 0L9 6L0 12Z" fill="context-stroke"/>
          </marker></defs>
          {trail.segments.map(({ from, to, destination, cross }) => <path key={from + "-" + to}
            data-segment="" data-cross={cross} markerEnd={to === destination ? "url(#atlas-stop-arrow)" : undefined}/>)}
        </svg>
        {trail.layers.map(layer => <div key={layer[0].key} className="trail-level">
          {layer.map(({ key, id }) => {
            if (!id) return <span key={key} data-place={key}/>;
            const { state, tech } = rows.get(id)!;
            const { label, icon: Seal } = technologyStates[state];
            const step = positions.get(id);
            return <button key={key} type="button" data-place={key} data-testid={"atlas-stop-" + id}
              aria-label={[tech.name, label, step && "Tappa " + step, id === trail.target && "Obiettivo"].filter(Boolean).join(", ")}
              aria-current={id === selected ? "step" : undefined} data-state={state} data-target={id === trail.target}
              onClick={() => { dialog.current?.close(); dismiss(); visit(id); }}>
              <span className="trail-art" style={technologyThumbnail(id)}/>
              <strong>{tech.name}</strong>
              <span className="trail-state"><Seal size={14} strokeWidth={3}/></span>
              {step && <b>{step}</b>}
            </button>;
          })}
        </div>)}
      </div>
    </div>
    <footer><span>Stesso ramo</span><span>Tra rami</span></footer>
  </dialog>;
}
