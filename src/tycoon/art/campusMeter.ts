import type { WebGLRenderer } from "three";
import type { QualityTier } from "./renderBudget";

/** Fixed memory, including long sessions. No per-frame sorting. */
export function frameSample(capacity=3600){
  const values=new Float64Array(capacity);
  let count=0,elapsed=0,last:number|undefined;
  const pause=()=>{last=undefined;};
  return {
    add(now:number){
      if(last!==undefined&&now>last){values[count++%capacity]=now-last;elapsed+=now-last;}
      last=now;
    },
    pause,
    get elapsed(){return elapsed;},
    reset(){pause();count=0;elapsed=0;},
    summary(){
      const n=Math.min(count,capacity);
      if(!n)return;
      const times=values.slice(0,n).sort();
      const median=(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2;
      return {n,median,p95:times[Math.ceil(.95*n)-1],fps:1000*n/times.reduce((a,b)=>a+b,0)};
    },
  };
}

/** Opt in with ?prestazioni=1. Read only the active scene. No network,
 * persistence, device fingerprint or additional requestAnimationFrame loop. */
export function campusMeter(container:HTMLElement,renderer:WebGLRenderer){
  const sample=frameSample();
  const host=document.createElement("div");
  host.dataset.testid="campus-meter";
  host.style.cssText="position:absolute;bottom:10px;left:10px;z-index:5;max-width:calc(100% - 20px);touch-action:auto;cursor:default";
  const root=host.attachShadow({mode:"open"});
  root.innerHTML=`
    <style>
      *{box-sizing:border-box}button,section{font:800 14px/1.3 var(--game-type,system-ui);color:#fff;background:#103b54;border:2px solid #acece2;border-radius:16px;box-shadow:0 3px 0 #092c42}
      button{cursor:pointer;min-height:44px;padding:8px 14px}button:focus-visible{outline:3px solid #ffc754}
      section{max-height:min(350px,60dvh);max-width:100%;width:310px;overflow:auto;overscroll-behavior:contain;padding:12px}
      h2,p{margin:0 0 8px}h2{font-size:18px}p{font-size:13px;font-weight:600;color:#cdf2ed}
      output{display:block;white-space:pre-line;font-variant-numeric:tabular-nums;line-height:1.55;user-select:text;-webkit-user-select:text;margin:6px 0}
      nav{display:flex;gap:8px;flex-wrap:wrap}nav button{flex:auto;background:#175571}button[data-active=true],nav button:first-child{color:#102f45;background:#ffdd85;border-color:#ffe7b0}
    </style>
    <button type="button" id="start">Misura 3D</button>
    <section hidden aria-label="Prestazioni 3D">
      <h2>Prestazioni del campus</h2>
      <output></output>
      <p>Ultimi 3.600 intervalli attivi al massimo. Il 95% degli intervalli dura al massimo il valore p95. Dati locali.</p>
      <nav><button type="button" id="restart">Ripeti</button><button type="button" id="close">Chiudi</button></nav>
    </section>`;
  const start=root.querySelector<HTMLButtonElement>("#start")!;
  const panel=root.querySelector("section")!;
  const result=root.querySelector("output")!;
  const close=root.querySelector<HTMLButtonElement>("#close")!;
  const restart=root.querySelector<HTMLButtonElement>("#restart")!;
  const names={low:"Eco",balanced:"Bilanciato",high:"Alto"};
  let active=false,second=0,quality:QualityTier="balanced",calls=0,triangles=0;
  const reset=()=>{
    sample.reset();active=true;second=0;
    start.dataset.active="true";start.textContent="Termina misura";
    start.hidden=false;panel.hidden=true;
  };
  restart.onclick=()=>{reset();start.focus();};
  close.onclick=()=>{
    panel.hidden=true;start.hidden=false;start.textContent="Misura 3D";start.focus();
  };
  start.onclick=()=>{
    if(!active){reset();return;}
    active=false;start.dataset.active="false";
    start.hidden=true;panel.hidden=false;
    const s=sample.summary();
    if(!s){
      result.textContent="Avvia il tempo di gioco o muovi la telecamera, poi termina la misura.";
    }else{
      const {geometries,textures}=renderer.info.memory;
      const {width,height}=renderer.domElement;
      const heap=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize;
      result.textContent=[
        s.fps.toFixed(1)+" FPS · "+s.n+" intervalli"+(s.n<60?" · prova breve":""),
        "Mediana "+s.median.toFixed(1)+" ms · p95 "+s.p95.toFixed(1)+" ms",
        "Ultimo frame · "+width+" × "+height+" · "+names[quality],
        calls+" disegni · "+triangles.toLocaleString("it-IT")+" triangoli",
        geometries+" geometrie · "+textures+" texture",
        heap?"Memoria JS stimata "+(heap/1048576).toFixed(1)+" MiB":"",
      ].filter(Boolean).join("\n");
    }
    close.focus();
  };
  const pause=()=>sample.pause();
  document.addEventListener("visibilitychange",pause);
  container.append(host);
  return {
    pause,
    record(now:number,continuous:boolean,tier:QualityTier){
      if(!active)return;
      if(!continuous||document.hidden){sample.pause();return;}
      sample.add(now);
      quality=tier;calls=renderer.info.render.calls;triangles=renderer.info.render.triangles;
      const sec=Math.floor(sample.elapsed/1000);
      if(sec>second){second=sec;start.textContent="Termina · "+sec+" s";}
    },
    dispose(){
      active=false;document.removeEventListener("visibilitychange",pause);
      host.remove();
    },
  };
}
