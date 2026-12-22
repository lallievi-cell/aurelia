import * as THREE from "three";

let cachedScreenTexture: THREE.CanvasTexture | null = null;

/**
 * Shared procedural telemetry screen texture for 3D equipment consoles.
 * Module-cached and never disposed by individual equipment instances.
 * Returns null in headless Node environments without a DOM canvas.
 */
export function equipmentScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (cachedScreenTexture) return cachedScreenTexture;

  const w = 128;
  const h = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Deep ocean-teal background & subtle dark bezel
  ctx.fillStyle = "#112F35";
  ctx.fillRect(0, 0, w, h);

  // Subtle telemetry grid
  ctx.strokeStyle = "rgba(110, 230, 210, 0.14)";
  ctx.lineWidth = 1;
  for (let x = 16; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 16);
    ctx.lineTo(x + 0.5, h - 6);
    ctx.stroke();
  }
  for (let y = 24; y < h - 6; y += 14) {
    ctx.beginPath();
    ctx.moveTo(6, y + 0.5);
    ctx.lineTo(w - 6, y + 0.5);
    ctx.stroke();
  }

  // Top header bar with 3 status dots and status readout bar
  ctx.fillStyle = "#1A4850";
  ctx.fillRect(0, 0, w, 15);
  const dots = ["#4AE8A8", "#F4C458", "#6AD8F5"];
  dots.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(10 + idx * 10, 7.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "rgba(182, 246, 236, 0.72)";
  ctx.fillRect(w - 46, 5.5, 38, 4);

  // Upper-mid glowing cyan-mint chromatogram / sinusoidal curve + translucent fill
  const pts: Array<[number, number]> = [
    [6, 54],
    [16, 52],
    [24, 42],
    [32, 50],
    [40, 26],
    [48, 49],
    [58, 52],
    [68, 34],
    [76, 48],
    [88, 22],
    [98, 47],
    [110, 38],
    [122, 51],
  ];
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], 56);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineTo(pts[pts.length - 1]![0], 56);
  ctx.closePath();
  ctx.fillStyle = "rgba(107, 248, 224, 0.22)";
  ctx.fill();

  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = "#6BF8E0";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Lower-left horizontal readout bars
  ctx.fillStyle = "rgba(107, 248, 224, 0.20)";
  ctx.fillRect(8, 66, 52, 7);
  ctx.fillStyle = "#48DCB8";
  ctx.fillRect(8, 66, 38, 7);

  ctx.fillStyle = "rgba(242, 201, 100, 0.20)";
  ctx.fillRect(8, 78, 52, 7);
  ctx.fillStyle = "#F2C964";
  ctx.fillRect(8, 78, 29, 7);

  // Lower-right 4 crisp vertical bar-chart columns
  const bars = [
    { color: "#48DCB8", bh: 18 },
    { color: "#F2C964", bh: 24 },
    { color: "#5CD6F5", bh: 14 },
    { color: "#7BF29A", bh: 22 },
  ];
  bars.forEach((bar, i) => {
    const bx = 74 + i * 12;
    const by = 86 - bar.bh;
    ctx.fillStyle = bar.color;
    ctx.fillRect(bx, by, 8, bar.bh);
  });

  // Thin dark bezel border
  ctx.strokeStyle = "#0A1F24";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  cachedScreenTexture = tex;
  return tex;
}
