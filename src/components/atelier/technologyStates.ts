import { CalendarClock, Check, Crown, LockKeyhole, Zap } from "lucide-react";

export const technologyStates = {
  planned: { label: "Finanziata", icon: CalendarClock },
  ready: { label: "Disponibile", icon: Zap },
  blocked: { label: "Bloccata", icon: LockKeyhole },
  owned: { label: "Sbloccata", icon: Check },
  mastered: { label: "Approfondita", icon: Crown },
};
