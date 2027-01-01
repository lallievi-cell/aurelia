import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const { filterGlossary, GLOSSARY, glossaryEntry } = load("src/tycoon/engine/glossary.ts");

test("UX8.4 · le 22 ricerche di UX8.0 portano subito alla scheda pertinente", () => {
  const cases = {
    farmaco: "pipeline",
    "perdo soldi": "mantenimento",
    "come assumere": "assunzione",
    assumere: "assunzione",
    prestito: "prestito",
    debito: "prestito",
    blackout: "energia-kw",
    corrente: "energia-kw",
    guasto: "manutenzione-guasti",
    coda: "capacita-qc",
    morale: "morale",
    energia: "energia",
    QC: "sigla-qc",
    GMP: "sigla-gmp",
    API: "sigla-api",
    brevettare: "licenza",
    licenza: "licenza",
    stelle: "stelle",
    consegna: "consegna",
    stipendi: "mantenimento",
    filtro: "velocita-linea",
    "cambio turno": "cambio-turno",
  };
  for (const [q, id] of Object.entries(cases)) assert.equal(filterGlossary(q, "all")[0]?.id, id, q);
});

test("UX8.4 · domande, vecchi nomi, filtri, sigle e parole in ordine diverso", () => {
  for (const [q, id] of [
    ["  Cos’è il Q.C.? ", "sigla-qc"],
    ["Cosa vuol dire CDMO?", "sigla-cdmo"],
    ["Come mai perdo soldi?", "mantenimento"],
    ["Come faccio ad assumere?", "assunzione"],
    ["Perché manca la corrente?", "energia-kw"],
    ["qc capacita", "capacita-qc"],
    ["Copertura QC", "copertura"],
    ["Pipeline molecolare", "pipeline"],
    ["Lead", "pipeline"],
    ["Licensing", "licenza"],
    ["stockout", "scorte-prodotti"],
  ])
    assert.equal(filterGlossary(q, "all")[0]?.id, id, q);
  assert.deepEqual(filterGlossary("...", "all"), []);
  assert.deepEqual(filterGlossary("xyz", "all"), []);
  assert.deepEqual(filterGlossary("   ", "all"), GLOSSARY);
  assert.deepEqual(filterGlossary("prestito", "personale"), []);
  assert.equal(filterGlossary("come assumere", "starter")[0].id, "assunzione");
  assert.ok(!filterGlossary("api", "all").some((e) => e.id === "capacita-qc"));
});

test("UX8.4 · una spiegazione breve, un consiglio, approfondimenti facoltativi", () => {
  for (const e of GLOSSARY) {
    assert.equal(filterGlossary(e.term, "all")[0]?.id, e.id);
    assert.ok(e.summary.split(/\s+/).length <= 22, e.id);
    assert.ok(e.tip.split(/\s+/).length <= 27, e.id);
    assert.doesNotMatch(e.summary, /\b(pipeline|lead|licensing|upkeep|stockout|trial)\b/i, e.id);
    for (const id of e.related ?? []) assert.ok(glossaryEntry(id), id);
  }
  assert.match(glossaryEntry("rischio-scarti").summary, /rifarlo/);
  assert.match(glossaryEntry("mantenimento").example, /spenta/);
  assert.match(glossaryEntry("scorte-prodotti").numbers, /62% del ricavo/);
});
