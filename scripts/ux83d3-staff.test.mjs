import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { campus, model as m, person, reload } from "./ux83d3-fixture.mjs";

const { staffVacancies } = load("src/tycoon/engine/staffVacancies.ts");
const { dismissalQuote } = load("src/tycoon/engine/staffDismissal.ts");
const { recruitmentOverview } = load("src/tycoon/engine/recruitmentOverview.ts");
const { hireForRoom, roomHireQuote } = load("src/tycoon/engine/roomHire.ts");
const target = (g, id) => g.rooms.find((r) => r.id === id);
const vacancy = (g, home) => staffVacancies(g, "operator").find((v) => v.id === home);
const quote = (g, id) => dismissalQuote(g, person(g, id));
const seat = (g, home, member) => m.seatsFor(g, member).find((s) => s.id === home);
const need = (g) => recruitmentOverview(g, "operator").rows[0].need;

test("PE03 · a handover shares one seat across two weeks and leaves the other assignable", () => {
  const { g, home, op } = campus("relay");
  const snap = JSON.stringify(g);
  assert.deepEqual(m.roomStaffCapacity(g, target(g, home)), {
    used: 1,
    capacity: 2,
    vacant: 1,
    assignableVacant: 1,
    reserved: 0,
  });
  assert.equal(vacancy(g, home).assignableVacant, 1);
  assert.equal(seat(g, home, person(g, "free")).open, true);
  assert.equal(vacancy(g, home).handover.incoming.id, "next");
  assert.equal(vacancy(g, home).handover.outgoing.id, op);
  assert.equal(need(g), 0);
  const next = reload(m.assign(g, "free", home));
  assert.equal(vacancy(next, home), undefined);
  assert.equal(typeof m.assign(next, "free", home), "object");
  assert.equal(typeof hireForRoom(next, "offer", home), "string");
  const shift = m.tick(next);
  assert.equal(person(shift, op).roomId, null);
  assert.equal(person(shift, "next").roomId, home);
  assert.equal(person(shift, "free").roomId, home);
  assert.equal(m.staffIn(shift, home).length, 2);
  const returned = m.tick(reload(shift));
  assert.equal(person(returned, "next").roomId, null);
  assert.equal(vacancy(returned, home).assignableVacant, 1);
  assert.equal(JSON.stringify(g), snap);
});

test("PE03 · permanent coverage, renewal, cancellation and free hires share the assignment limits", () => {
  const { g, home, op } = campus("relay");
  const renewed = m.bookShift(g, home, op);
  assert.equal(vacancy(renewed, home).assignableVacant, 0);
  assert.equal(vacancy(renewed, home).reserved, 1);
  assert.equal(vacancy(renewed, home).handover, null);
  assert.equal(seat(renewed, home, person(g, "free")).open, false);
  assert.equal(typeof m.assign(renewed, "free", home), "string");
  assert.equal(need(renewed), 0);
  const released = m.bookShift(renewed, home, op);
  assert.equal(vacancy(released, home).assignableVacant, 1);
  const booked = m.bookShift(released, home, "free");
  assert.equal(vacancy(booked, home).assignableVacant, 0);
  assert.equal(typeof m.assign(booked, op, home), "string");
  assert.equal(m.staffIn(m.tick(booked), home).length, 2);
});

test("PE03 · actual loan returns to its original department while the replacement clocks in", () => {
  const { g, home, op } = campus("reserved");
  g.tech.push("pause");
  let next = m.placeRoom(m.bookShift(g, home, "next"), "cafe", 0, 5);
  const cafe = next.rooms.at(-1).id;
  if (!m.roomOnline(next, target(next, cafe)))
    next = m.placeCorridors(next, m.connectionPlan(next, target(next, cafe)));
  assert.equal(m.roomOnline(next, target(next, cafe)), true);
  next = m.assign(next, op, cafe);
  next = m.tick(m.bookShift(next, home, op));
  assert.equal(person(next, op).shift.home, cafe);
  assert.match(quote(next, op).detail, /Caffetteria/);
  next = m.bookShift(next, home, "next");
  assert.equal(vacancy(next, home).assignableVacant, 1);
  assert.equal(need(next), 1);
  const after = m.tick(reload(hireForRoom(next, "offer", home)));
  assert.equal(person(after, op).roomId, cafe);
  assert.equal(person(after, "next").roomId, home);
  assert.equal(person(after, "offer").roomId, home);
  assert.equal(m.staffIn(m.tick(after), home).length, 1);
});

