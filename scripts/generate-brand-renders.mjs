import { build } from "vite";
import { chromium } from "playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
await mkdir(resolve(root, "public/brand"), { recursive: true });

const emblemSvg = await readFile(resolve(root, "public/brand/emblem.svg"), "utf8");

const { output } = await build({
  configFile: false,
  logLevel: "error",
  resolve: {
    alias: { "@": resolve(root, "src") },
  },
  plugins: [
    {
      name: "brand-render-entry",
      resolveId(id) {
        if (id === "brand-render-entry") return id;
      },
      load(id) {
        if (id === "brand-render-entry") {
          return `
            import * as M from "@/tycoon/model";
            import { setupPilot } from "@/tycoon/engine/simulator";
            import { ThreeCampus } from "@/tycoon/threeCampus";
            window.__brandRender = { M, setupPilot, ThreeCampus };
          `;
        }
      },
    },
  ],
  build: {
    write: false,
    rollupOptions: {
      input: "brand-render-entry",
      output: { format: "iife" },
    },
  },
});

const jsBundle = output.find((chunk) => chunk.type === "chunk").code;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("PAGEERROR:", e));
  await page.setContent(`
    <!doctype html>
    <html lang="it">
    <head>
      <meta charset="utf-8"/>
      <style>
        html, body { margin: 0; padding: 0; background: #102a30; overflow: hidden; }
        #stage { position: fixed; inset: 0; width: 1440px; height: 900px; }
      </style>
    </head>
    <body>
      <div id="stage"></div>
    </body>
    </html>
  `);
  await page.addScriptTag({ content: jsBundle });

  const setupInfo = await page.evaluate(() => {
    const { M, setupPilot, ThreeCampus } = window.__brandRender;
    let g = M.newGame("Pharma Campus", "biologici", 2, "sandbox");
    const tryApply = (r) => {
      if (typeof r !== "string") {
        g = r;
        return true;
      }
      return false;
    };

    const base = setupPilot(g);
    g = base.game;
    for (const t of [
      "gmp",
      "analitica",
      "asettico",
      "classeC",
      "reattore50",
      "scaleup",
      "freddo",
      "benessere",
      "socialita",
      "recupero",
      "scoperta",
      "rinnovi",
      "monitoraggio",
      "manutenzione",
      "packaging",
      "utilities",
    ]) {
      if (!g.tech.includes(t)) g.tech.push(t);
    }

    // Unlock adjacent parcels so the campus feels expansive and lush
    for (const p of ["scienza", "logistica", "produzione", "qualita"]) {
      if (!g.owned.includes(p)) g.owned.push(p);
    }

    const pilot = g.rooms.find((r) => r.type === "pilot");
    const qc = g.rooms.find((r) => r.type === "qc");
    const wh = g.rooms.find((r) => r.type === "warehouse");

    if (pilot) {
      if (pilot.slots[1] && !pilot.slots[1].item) tryApply(M.installGear(g, pilot.id, 1, "cappa"));
      if (pilot.slots[2] && !pilot.slots[2].item) tryApply(M.installGear(g, pilot.id, 2, "banco"));
      tryApply(M.upgradeRoom(g, pilot.id));
    }
    if (qc) {
      if (qc.slots[1] && !qc.slots[1].item) tryApply(M.installGear(g, qc.id, 1, "hplc"));
      if (qc.slots[2] && !qc.slots[2].item) tryApply(M.installGear(g, qc.id, 2, "spettrometro"));
    }
    if (wh) {
      const empty = wh.slots.findIndex((s) => !s.item);
      if (empty >= 0) tryApply(M.installGear(g, wh.id, empty, "scaffale", "solvent"));
    }

    // Place extra rooms adjacent to central corridor spine (r=3..4 and c=7)
    const placeFirst = (type, coords) => {
      for (const [c, r] of coords) {
        if (tryApply(M.placeRoom(g, type, c, r))) return true;
      }
      return false;
    };

    placeFirst("sterile", [[8, 0], [8, 1], [7, 0]]);
    placeFirst("discovery", [[12, 0], [12, 1], [12, 4]]);
    placeFirst("power", [[8, 4], [12, 4], [4, 7]]);
    placeFirst("lounge", [[0, 6], [1, 6], [10, 4]]);

    // Fill corridors along row 3..4 connecting HQ -> pilot/qc -> sterile -> discovery -> power
    for (let r = 0; r < g.tiles.length; r++) {
      for (let c = 0; c < g.tiles[r].length; c++) {
        const shouldBridge =
          (r === 3 && c >= 3 && c <= 14) ||
          (r === 4 && c >= 7 && c <= 12) ||
          (c === 7 && r >= 0 && r <= 6) ||
          (c === 3 && r >= 2 && r <= 6) ||
          (c === 11 && r >= 0 && r <= 5);
        if (shouldBridge && !g.tiles[r][c].roomId && g.tiles[r][c].ground !== "garden") {
          g.tiles[r][c].corridor = true;
        }
      }
    }
    // Hug every room's front perimeter with corridor cells so NO room is disconnected
    for (const room of g.rooms) {
      const sideRow = room.r + room.h;
      if (sideRow < g.tiles.length) {
        for (let c = room.c; c < room.c + room.w; c++) {
          if (g.tiles[sideRow]?.[c] && !g.tiles[sideRow][c].roomId && g.tiles[sideRow][c].ground !== "garden") {
            g.tiles[sideRow][c].corridor = true;
          }
        }
      }
      const leftCol = room.c - 1;
      if (leftCol >= 0) {
        for (let r = room.r; r < room.r + room.h; r++) {
          if (g.tiles[r]?.[leftCol] && !g.tiles[r][leftCol].roomId && g.tiles[r][leftCol].ground !== "garden") {
            g.tiles[r][leftCol].corridor = true;
          }
        }
      }
    }
    if (M.refreshConnections) M.refreshConnections(g);

    const pw = g.rooms.find((r) => r.type === "power");
    if (pw) {
      if (pw.slots[0] && !pw.slots[0].item) tryApply(M.installGear(g, pw.id, 0, "trasformatore"));
      if (pw.slots[1] && !pw.slots[1].item) tryApply(M.installGear(g, pw.id, 1, "generatore"));
      tryApply(M.upgradeRoom(g, pw.id));
    }

    const sterile = g.rooms.find((r) => r.type === "sterile");
    if (sterile) {
      for (const [idx, gear] of ["isolatore", "bioreattore", "liofilizzatore", "riempitrice"].entries()) {
        if (sterile.slots[idx] && !sterile.slots[idx].item) tryApply(M.installGear(g, sterile.id, idx, gear));
      }
      const op2 = g.candidates.find((s) => s.role === "operator");
      if (op2 && tryApply(M.hire(g, op2.id))) {
        const hiredOp = g.staff.find((s) => s.id === op2.id);
        if (hiredOp) tryApply(M.assign(g, hiredOp.id, sterile.id));
      }
    }
    const discovery = g.rooms.find((r) => r.type === "discovery");
    if (discovery) {
      if (discovery.slots[0] && !discovery.slots[0].item) tryApply(M.installGear(g, discovery.id, 0, "banco"));
      if (discovery.slots[1] && !discovery.slots[1].item) tryApply(M.installGear(g, discovery.id, 1, "microscopio"));
      let sci = g.candidates.find((s) => s.role === "scientist");
      if (sci && tryApply(M.hire(g, sci.id))) {
        const hiredSci = g.staff.find((s) => s.id === sci.id);
        if (hiredSci) tryApply(M.assign(g, hiredSci.id, discovery.id));
      } else {
        // Guarantee the showcase lab looks staffed with zero warning badges
        const existingSci = g.staff.find((s) => s.role === "scientist");
        if (existingSci) {
          existingSci.roomId = discovery.id;
        } else {
          g.staff.push({
            id: "demo-sci",
            name: "Elena Riva",
            role: "scientist",
            skill: 3,
            trait: "curioso",
            salary: 3800,
            roomId: discovery.id,
            energy: 95,
            morale: 88,
            xp: 0,
            perks: [],
          });
        }
      }
    }
    const lounge = g.rooms.find((r) => r.type === "lounge");
    if (lounge) {
      if (lounge.slots[0] && !lounge.slots[0].item) tryApply(M.installGear(g, lounge.id, 0, "divano"));
      if (lounge.slots[1] && !lounge.slots[1].item) tryApply(M.installGear(g, lounge.id, 1, "caffe"));
      if (lounge.slots[2] && !lounge.slots[2].item) tryApply(M.installGear(g, lounge.id, 2, "poltrona"));
    }
    // Give generous power supply directly in case showcase rooms draw extra kW
    if (pw) {
      for (const s of pw.slots) {
        if (s.item) s.item.level = 3;
      }
    }

    // Add tasteful decor
    if (pilot) pilot.decor = ["pianta-ulivo", "lavagna-lotto"];
    if (qc) qc.decor = ["pianta-felce", "bacheca-qualita"];
    if (sterile) sterile.decor = ["targa-qualita"];
    if (discovery) discovery.decor = ["pianta-ulivo", "portaschede"];
    if (lounge) lounge.decor = ["pianta-ulivo", "libreria-bassa"];

    // Place staff arrived inside their assigned rooms
    g.staffMotion = g.staffMotion || {};
    for (const s of g.staff) {
      if (!s.roomId) continue;
      const rm = g.rooms.find((r) => r.id === s.roomId);
      if (!rm) continue;
      g.staffMotion[s.id] = {
        cell: { c: rm.c + Math.floor(rm.w / 2), r: rm.r + Math.floor(rm.h / 2) },
        target: null,
        state: "arrived",
        remaining: [],
        traversed: [],
      };
    }

    // Suppress any runtime warnings/disconnected badges in showcase
    if (M.refreshStaffMotion) M.refreshStaffMotion(g);
    g.guideHidden = true;

    const el = document.getElementById("stage");
    const campus = new ThreeCampus(el, {
      onSelectRoom() {},
      onSelectTile() {},
      onSelectParcel() {},
    });
    campus.setPlayback(false, 1);
    campus.update(g, null, null);
    campus.resetView();
    window.__campus = campus;
    window.__demoGame = g;
    return {
      rooms: g.rooms.map((r) => ({ id: r.id, type: r.type, c: r.c, r: r.r, w: r.w, h: r.h, slots: r.slots.map((s) => s.item?.defId).filter(Boolean) })),
      pilotId: pilot?.id ?? null,
      sterileId: sterile?.id ?? null,
      hqId: g.rooms.find((r) => r.type === "hq")?.id ?? null,
    };
  });

  console.log("DEMO CAMPUS:", JSON.stringify(setupInfo));

  const waitFrames = async (count = 24) => {
    await page.evaluate(
      (n) =>
        new Promise((res) => {
          let i = 0;
          const step = () => {
            i++;
            if (i >= n) res();
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }),
      count,
    );
  };

  const waitCameraSettled = async () => {
    await page.waitForFunction(() => {
      const c = document.querySelector("#stage canvas");
      if (!c?.dataset.renderStats) return false;
      const s = JSON.parse(c.dataset.renderStats);
      return s.camera && s.camera.moving === false;
    }, { timeout: 15000 }).catch(() => {});
  };

  // 1) Hero wide campus render (1440x900)
  await page.evaluate(() => {
    const c = window.__campus;
    const g = window.__demoGame;
    c.update(g, null, null);
    c.resetView();
    c.setZoom(1.06);
  });
  await waitFrames(45);
  await waitCameraSettled();
  await page.waitForTimeout(250);
  const heroPng = await page.screenshot({ type: "png" });
  const heroWebp = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = 1440;
    cv.height = 900;
    const ctx = cv.getContext("2d");
    ctx.filter = "contrast(1.06) saturate(1.16) brightness(0.98)";
    ctx.drawImage(img, 0, 0, 1440, 900);
    return cv.toDataURL("image/webp", 0.86).split(",")[1];
  }, heroPng.toString("base64"));
  await writeFile(resolve(root, "public/brand/menu-hero.webp"), Buffer.from(heroWebp, "base64"));

  // 2) Close-up room cards (760x440) — directly drive target & zoom cleanly
  const captureRoom = async (roomId, outFile) => {
    await page.setViewportSize({ width: 760, height: 440 });
    await page.evaluate((roomId) => {
      const el = document.getElementById("stage");
      el.style.width = "760px";
      el.style.height = "440px";
      const c = window.__campus;
      const g = window.__demoGame;
      c.resize();
      c.update(g, roomId, null);
      c.focusSelectedRoom();
    }, roomId);
    // Let focus animation finish completely (ThreeCampus uses smooth transition)
    await page.waitForTimeout(450);
    await waitFrames(55);
    await waitCameraSettled();
    // Apply tight zoom now that camera target is centered on the room
    await page.evaluate(() => {
      const c = window.__campus;
      // Directly finish move if still interpolating, then tighten
      if (c.cameraMove) {
        c.targetPan.copy(c.cameraMove.toTarget);
        c.setZoomSpan(c.cameraMove.toZoom * 0.72);
        c.cameraMove = null;
        c.updateCameraPosition();
      } else {
        c.setZoom(0.72);
      }
      if (c.renderFrame) c.renderFrame();
    });
    await waitFrames(25);
    await page.waitForTimeout(200);
    const shot = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: 760, height: 440 } });
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const cv = document.createElement("canvas");
      cv.width = 760;
      cv.height = 440;
      const ctx = cv.getContext("2d");
      ctx.filter = "contrast(1.06) saturate(1.16)";
      ctx.drawImage(img, 0, 0, 760, 440);
      return cv.toDataURL("image/webp", 0.86).split(",")[1];
    }, shot.toString("base64"));
    await writeFile(resolve(root, outFile), Buffer.from(webp, "base64"));
  };

  if (setupInfo.pilotId) {
    await captureRoom(setupInfo.pilotId, "public/brand/focus-sintesi.webp");
  }
  if (setupInfo.sterileId) {
    await captureRoom(setupInfo.sterileId, "public/brand/focus-biologici.webp");
  }

  // 3) Compose og.jpg (1200x630) and x-banner.jpg (1200x264)
  const heroB64 = (await readFile(resolve(root, "public/brand/menu-hero.webp"))).toString("base64");
  const emblemB64 = Buffer.from(emblemSvg, "utf8").toString("base64");

  const makeCard = async (w, h, mode) => {
    const data = await page.evaluate(
      async ({ w, h, mode, heroB64, emblemB64 }) => {
        const hero = new Image();
        hero.src = "data:image/webp;base64," + heroB64;
        await hero.decode();
        const emb = new Image();
        emb.src = "data:image/svg+xml;base64," + emblemB64;
        await emb.decode();

        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext("2d");

        const scale = Math.max(w / hero.width, h / hero.height);
        const dw = hero.width * scale;
        const dh = hero.height * scale;
        const dx = w - dw + (dw - w) * 0.2;
        const dy = (h - dh) * 0.44;
        ctx.drawImage(hero, dx, dy, dw, dh);

        const grad = ctx.createLinearGradient(0, 0, w * 0.78, 0);
        grad.addColorStop(0, "rgba(10, 31, 36, 0.96)");
        grad.addColorStop(0.42, "rgba(12, 37, 43, 0.86)");
        grad.addColorStop(0.75, "rgba(12, 37, 43, 0.25)");
        grad.addColorStop(1, "rgba(12, 37, 43, 0.04)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(245, 184, 51, 0.6)";
        ctx.lineWidth = mode === "og" ? 4 : 2;
        ctx.strokeRect(mode === "og" ? 18 : 10, mode === "og" ? 18 : 10, w - (mode === "og" ? 36 : 20), h - (mode === "og" ? 36 : 20));

        if (mode === "og") {
          ctx.drawImage(emb, 62, 118, 126, 126);
          ctx.fillStyle = "#fde68a";
          ctx.font = "800 18px system-ui, sans-serif";
          ctx.fillText("GESTIONALE FARMACEUTICO 3D", 66, 286);

          ctx.fillStyle = "#fbf7ea";
          ctx.font = "800 72px Georgia, serif";
          ctx.fillText("Pharma Campus", 62, 368);

          ctx.save();
          ctx.translate(66, 392);
          ctx.fillStyle = "#f5b833";
          ctx.beginPath();
          ctx.roundRect(0, 0, 218, 54, 12);
          ctx.fill();
          ctx.fillStyle = "#0e292f";
          ctx.font = "900 32px system-ui, sans-serif";
          ctx.fillText("TYCOON", 36, 38);
          ctx.restore();

          ctx.fillStyle = "rgba(232, 244, 240, 0.92)";
          ctx.font = "500 26px system-ui, sans-serif";
          ctx.fillText("Da un laboratorio pilota a un impero farmaceutico.", 66, 502);
        } else {
          ctx.drawImage(emb, 38, 62, 140, 140);
          ctx.fillStyle = "#fbf7ea";
          ctx.font = "800 54px Georgia, serif";
          ctx.fillText("Pharma Campus", 204, 126);

          ctx.save();
          ctx.translate(206, 148);
          ctx.fillStyle = "#f5b833";
          ctx.beginPath();
          ctx.roundRect(0, 0, 168, 42, 10);
          ctx.fill();
          ctx.fillStyle = "#0e292f";
          ctx.font = "900 25px system-ui, sans-serif";
          ctx.fillText("TYCOON", 28, 30);
          ctx.restore();

          ctx.fillStyle = "rgba(232, 244, 240, 0.92)";
          ctx.font = "500 21px system-ui, sans-serif";
          ctx.fillText("Costruisci · Ricerca · Produci", 392, 177);
        }

        return cv.toDataURL("image/jpeg", 0.88).split(",")[1];
      },
      { w, h, mode, heroB64, emblemB64 },
    );
    return Buffer.from(data, "base64");
  };

  await writeFile(resolve(root, "public/og.jpg"), await makeCard(1200, 630, "og"));
  await writeFile(resolve(root, "public/x-banner.jpg"), await makeCard(1200, 264, "banner"));

  console.log("Generated polished brand renders successfully.");
} finally {
  await browser.close();
}
