import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
export const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
export const person = (game, id) => game.staff.find((s) => s.id === id);
export const reload = (game) => model.normalize(JSON.parse(JSON.stringify(game)));

export function campus(mode) {
  const pilot = setupPilot(model.newGame("Villa Olmo", "sintesi", 2));
  assert.deepEqual(pilot.errors, []);
  let g = pilot.game;
  g.guideHidden = true;
  g.cash = 800000;
  g.stats.batches = 2;
  g.tech.push("formazione", "modulare", "turni");
  const op = g.staff.find((s) => s.role === "operator").id;
  const qa = g.staff.find((s) => s.role === "qa").id;
  const home = person(g, op).roomId;
  const place = (game) => {
    assert.equal(typeof game, "object", String(game));
    g = game;
  };
  if (mode === "recovery") {
    g.tech.push("benessere", "selezione", "recupero");
    const site = loungeBuildCell(g, "wellness");
    place(model.placeRoom(g, "wellness", site.c, site.r));
    const room = g.rooms.at(-1).id;
    place(model.installGear(g, room, 0, "postazione-recupero"));
    place(model.installGear(g, room, 1, "console-appuntamenti"));
    person(g, qa).energy = 30;
    place(model.bookRecovery(g, room, qa, 2));
  } else if (["course", "pair", "tutor", "qualification"].includes(mode)) {
    g.tech.push("tutoraggio", "didattica", "specializzazione");
    place(model.placeRoom(g, "classroom", 0, 5));
    const room = g.rooms.at(-1).id;
    place(model.installGear(g, room, 0, "docente"));
    place(model.installGear(g, room, 1, "lavagna-aula"));
    place(model.tick(g));
    if (mode === "course") place(model.startCourse(g, room, op));
    else if (mode === "qualification") {
      place(model.installGear(g, room, 2, "banco-qualifiche"));
      place(model.startQualification(g, room, op, "pilot"));
    } else {
      person(g, qa).skill = 5;
      place(model.installGear(g, room, 2, model.lessonDesk(mode)));
      place(model.startJointCourse(g, room, op, qa, mode));
    }
  } else {
    place(model.resizeRoom(g, home, { c: 4, r: 0, w: 4, h: 2 }));
    const template = person(g, op);
    place(model.installGear(g, home, 1, "tabellone-turni"));
    const extra = (id, name) => ({ ...template, id, name, roomId: null });
    g.staff.push(extra("next", "Aldo Riva"));
    if (mode === "relay") {
      place(model.assign(g, op, null));
      place(model.bookShift(g, home, op));
      place(model.tick(g));
      g.staff.push(extra("free", "Marta Conti"));
    }
    if (mode === "empty") place(model.assign(g, op, null));
    place(model.bookShift(g, home, "next"));
    if (mode === "empty") place(model.bookShift(g, home, op));
    g.candidates = [{ ...extra("offer", "Clara Villa"), leave: g.week + 2 }];
  }
  return { g, op, home, qa };
}
