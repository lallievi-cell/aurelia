import { load } from "./aurelia-test-loader.mjs";
const model = load("src/tycoon/model.ts");

export function accessCampus() {
  const ok = result => {
    if (typeof result === "string") throw new Error(result);
    return result;
  };
  let g = model.newGame("Aurelia", "biologici", 2);
  g.owned.push("produzione");
  g.tech.push("gmp", "classeC", "asettico");
  g.cash = 1e7;
  for (let r = 6; r <= 14; r++) {
    if (!g.tiles[r][3].corridor) g = ok(model.placeCorridor(g, 3, r));
  }
  g = ok(model.placeRoom(g, "gown", 1, 5));
  const station = g.rooms.at(-1).id;
  g = ok(model.installGear(g, station, 0, "armadietti"));
  g = ok(model.placeRoom(g, "plant", 4, 10));
  const plant = g.rooms.at(-1).id;
  const op = g.staff.find(s => s.role === "operator");
  g.staff.push({ ...op, id: "zz", name: "Nina" });
  g = ok(model.assign(g, op.id, plant));
  g = ok(model.assign(g, "zz", plant));
  g = ok(model.installGear(g, plant, 0, "reattore-gmp"));
  g = ok(model.placeRoom(g, "qc", 4, 6));
  const lab = g.rooms.at(-1).id;
  g = ok(model.installGear(g, lab, 0, "bilancia"));
  g.staff.push({ ...op, id: "analyst", role: "qa", name: "Olga", roomId: lab });
  return { g: model.normalize(g), station, plant, first: op.id };
}
