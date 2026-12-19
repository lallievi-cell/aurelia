import React from "react";
import { AlertTriangle, Award, Building, DollarSign, FileCheck, FlaskConical, Users } from "lucide-react";
import { euro, type Game, type PendingDecisionState } from "@/tycoon/model";
import type { DecisionEvent } from "@/tycoon/events";

interface DecisionModalProps {
  game: Game;
  decision: DecisionEvent | PendingDecisionState;
  onSelect: (choiceId: string) => void;
}

const CATEGORY_META: Record<
  DecisionEvent["category"],
  { label: string; bg: string; text: string; icon: React.ReactNode }
> = {
  regulatory: {
    label: "Regolatorio & Qualità",
    bg: "bg-red-500/10 border-red-500/30",
    text: "text-red-700",
    icon: <AlertTriangle className="h-4 w-4 text-red-600" />,
  },
  science: {
    label: "Ricerca & Sviluppo",
    bg: "bg-teal/10 border-teal/30",
    text: "text-teal",
    icon: <FlaskConical className="h-4 w-4 text-teal" />,
  },
  market: {
    label: "Mercato & Concorrenza",
    bg: "bg-amber/10 border-amber/30",
    text: "text-amber",
    icon: <DollarSign className="h-4 w-4 text-amber" />,
  },
  staff: {
    label: "Personale & Talento",
    bg: "bg-purple-500/10 border-purple-500/30",
    text: "text-purple-700",
    icon: <Users className="h-4 w-4 text-purple-600" />,
  },
  production: {
    label: "Impianti & Operazioni",
    bg: "bg-blue-500/10 border-blue-500/30",
    text: "text-blue-700",
    icon: <Building className="h-4 w-4 text-blue-600" />,
  },
  opportunity: {
    label: "Opportunità Strategica",
    bg: "bg-amber-500/10 border-amber-500/30",
    text: "text-amber-700",
    icon: <Award className="h-4 w-4 text-amber-600" />,
  },
};

export function DecisionModal({ game, decision, onSelect }: DecisionModalProps) {
  const meta = CATEGORY_META[decision.category] ?? {
    label: "Dilemma Aziendale",
    bg: "bg-teal/10 border-teal/30",
    text: "text-teal",
    icon: <FileCheck className="h-4 w-4" />,
  };

  return (
    <div role="dialog" aria-modal="true" data-testid="campus-event" className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f2422]/75 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-[#b4965d] bg-[#efeadd] shadow-[0_20px_50px_#08181899] overflow-hidden">
        {/* Atelier enamel + brass event dossier header */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 bg-gradient-to-b from-[#31524a] to-[#1f3b37] border-b border-[#b4965d] text-[#fff6de]">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[#d6b779]/60 bg-[#142a28] text-xs font-bold text-[#f4d898]">
            {meta.icon}
            <span>{meta.label}</span>
          </div>
          <span className="text-[11px] font-bold text-[#cfe0d3] tracking-widest uppercase tabular-nums">
            Settimana {game.week}
          </span>
        </div>

        <div className="p-5 md:p-6 bg-gradient-to-b from-[#fcfaf1] to-[#ebe7d7]">
          {/* Title */}
          <h2 className="font-display text-2xl md:text-3xl text-[#1c3530] leading-tight">
            {decision.title}
          </h2>

          {/* Description */}
          <p className="mt-3 text-sm md:text-base text-[#355148] leading-relaxed bg-[#f4f1e3] p-3.5 rounded-xl border border-[#c3c9b7] border-l-4 border-l-[#34705e]">
            {decision.description}
          </p>

          {/* Choices */}
          <div className="mt-4 space-y-2.5">
            {decision.choices.map((choice) => {
              const hasCost = Boolean(choice.cost && choice.cost > 0);
              const canAfford = !hasCost || game.cash >= (choice.cost ?? 0);

              return (
                <button
                  key={choice.id}
                  data-testid="event-choice"
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onSelect(choice.id)}
                  className={`group w-full min-h-11 text-left p-3.5 rounded-xl border transition-all ${
                    canAfford
                      ? "border-[#aab7a5] border-l-4 border-l-[#2f6f5c] bg-[#fffdf5] shadow-[0_3px_0_#1e3a3324] hover:border-[#2f6f5c] hover:bg-[#f1f7ef] active:translate-y-[1px] active:shadow-none cursor-pointer"
                      : "border-[#c4c8bd] bg-[#e2e4db] text-[#4d5f57] cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`font-bold text-sm md:text-base ${canAfford ? "text-[#1d3630] group-hover:text-[#235e4c]" : "text-[#4c5e56]"}`}>
                      {choice.label}
                    </span>
                    {hasCost && (
                      <span
                        className={`shrink-0 text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums border ${
                          canAfford
                            ? "bg-[#fbe9c6] text-[#6d4312] border-[#d4ab68]"
                            : "bg-[#f6dcd5] text-[#842f28] border-[#ce9387]"
                        }`}
                      >
                        Costo: {euro(choice.cost!)}
                      </span>
                    )}
                  </div>
                  <p className={`mt-1 text-xs md:text-sm leading-snug ${canAfford ? "text-[#445f55]" : "text-[#586860]"}`}>
                    {choice.blurb}
                  </p>
                  {!canAfford && (
                    <p className="mt-1 text-[11px] font-bold text-[#8a332b]">
                      Fondi insufficienti (cassa attuale: {euro(game.cash)})
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-center text-[11px] text-[#536960] italic">
            Le tue scelte plasmano la cultura, i bilanci e il destino industriale della tua CDMO.
          </p>
        </div>
      </div>
    </div>
  );
}
