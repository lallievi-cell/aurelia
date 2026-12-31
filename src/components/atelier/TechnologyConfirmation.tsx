import { Award, Check, Sparkles, X } from "lucide-react";
import type { TechId } from "@/tycoon/model";
import type { TechnologyCelebration } from "@/tycoon/engine/technologyCelebration";
import "./technologyConfirm.css";

export type CelebrationMotion = "active" | "done" | "reduced";

type Props = {
  celebration: TechnologyCelebration;
  motion: CelebrationMotion;
  resolveName: (id: TechId) => string;
  onJump: (id: TechId) => void;
  onClose: () => void;
};

export function TechnologyConfirmation({ celebration, motion, resolveName, onJump, onClose }: Props) {
  const isMastery = celebration.kind === "mastery";
  const nextItems = celebration.newReady.slice(0, 3);
  const extraCount = celebration.newReady.length - nextItems.length;

  return (
    <div
      className="aurelia-atlas-celebration tech-confirm"
      data-testid="technology-celebration"
      data-kind={celebration.kind}
      data-motion={motion}
      role="status"
      aria-live="polite"
    >
      <div className="tech-confirm-head">
        <div className="aurelia-atlas-celebration-seal tech-confirm-seal" aria-hidden="true">
          {isMastery ? <Award size={20} strokeWidth={2.6} /> : <Check size={21} strokeWidth={3.2} />}
        </div>
        <div className="aurelia-atlas-celebration-copy tech-confirm-copy">
          <small>{isMastery ? "PADRONANZA ACQUISITA" : "TECNOLOGIA SBLOCCATA"}</small>
          <strong>{celebration.name}</strong>
          {celebration.opens.length > 0 ? (
            <p className="tech-confirm-opens">
              <Sparkles size={12} aria-hidden="true" />
              <span>
                {celebration.opens.slice(0, 3).join(" · ")}
                {celebration.opens.length > 3 ? ` +${celebration.opens.length - 3}` : ""}
              </span>
            </p>
          ) : (
            <span className="tech-confirm-benefit">{celebration.benefit}</span>
          )}
        </div>
        <button
          type="button"
          className="tech-confirm-close"
          aria-label="Chiudi conferma tecnologia"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      {nextItems.length > 0 && (
        <div className="tech-confirm-next" role="group" aria-label="Nuove tecnologie disponibili">
          <em className="tech-confirm-next-label">
            +{celebration.newReady.length} {celebration.newReady.length === 1 ? "pronta" : "pronte"}
          </em>
          <div className="tech-confirm-chips">
            {nextItems.map((nextId) => (
              <button
                key={nextId}
                type="button"
                data-testid={"celebration-next-" + nextId}
                onClick={() => onJump(nextId)}
              >
                {resolveName(nextId)} ›
              </button>
            ))}
            {extraCount > 0 && <span className="tech-confirm-more">+{extraCount}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