test("PE05 · one reservation blocks only room placement and never charges on a failed hire", () => {
  const { g, home } = campus("reserved");
  const prev = JSON.stringify(g);
  assert.equal(vacancy(g, home).assignableVacant, 0);
  assert.equal(need(g), 0);
  assert.equal(typeof roomHireQuote(g, "offer", home), "string");
  assert.equal(typeof hireForRoom(g, "offer", home), "string");
  const hired = reload(m.hire(g, "offer"));
  assert.equal(person(hired, "offer").roomId, null);
  assert.equal(g.cash - hired.cash, m.hireCost(person(hired, "offer").skill));
  assert.equal(typeof m.assign(hired, "offer", home), "string");
  const released = m.bookShift(hired, home, "next");
  assert.equal(person(m.assign(released, "offer", home), "offer").roomId, home);
  assert.equal(JSON.stringify(g), prev);
});

test("PE05 · a booked worker is not available for a second vacancy, including on the last candidate week", () => {
  const { g, home, op } = campus("empty");
  assert.equal(need(g), 0);
  const open = m.assign(m.bookShift(g, home, op), op, home);
  assert.equal(need(open), 0);
  const other = m.bookShift(g, home, op);
  other.staff = other.staff.filter((s) => s.id !== op);
  assert.equal(need(other), 1);
  other.candidates[0].leave = other.week;
  assert.equal(typeof hireForRoom(other, "offer", home), "object");
  other.week++;
  assert.equal(typeof m.hire(other, "offer"), "string");
  assert.equal(typeof hireForRoom(other, "offer", home), "string");
  assert.equal(recruitmentOverview(other, "operator").rows.length, 0);
});

test("PE05 · no team hire bypass for cash or office capacity", () => {
  const { g } = campus("reserved");
  const poor = { ...g, cash: m.hireCost(g.candidates[0].skill) - 1 };
  assert.equal(recruitmentOverview(poor).rows[0].reason, "cash");
  assert.equal(typeof m.hire(poor, "offer"), "string");
  while (g.staff.length < m.headroom(g))
    g.staff.push({ ...g.staff[0], id: "staff" + g.staff.length });
  assert.equal(recruitmentOverview(g).rows[0].reason, "capacity");
  assert.equal(typeof m.hire(g, "offer"), "string");
});

for (const [mode, fee] of [
  ["course", 18900],
  ["pair", 36000],
  ["tutor", 11340],
  ["qualification", 24000],
  ["recovery", 8000],
]) {
  test("PE04 · " + mode + " remembers the actual charge and only deducts severance", () => {
    const { g, op, qa } = campus(mode);
    const id = mode === "recovery" ? qa : op;
    const saved = reload({ ...g, mastered: ["formazione", "tutoraggio", "didattica", "recupero"] });
    const before = JSON.stringify(saved);
    const { cost, balance, department, detail } = quote(saved, id);
    assert.match(department, mode === "recovery" ? /Laboratorio QC/ : /Locale pilota/);
    assert.doesNotMatch(department, /Aula|Centro benessere/);
    assert.match(detail, /senza rimborso/i);
    assert.ok(detail.replaceAll(".", "").includes(fee + " €"), detail);
    assert.equal(cost, person(g, id).salary * 2);
    assert.equal(JSON.stringify(saved), before);
    const gone = m.dismiss(saved, id);
    assert.equal(gone.cash, balance);
    assert.equal(gone.cash, g.cash - cost);
    assert.equal(person(gone, id), undefined);
    assert.equal(m.dismiss(gone, id).cash, balance);
    if (["pair", "tutor"].includes(mode)) {
      assert.ok(detail.includes(person(g, qa).name));
      assert.ok(
        quote(saved, qa)
          .detail.replaceAll(".", "")
          .includes(fee + " €"),
      );
      assert.equal(person(gone, qa).course.returning, true);
      assert.equal(person(m.tick(gone), qa).course, undefined);
    }
  });
}

test("PE04 · no fictional historical fee or classroom job with a missing or unassigned home", () => {
  const { g, op, home } = campus("course");
  const member = person(g, op);
  delete member.course.paid;
  const legacy = quote(reload(g), op);
  assert.match(legacy.detail, /nessun rimborso/i);
  assert.doesNotMatch(legacy.detail, /€|Aula/);
  member.course.home = null;
  assert.match(quote(g, op).department, /Nessun reparto/);
  member.course.home = home;
  g.rooms = g.rooms.filter((r) => r.id !== home);
  assert.match(quote(g, op).department, /non esiste più/);
});

