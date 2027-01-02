import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { INDICATION_BOOK, marketPulse, type Game } from "@/tycoon/model";
import "./areaPulse.css";

type Pulse = NonNullable<ReturnType<typeof marketPulse>>;
const movements = {
  up: { label: "in salita", Icon: TrendingUp },
  down: { label: "in calo", Icon: TrendingDown },
  steady: { label: "stabile", Icon: ArrowRight },
};

function movementOf(pulse: Pulse) {
  if (pulse.direction === "up" && pulse.delta < 0) return { ...movements.up, label: "in ripresa" };
  return movements[pulse.direction];
}

function History({ values }: { values: readonly number[] }) {
  if (values.length < 2) return null;
  // Centre on the area's normal level. Keep small shifts small.
  const span = Math.max(20, ...values.map((value) => Math.abs(value - 100)));
  const points = values.map((value, i) => [
    4 + (72 * i) / (values.length - 1),
    17 - ((value - 100) * 13) / span,
  ]);
  return (
    <svg className="area-history" viewBox="0 0 80 34" aria-hidden="true">
      <path d="M1 17H79" stroke="currentColor" opacity="0.5" strokeDasharray="3 3" />
      <polyline
        points={points.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="76" cy={points.at(-1)![1]} r="3.5" fill="currentColor" />
    </svg>
  );
}

export function AreaPulse({ area, pulse }: { area: string; pulse: Pulse | null }) {
  if (!pulse) return null;
  const { Icon, label } = movementOf(pulse);
  const related = pulse.areas.filter((name) => name !== area);
  return (
    <div
      className="area-pulse"
      data-testid="area-pulse"
      data-area={area}
      data-index={pulse.index}
      data-week={pulse.week}
      data-direction={pulse.direction}
    >
      <div className="area-summary">
        <div>
          <span className="area-direction">
            <Icon size={17} strokeWidth={3} aria-hidden="true" />
            Domanda S{pulse.week} {label}
          </span>
          <span className="area-baseline">
            {pulse.delta === 0
              ? "Nella norma"
              : Math.abs(pulse.delta) + "% " + (pulse.delta > 0 ? "sopra" : "sotto") + " la norma"}
          </span>
        </div>
        <History values={pulse.history} />
      </div>
      <div className="area-cause">
        {pulse.cause} · fino a S{pulse.until}
        {related.length > 0 && <span>Anche in {related.join(", ")}</span>}
      </div>
    </div>
  );
}

export function StudyAreas({
  game,
  selected,
  choose,
}: {
  game: Game;
  selected: (typeof INDICATION_BOOK)[number];
  choose: (name: string) => void;
}) {
  const options = INDICATION_BOOK.map((item) => ({ item, pulse: marketPulse(game, item.name) }));
  const chosen = options.find(({ item }) => item.name === selected.name)?.pulse;
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {options.map(({ item, pulse }, i) => {
          const movement = pulse && movementOf(pulse);
          return (
            <button
              key={item.name}
              type="button"
              data-testid={"area-pick-" + i}
              className={`area-pick min-h-11 rounded-2xl px-2 text-sm ${item.name === selected.name ? "bg-teal text-card" : "bg-card"}`}
              aria-pressed={item.name === selected.name}
              aria-description={movement ? "Domanda " + movement.label : undefined}
              onClick={() => choose(item.name)}
            >
              {item.name}
              {pulse && movement && (
                <movement.Icon
                  size={17}
                  strokeWidth={3}
                  data-direction={pulse.direction}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
      <h3 className="mt-3 font-display text-3xl leading-none">{selected.name}</h3>
      {chosen ? (
        <AreaPulse area={selected.name} pulse={chosen} />
      ) : (
        <p className="mt-1 text-sm">{selected.note}</p>
      )}
    </>
  );
}
