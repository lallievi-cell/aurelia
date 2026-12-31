import { frameSample } from "@/tycoon/art/campusMeter";

export function isPerformanceMeterEnabled() {
  return typeof location !== "undefined" && new URLSearchParams(location.search).get("prestazioni") === "1";
}

/** Opt in with ?prestazioni=1. Local-only Shadow DOM meter for the Technology Atlas.
 * Zero network, zero storage, zero RAF loop when inactive, zero overhead when disabled. */
export function atlasMeter(stage: HTMLElement, scroll: HTMLElement, mountTime: number) {
  const sample = frameSample();
  let entryMs = 0;
  let rafId = 0;
  let active = false;
  let second = 0;
  const entryRaf = requestAnimationFrame(() => {
    entryMs = Math.round(performance.now() - mountTime);
  });

  const host = document.createElement("div");
  host.dataset.testid = "atlas-meter";
  host.style.cssText = "position:absolute;bottom:62px;left:8px;z-index:8;max-width:calc(100% - 16px);touch-action:auto;cursor:default";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}
      button,section{font:800 13px/1.3 var(--game-type,system-ui);color:#fff;background:#103b54;border:2px solid #acece2;border-radius:14px;box-shadow:0 3px 0 #092c42}
      button{cursor:pointer;min-height:44px;min-width:44px;padding:6px 12px}
      button:focus-visible{outline:3px solid #ffc754}
      section{max-height:min(320px,55dvh);width:min(300px,calc(100vw - 24px));overflow:auto;overscroll-behavior:contain;padding:10px}
      h2,p{margin:0 0 6px}h2{font-size:15px}p{font-size:12px;font-weight:600;color:#cdf2ed}
      output{display:block;white-space:pre-line;font-variant-numeric:tabular-nums;line-height:1.45;user-select:text;-webkit-user-select:text;margin:6px 0}
      nav{display:flex;gap:6px;flex-wrap:wrap}
      nav button{flex:auto;background:#175571}
      button[data-active=true],nav button:first-child{color:#102f45;background:#ffdd85;border-color:#ffe7b0}
    </style>
    <button type="button" id="start">Misura albero</button>
    <section hidden aria-label="Prestazioni albero tecnologico">
      <h2>Prestazioni albero</h2>
      <output></output>
      <p>Misura locale in memoria. Nessun invio né salvataggio.</p>
      <nav><button type="button" id="restart">Ripeti</button><button type="button" id="close">Chiudi</button></nav>
    </section>`;

  const start = root.querySelector<HTMLButtonElement>("#start")!;
  const panel = root.querySelector("section")!;
  const result = root.querySelector("output")!;
  const restart = root.querySelector<HTMLButtonElement>("#restart")!;
  const close = root.querySelector<HTMLButtonElement>("#close")!;

  const stopLoop = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  };
  const tick = (now: number) => {
    if (!active) return;
    if (document.hidden) sample.pause();
    else {
      sample.add(now);
      const sec = Math.floor(sample.elapsed / 1000);
      if (sec > second) {
        second = sec;
        start.textContent = "Termina · " + sec + " s";
      }
    }
    rafId = requestAnimationFrame(tick);
  };
  const begin = () => {
    stopLoop();
    sample.reset();
    active = true;
    second = 0;
    start.dataset.active = "true";
    start.textContent = "Termina misura";
    start.hidden = false;
    panel.hidden = true;
    rafId = requestAnimationFrame(tick);
  };
  const renderReport = () => {
    const s = sample.summary();
    const nodes = scroll.querySelectorAll(".aurelia-tech-map-node").length;
    const edges = scroll.querySelectorAll(".aurelia-tech-map-edges > path[data-edge]").length;
    const readyPortraits = scroll.querySelectorAll('[data-portrait-state="ready"]').length;
    const canvas = scroll.querySelector<HTMLElement>(".aurelia-tech-map-canvas");
    const zoomPct = canvas && canvas.offsetWidth ? Math.round((canvas.getBoundingClientRect().width / canvas.offsetWidth) * 100) : 100;
    const level = scroll.dataset.zoomLevel ?? "route";
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    if (!s) {
      result.textContent = "Muovi o zooma l’albero durante la misura, poi riprova.";
      return;
    }
    result.textContent = [
      s.fps.toFixed(1) + " FPS · " + s.n + " intervalli",
      "Mediana " + s.median.toFixed(1) + " ms · p95 " + s.p95.toFixed(1) + " ms",
      "Ingresso " + entryMs + " ms · zoom " + zoomPct + "% (" + level + ")",
      "Nodi " + nodes + " · collegamenti " + edges + " · ritratti pronti " + readyPortraits + "/" + nodes,
      heap ? "Memoria JS stimata " + (heap / 1048576).toFixed(1) + " MiB" : "",
    ].filter(Boolean).join("\n");
  };

  restart.onclick = () => { begin(); start.focus(); };
  close.onclick = () => {
    panel.hidden = true;
    start.hidden = false;
    start.textContent = "Misura albero";
    start.focus();
  };
  start.onclick = () => {
    if (!active) { begin(); return; }
    active = false;
    stopLoop();
    start.dataset.active = "false";
    start.hidden = true;
    panel.hidden = false;
    renderReport();
    close.focus();
  };
  const onVisibility = () => { if (document.hidden) sample.pause(); };
  document.addEventListener("visibilitychange", onVisibility);
  const hadStaticPosition = getComputedStyle(stage).position === "static";
  const prevPosition = stage.style.position;
  if (hadStaticPosition) stage.style.position = "relative";
  stage.append(host);

  return () => {
    active = false;
    cancelAnimationFrame(entryRaf);
    stopLoop();
    document.removeEventListener("visibilitychange", onVisibility);
    host.remove();
    if (hadStaticPosition) stage.style.position = prevPosition;
  };
}
