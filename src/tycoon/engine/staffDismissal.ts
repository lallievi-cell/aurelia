import { campusRoomName, lessonPartner, staffIn, type Game, type Staff } from "@/tycoon/model";

/** Never reprice an old enrolment using today's mastery or a newly earned level. */
export function dismissalQuote(game: Game, member: Staff) {
  const { course, recovery } = member;
  const activity = course ?? recovery;
  const homeId = activity ? activity.home : member.roomId;
  const home = game.rooms.find((r) => r.id === homeId);
  const others = home
    ? staffIn(game, home.id, member.role).filter(
        (s) => s.id !== member.id && !s.course && !s.recovery,
      )
    : [];
  const cover = others.some((s) => game.staffMotion?.[s.id]?.state === "arrived")
    ? "resta personale in servizio"
    : others.some((s) => game.staffMotion?.[s.id]?.state === "walking")
      ? "sostituto in arrivo"
      : others.length
        ? "chi lo sostituisce ha il percorso bloccato"
        : "nessun altro addetto";
  const department = home
    ? campusRoomName(game, home) + " · " + cover
    : homeId
      ? "Il reparto di origine non esiste più."
      : "Nessun reparto assegnato.";
  const parts: string[] = [];
  const complete = course ? course.modules >= 2 : recovery?.left === 0;
  const paid = activity?.paid;
  const partner = lessonPartner(game, member);
  if (activity) {
    if (complete) parts.push("Attività conclusa. Non rientrerà in servizio.");
    else {
      const name = recovery
        ? "Recupero"
        : course?.target
          ? "Corso di qualifica"
          : course?.mode === "tutor"
            ? "Tutoraggio"
            : course?.mode === "pair"
              ? "Corso in coppia"
              : "Corso";
      const effect = activity.returning ? " già interrotto" : " interrotto";
      const fee =
        typeof paid === "number" && Number.isSafeInteger(paid) && paid > 0
          ? paid.toLocaleString("it-IT", { useGrouping: true }) +
            " € già pagati, senza rimborso."
          : "Nessun rimborso.";
      parts.push(name + effect + ". " + fee);
      if (partner && !activity.returning) parts.push("Anche " + partner.name + " lascia il corso.");
    }
  }
  const booked = game.rooms.find((r) => r.id === member.booking);
  if (booked)
    parts.push(
      "Salta il turno in " +
        campusRoomName(game, booked) +
        " della settimana " +
        (game.week + 1) +
        ".",
    );
  const origin =
    member.shift && game.rooms.find((r) => r.id === member.shift?.home && r.id !== member.roomId);
  if (origin) parts.push("Non tornerà in " + campusRoomName(game, origin) + ".");
  const cost = member.salary * 2;
  return { cost, balance: game.cash - cost, department, detail: parts.join(" ") };
}
