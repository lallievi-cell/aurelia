import { useContext } from "react";
import { CalendarClock, Check, ChevronRight } from "lucide-react";
import { BALANCE } from "@/tycoon/balance";
import { returnWeek, dealText } from "@/tycoon/engine/clientOffers";
import type { Game, Offer } from "@/tycoon/model";
import { ClientDirectory } from "./clientVisit";
import "./nara.css";

const rules = BALANCE.nara;

function dispatch(game: Game) {
  const p = game.nara;
  if (!p) return;
  if (!p.outcome)
    return {
      title: "Nara aspetta i fondi",
      when: "Risposta a S" + p.decision,
      until: p.decision,
      since: p.start,
      text:
        "«Se ci dicono di sì, riuscite a consegnare " +
        rules.volume +
        " lotti entro S" +
        (p.decision + rules.duration) +
        "?»",
    };
  if (p.outcome === "funded")
    return {
      title: "Nara cresce",
      when: "Fondi ottenuti a S" + p.decision,
      text: "«Abbiamo i fondi! E finalmente la cucina torna a essere una cucina.»",
    };
  if (game.week < returnWeek(p))
    return {
      title: "Nara rinvia il progetto",
      when: "Ritorno a S" + returnWeek(p),
      until: returnWeek(p),
      since: p.decision,
      text: "«Ci serve ancora un po’ di tempo. Ripartiremo con un lotto.»",
    };
  return {
    title: "Nara riparte",
    when: "Da S" + returnWeek(p),
    text: "«Per ora facciamo un lotto solo. La scrivania è ancora il tavolo della cucina.»",
  };
}

export function NaraNote({ game, profile = false }: { game: Game; profile?: boolean }) {
  const visit = useContext(ClientDirectory);
  const note = dispatch(game);
  if (!note || (!profile && !note.until)) return null;
  const { title, when, since, until, text } = note;
  const content = (
    <>
      <span className="sofia-mark" aria-hidden="true">
        N
      </span>
      <span className="sofia-byline">
        <small>Sofia Bellini · Nara</small>
        <strong>{title}</strong>
      </span>
      {!profile && <ChevronRight size={19} aria-hidden="true" />}
      <span className="sofia-message">{text}</span>
      <span className="sofia-date">
        {until ? (
          <CalendarClock size={16} aria-hidden="true" />
        ) : (
          <Check size={16} aria-hidden="true" />
        )}
        {when}
        {since && until && (
          <span className="sofia-count" aria-hidden="true">
            {Array.from({ length: until - since }, (_, i) => (
              <i key={i} data-done={game.week >= since + i + 1} />
            ))}
          </span>
        )}
      </span>
    </>
  );
  const props = {
    className: "sofia-note",
    "data-stage": game.nara?.outcome ?? "waiting",
    "data-testid": profile ? "nara-profile" : "nara-notice",
  };
  if (profile) return <section {...props}>{content}</section>;
  return (
    <button {...props} type="button" aria-haspopup="dialog" onClick={() => visit({ id: "nara" })}>
      {content}
    </button>
  );
}

export function InvitationTerms({ game, offer }: { game: Game; offer: Offer }) {
  const story = offer.story;
  if (!story) return null;
  const special =
    offer.clientDeal === "regular" ||
    offer.clientDeal === "learning" ||
    offer.clientDeal === "flexible";
  return (
    <div data-testid="nara-terms" className="sofia-terms" data-kind={story}>
      {story === "expansion" && (
        <>
          «Ci siamo! La consegna resta fissata a S{game.week + offer.dueWeeks}, anche se firmi più
          tardi.» <b>Premio del {rules.fundingPremium}% incluso.</b>
        </>
      )}
      {story === "bridge" && (
        <>
          Hai rispettato l’ultima promessa. {offer.client} anticipa due lotti mentre Nara aspetta.{" "}
          <b>Premio del {rules.bridgePremium}% incluso.</b>
          {special && " " + dealText(offer.clientDeal)}
        </>
      )}
      {story === "return" && (
        <>
          «Ripartiamo da un lotto. Per il resto, un passo alla volta.»{" "}
          <b>Ordine singolo senza rinnovo.</b>
        </>
      )}
    </div>
  );
}

// Compare the whole current backlog against the external date. A second
// available line can still serve Nara, so never promise that it will be late.
export function WaitingTime({ game, weeks }: { game: Game; weeks: number | null }) {
  const p = game.nara;
  if (!p || p.outcome || weeks === null) return null;
  const end = game.week + weeks;
  return (
    <p className="sofia-compare" data-testid="nara-comparison">
      {end <= p.decision
        ? "Fine stimata a S" + end + ", in tempo per la risposta di Nara."
        : "Nara risponde a S" +
          p.decision +
          ". Questo lavoro potrebbe tenerti occupato fino a S" +
          end +
          "."}
    </p>
  );
}
