import { Check, LayoutGrid, X } from "lucide-react";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import "./mapChoices.css";

export const MapChoiceVisibility = createContext<(visible: boolean) => void>(() => {});

// Keep the swipeable list. Give players a direct route to off-screen entries
// without stealing vertical space from either map.
export function MapChoices<T extends string>({
  kind,
  label,
  title,
  items,
  current,
  choose,
}: {
  kind: "science" | "tech";
  label: string;
  title: string;
  items: readonly { id: T; label: string; detail: string }[];
  current: T;
  choose: (id: T) => void;
}) {
  const notify = useContext(MapChoiceVisibility);
  useLayoutEffect(
    () => () => {
      notify(false);
    },
    [notify],
  );
  const row = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const el = row.current!;
    const measure = () => {
      const parent = el.parentElement!;
      const style = getComputedStyle(el);
      const last = el.lastElementChild!;
      const total =
        last.getBoundingClientRect().right -
        el.getBoundingClientRect().left +
        el.scrollLeft +
        parseFloat(style.paddingRight);
      setOverflow(total > parent.clientWidth + 1);
      if (el.scrollWidth > el.clientWidth) {
        const item = el.querySelector<HTMLElement>("[aria-pressed=true],[aria-current=step]");
        if (item) {
          const bounds = el.getBoundingClientRect(),
            r = item.getBoundingClientRect();
          if (r.left < bounds.left || r.right > bounds.right)
            el.scrollLeft += r.left - bounds.left - (bounds.width - r.width) / 2;
        }
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const item of el.children) observer.observe(item);
    measure();
    return () => observer.disconnect();
  }, [current]);
  return (
    <div className="map-choices" data-kind={kind}>
      <div
        ref={row}
        role="group"
        aria-label={label}
        className={kind === "science" ? "aurelia-research-route-nav" : "aurelia-tech-map-branches"}
      >
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            data-area={kind === "tech" ? item.id : undefined}
            aria-pressed={kind === "tech" ? item.id === current : undefined}
            aria-current={kind === "science" && item.id === current ? "step" : undefined}
            onClick={(e) => {
              choose(item.id);
              e.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "nearest",
                behavior: "instant",
              });
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {overflow && (
        <button
          type="button"
          className="map-choices-open"
          aria-label={title}
          aria-haspopup="dialog"
          title={title}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            dialog.current?.showModal();
            notify(true);
          }}
        >
          <LayoutGrid size={21} />
        </button>
      )}
      <dialog
        ref={dialog}
        className="map-choices-sheet"
        aria-label={title}
        onClose={() => notify(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.stopPropagation();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <LayoutGrid size={21} />
          <strong>{title}</strong>
          <button type="button" aria-label="Chiudi elenco" onClick={() => dialog.current?.close()}>
            <X size={21} />
          </button>
        </header>
        <div>
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-label={item.label}
              aria-pressed={item.id === current}
              onClick={() => {
                dialog.current?.close();
                choose(item.id);
              }}
            >
              <span>
                {item.label}
                <small>{item.detail}</small>
              </span>
              {item.id === current && <Check size={18} />}
            </button>
          ))}
        </div>
      </dialog>
    </div>
  );
}
