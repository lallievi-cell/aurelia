import { withoutFloating } from "@/tycoon/floating";
import {
  assign,
  headroom,
  hire,
  hireCost,
  roomOnline,
  seatsFor,
  type Game,
  type Role,
  type Staff,
} from "@/tycoon/model";

const available = (s: Staff) => !s.roomId && !s.booking && !s.course && !s.recovery;
const canJoin = (game: Game, person: Staff) =>
  available(person) && !game.staff.some((s) => s.id === person.id);

function offerBlock(game: Game, person?: Staff): string | null {
  if (!person) return "Nessun candidato disponibile.";
  if (person.leave > 0 && person.leave < game.week) return "Candidatura scaduta.";
  if (!canJoin(game, person)) return "Candidatura non più disponibile.";
  if (game.staff.length >= headroom(game)) return "Direzione piena.";
  const missing = hireCost(person.skill) - game.cash;
  if (missing > 0) return "Mancano " + missing.toLocaleString("it-IT") + " €.";
  return null;
}

/** One recommendation for the building estimate and its room. Prefer people
 * already on payroll, then the lowest up-front cost and weekly salary. */
export function starterStaff(game: Game, role: Role) {
  const free = game.staff.find((s) => s.role === role && available(s));
  const candidate = free
    ? undefined
    : game.candidates
        .filter((s) => s.role === role && canJoin(game, s) && !(s.leave > 0 && s.leave < game.week))
        .sort(
          (a, b) =>
            hireCost(a.skill) - hireCost(b.skill) ||
            a.salary - b.salary ||
            a.id.localeCompare(b.id),
        )[0];
  return { free, candidate, reason: free ? null : offerBlock(game, candidate) };
}

/** A rejected assignment never publishes the intermediate hire. */
export function hireForRoom(game: Game, candidateId: string, roomId: string): Game | string {
  const person = game.candidates.find((s) => s.id === candidateId);
  if (!person) return "Candidatura non più disponibile.";
  const block = offerBlock(game, person);
  if (block) return block;
  const room = game.rooms.find((r) => r.id === roomId);
  if (!room || !seatsFor(game, person).some((seat) => seat.id === roomId && seat.open))
    return "Il posto non è più disponibile.";
  if (!roomOnline(game, room)) return "Ricollega la stanza alla Direzione.";
  const hired = hire(game, candidateId);
  if (typeof hired === "string") return hired;
  if (hired === game) return "Candidatura non più disponibile.";
  const assigned = assign(hired, candidateId, roomId);
  if (typeof assigned === "string") return assigned;
  if (!assigned.staff.some((s) => s.id === candidateId && s.roomId === roomId))
    return "Il posto non è più disponibile.";
  return assigned;
}

/** Only preview on request. The first operator can also earn a one-time award. */
export function roomHireQuote(game: Game, candidateId: string, roomId: string) {
  const result = withoutFloating(() => hireForRoom(game, candidateId, roomId));
  if (typeof result === "string") return result;
  const member = result.staff.find((s) => s.id === candidateId)!;
  const cost = hireCost(member.skill);
  return { cost, balance: result.cash, reward: result.cash - game.cash + cost };
}