test("PE04 · replacement, completed sessions, withdrawal and normal return", () => {
  for (const mode of ["course", "recovery"]) {
    const { g, op, qa } = campus(mode),
      id = mode === "course" ? op : qa;
    const student = person(g, id);
    const alt = { ...student, roomId: null, id: "relief", name: "Lia" };
    delete alt.course;
    delete alt.recovery;
    const home = (student.course ?? student.recovery).home;
    const withCover = m.assign({ ...g, staff: [...g.staff, alt] }, alt.id, home);
    assert.doesNotMatch(quote(withCover, id).department, /nessun altro addetto/);
    const cancelled = mode === "course" ? m.withdrawCourse(g, id) : m.cancelRecovery(g, id);
    assert.match(quote(cancelled, id).detail, /già interrotto/i);
    const done = m.tick(m.tick(g));
    assert.match(quote(done, id).detail, /conclusa/i);
    assert.doesNotMatch(quote(done, id).detail, /interrotto/);
    const returned = m.tick(reload(done));
    assert.equal(person(returned, id).roomId, home);
    assert.doesNotMatch(quote(returned, id).detail, /rimborso|interrotto/);
  }
});

test("PE03 · every legal mix of permanent, outgoing, renewed and incoming staff over one to three seats", () => {
  const { g, home, op } = campus("reserved");
  const template = { ...person(g, op), roomId: null };
  let checked = 0;
  for (const cap of [1, 2, 3]) {
    const base = cap === 1 ? m.resizeRoom(g, home, { c: 4, r: 0, w: 3, h: 2 }) : structuredClone(g);
    if (cap === 3) target(base, home).level = 3;
    assert.equal(m.slotsFor(target(base, home)), cap);
    // Compare each preview with actual placement and with both changes of shift.
    for (let fixed = 0; fixed <= cap; fixed++)
      for (let renewed = 0; renewed <= cap - fixed; renewed++)
        for (let leaving = 0; leaving <= cap - fixed - renewed; leaving++)
          for (let arriving = 0; arriving <= cap - fixed - renewed; arriving++) {
            const game = structuredClone(base);
            game.staff = [{ ...template, id: "worker" }];
            const add = (count, fields) => {
              for (let i = 0; i < count; i++)
                game.staff.push({ ...template, id: "w" + game.staff.length, ...fields });
            };
            add(fixed, { roomId: home });
            add(renewed, { roomId: home, shift: { room: home, home: null }, booking: home });
            add(leaving, { roomId: home, shift: { room: home, home: null } });
            add(arriving, { booking: home });
            const worker = person(game, "worker");
            const row = vacancy(game, home);
            const assigned = m.assign(game, worker.id, home);
            const open = typeof assigned !== "string";
            assert.equal((row?.assignableVacant ?? 0) > 0, open);
            assert.equal(seat(game, home, worker).open, open);
            assert.equal(typeof roomHireQuote(game, "offer", home) !== "string", open);
            const entered = m.tick(reload(open ? assigned : game));
            assert.equal(
              m.staffIn(entered, home).length,
              fixed + renewed + arriving + Number(open),
            );
            assert.ok(m.staffIn(entered, home).length <= cap);
            assert.equal(m.staffIn(m.tick(entered), home).length, fixed + Number(open));
            checked++;
          }
  }
  console.log("Staff mixes checked", checked);
});

test("PE03 · a fully reserved empty pilot never suggests an impossible assignment", () => {
  const { roomIssue } = load("src/tycoon/engine/guidance.ts");
  const { roomDiagnostics } = load("src/tycoon/engine/roomDiagnostics.ts");
  const { g, home, op } = campus("empty");
  const room = target(g, home);
  const issue = roomIssue(g, room);
  const diagnostic = roomDiagnostics(g, room).find((d) => d.code === "staff");
  assert.equal(issue.title, "Turno prenotato");
  assert.equal(issue.detail, diagnostic.detail);
  assert.match(issue.detail, /settimana 2/);
  const released = m.bookShift(g, home, op);
  assert.match(roomIssue(released, target(released, home)).detail, /Assegna/);
});
