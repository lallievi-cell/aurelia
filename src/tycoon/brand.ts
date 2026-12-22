export const GAME_TITLE = "Pharma Campus Tycoon";
export const GAME_SHORT_TITLE = "Pharma Campus";
export const GAME_TAGLINE = "Da un laboratorio pilota a un impero farmaceutico.";
export const DEFAULT_COMPANY_NAME = "Nuova Pharma";

export const COMPANY_NAME_PRESETS = [
  "BioRiviera",
  "Helios Pharma",
  "Alba Biotech",
  "FarmaNova",
  "Medisfera",
  "Sintesia Labs",
  "Veralab Pharma",
  "Campus Galeno",
  "Solis Biotech",
  "Novacura CDMO",
  "Vela Pharma",
  "AuraLife Labs",
  "Corallo Bio",
  "Teseo Pharma",
  "Lumina Labs",
  "Prisma Biotech",
] as const;

export function pickRandomCompanyName(current?: string): string {
  const pool = COMPANY_NAME_PRESETS.filter((name) => name !== current?.trim());
  const source = pool.length ? pool : COMPANY_NAME_PRESETS;
  return source[Math.floor(Math.random() * source.length)]!;
}
