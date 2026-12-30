// Snapshot the installed catalogue and the first screen of each difficulty.
// Prices and dependencies are the game's, not estimates of player behaviour.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { GLOSSARY, filterGlossary } = load("src/tycoon/engine/glossary.ts");
const { technologyOverview, technologyAtlasLayout } = load(
  "src/tycoon/engine/technologyOverview.ts",
);
const { DECOR_CATALOG: decor } = load("src/tycoon/engine/roomComfort.ts");
const { DECISION_EVENTS: events } = load("src/tycoon/events.ts");
const { CAMPUS_ANNOUNCEMENTS: radio } = load("src/tycoon/engine/campusAnnouncements.ts");
const { ROOMS, GEAR, TECH } = model;
const words = (value) => value?.match(/[\p{L}\p{N}]+(?:[’'.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const lengthSummary = (texts) => {
  const sizes = texts.map(words).sort((a, b) => a - b);
  return {
    n: sizes.length,
    words: sizes.reduce((a, b) => a + b, 0),
    median: sizes[Math.floor((sizes.length - 1) / 2)],
    max: sizes.at(-1),
  };
};
const atlas = technologyAtlasLayout(undefined, true);
const first = [];
for (const difficulty of ["standard", "sfida", "sandbox"])
  for (const focus of ["sintesi", "biologici"]) {
    const game = model.newGame("Riviera", focus, 2, difficulty);
    assert.equal(model.gameDifficulty(game), difficulty);
    const { ready, owned, blocked } = technologyOverview(game);
    first.push({
      difficulty,
      focus,
      cash: game.cash,
      owned,
      ready,
      blocked,
      rooms: ROOMS.filter(
        (r) =>
          r.type !== "hq" &&
          model.roomAllowedOnLand(game, r, "fondazione") &&
          !model.roomBuildGate(game, r.type),
      ).map((r) => r.name),
    });
  }
const rooms = ROOMS.map((room) => ({
  type: room.type,
  name: room.name,
  tech: room.tech,
  legacyParcels: room.parcels,
  entry: room.shell,
  weekly: room.upkeep,
  gear: GEAR.filter((g) => g.room === room.type).map((g) => g.name),
}));
assert.equal(rooms.flatMap((r) => r.gear).length, GEAR.length);
const catalogue = {
  rooms: rooms.length,
  gear: GEAR.length,
  tech: TECH.length,
  decor: decor.length,
  comfort: decor.filter((d) => d.weight > 0).length,
  supports: decor.filter((d) => !d.weight && d.cost === 1500).length,
  aesthetic: decor.filter((d) => !d.weight && d.cost === 750).length,
  events: events.length,
  radio: radio.length,
};
const questions = [
  "farmaco",
  "perdo soldi",
  "come assumere",
  "assumere",
  "prestito",
  "debito",
  "blackout",
  "corrente",
  "guasto",
  "coda",
  "morale",
  "energia",
  "QC",
  "GMP",
  "API",
  "brevettare",
  "licenza",
  "stelle",
  "consegna",
  "stipendi",
  "filtro",
  "cambio turno",
];
const output = {
  catalogue,
  first,
  rooms,
  atlas: {
    w: atlas.width,
    h: atlas.height,
    nodes: atlas.nodes.length,
    edges: atlas.edges.length,
    across: atlas.edges.filter((e) => e.crossBranch).length,
  },
  copy: {
    summary: lengthSummary(GLOSSARY.map((e) => e.summary)),
    full: lengthSummary(
      GLOSSARY.map((e) => [e.summary, e.example, e.tip, e.numbers].filter(Boolean).join(" ")),
    ),
    starter: GLOSSARY.filter((e) => e.starter).length,
    room: lengthSummary(ROOMS.map((r) => r.blurb)),
    tech: lengthSummary(TECH.map((t) => t.blurb)),
    queries: questions.map((q) => ({
      q,
      matches: filterGlossary(q, "all").length,
      top: filterGlossary(q, "all")[0]?.term ?? null,
    })),
  },
};
console.log(JSON.stringify(output, null, 2));
