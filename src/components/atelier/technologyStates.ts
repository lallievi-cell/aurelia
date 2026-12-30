import { Check, Crown, LockKeyhole, Zap } from "lucide-react";

export const technologyStates = {
  ready: { label: "Disponibile", icon: Zap },
  blocked: { label: "Bloccata", icon: LockKeyhole },
  owned: { label: "Sbloccata", icon: Check },
  mastered: { label: "Approfondita", icon: Crown },
};
