import { gameDifficulty, normalize, yearOf, type Difficulty, type Focus, type Game } from "@/tycoon/model";
import { careerFrom, mergeCareer, readCampus, type CampusGame } from "@/tycoon/engine/scenarioProgress";
import { CAMPUSES, newRewards, type CampusId, type Career, type ScenarioReward, type ScenarioRun } from "@/tycoon/engine/scenarios";

export const LEGACY_SAVE_KEY = "aurelia-cdmo-v1";
export const SLOTS_STORAGE_KEY = "pharma-campus-slots-v1";
export const ACTIVE_SESSION_KEY = "pharma-campus-session-slot";

export const SAVE_SLOT_IDS = ["slot-1", "slot-2", "slot-3", "slot-4"] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

type SlotRecord = {
  savedAt: number;
  raw: string;
};

type SlotStore = {
  blocked?: true; // In-memory only. Never persist a partially read index.
  version: 1;
  career: Career;
  activeSlot: SaveSlotId | null;
  slots: Partial<Record<SaveSlotId, SlotRecord>>;
};

export type SaveSlotSummary = {
  slotId: SaveSlotId;
  company: string;
  chapter: string;
  week: number;
  year: number;
  cash: number;
  rooms: number;
  batches: number;
  focus: Focus;
  difficulty: Difficulty;
  savedAt: number;
  bankrupt: boolean;
  scenario?: Pick<ScenarioRun, "id" | "stars">;
};

export type SaveSlotEntry = {
  slotId: SaveSlotId;
  summary: SaveSlotSummary | null;
  blocked?: boolean;
  token: string;
};

function isSlotId(value: unknown): value is SaveSlotId {
  return typeof value === "string" && (SAVE_SLOT_IDS as readonly string[]).includes(value);
}

function emptyStore(): SlotStore {
  return { version: 1, activeSlot: null, slots: {}, career: {} };
}

function blockedStore(): SlotStore {
  return { ...emptyStore(), blocked: true };
}

function readIndex(): SlotStore {
  try {
    const raw = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (raw === null) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<SlotStore>;
    if (!parsed || parsed.version !== 1 || !parsed.slots ||
        typeof parsed.slots !== "object" || Array.isArray(parsed.slots)) return blockedStore();
    for (const [id, record] of Object.entries(parsed.slots)) {
      if (!isSlotId(id) || !record || typeof record.raw !== "string" ||
          !Number.isFinite(record.savedAt)) return blockedStore();
    }
    const career = careerFrom(parsed.career);
    if (parsed.career !== undefined && !validCareer(parsed.career, career)) return blockedStore();
    const activeSlot = parsed.activeSlot ?? null;
    if (activeSlot !== null && (!isSlotId(activeSlot) || !parsed.slots[activeSlot])) return blockedStore();
    return { version: 1, career, activeSlot, slots: parsed.slots };
  } catch {
    return blockedStore();
  }
}

function validCareer(source: unknown, restored: Career) {
  return !!source && typeof source === "object" && !Array.isArray(source) &&
    Object.keys(source).length === Object.keys(restored).length;
}

// Resolve the active mirror identically for the menu, export, activation and save.
// Usually the strings match and no game needs to be normalized on the tick path.
function readStore(): SlotStore {
  const store = readIndex();
  if (store.blocked) return store;
  try {
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (raw === null) return store;
    if (!store.activeSlot) {
      // A failed migration must not turn a legacy game into a free slot.
      if (Object.keys(store.slots).length || !parseGame(raw, store.career)) return blockedStore();
      store.activeSlot = "slot-1";
      store.slots["slot-1"] = { raw, savedAt: 0 };
      return store;
    }
    const record = store.slots[store.activeSlot]!;
    if (record.raw !== raw) {
      const external = parseGame(raw, store.career);
      const indexed = parseGame(record.raw, store.career);
      // Switching would replace the only readable copy of the active game.
      if (external && !indexed) return blockedStore();
      if (external && indexed) {
        // Respect external edits, but never roll the same campus back to an earlier week.
        const stale = external.week < indexed.week && external.name === indexed.name &&
          external.focus === indexed.focus && gameDifficulty(external) === gameDifficulty(indexed);
        if (!stale) record.raw = raw;
      }
    }
    return store;
  } catch {
    return blockedStore();
  }
}

// Keep the index and legacy mirror paired even if the second write exceeds quota.
function writeStore(store: SlotStore, mirror?: string | null): boolean {
  if (store.blocked) return false;
  try {
    const previous = localStorage.getItem(SLOTS_STORAGE_KEY);
    localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(store));
    try {
      if (mirror === null) localStorage.removeItem(LEGACY_SAVE_KEY);
      else if (mirror !== undefined) localStorage.setItem(LEGACY_SAVE_KEY, mirror);
    } catch (error) {
      if (previous === null) localStorage.removeItem(SLOTS_STORAGE_KEY);
      else localStorage.setItem(SLOTS_STORAGE_KEY, previous);
      throw error;
    }
    return true;
  } catch {
    return false;
  }
}

export function getCareer(): Career {
  return readStore().career;
}

// normalize repairs older models but the menu also needs safe, printable summaries.
function normalizeSave(raw: string): CampusGame | null {
  const game = normalize(JSON.parse(raw));
  if (!game || typeof game.name !== "string" || !game.name.trim() ||
      typeof game.chapter !== "string" || !Number.isSafeInteger(game.week) || game.week < 1 ||
      !Number.isFinite(game.cash) || !Number.isSafeInteger(game.stats?.batches) || game.stats.batches < 0 ||
      (game.focus !== "sintesi" && game.focus !== "biologici")) return null;
  return game;
}

function parseGame(raw: string | null | undefined, career: Career): CampusGame | null {
  if (!raw) return null;
  try {
    const game = normalizeSave(raw);
    if (!game) return null;
    // Backup metadata is never trusted as the local record on an ordinary read.
    if ("scenarioCareer" in game) delete game.scenarioCareer;
    if ("scenario" in game) {
      const run = readCampus(game, career);
      if (run) game.scenario = run;
      else delete game.scenario;
    }
    return game;
  } catch {
    return null;
  }
}

function summarize(slotId: SaveSlotId, record: SlotRecord, game: CampusGame): SaveSlotSummary {
  return {
    slotId,
    company: game.name,
    chapter: game.chapter,
    week: game.week,
    year: yearOf(game.week),
    cash: game.cash,
    rooms: game.rooms.length,
    batches: game.stats.batches,
    focus: game.focus,
    difficulty: gameDifficulty(game),
    savedAt: record.savedAt,
    bankrupt: game.distress?.bankrupt === true,
    ...(game.scenario ? { scenario: { id: game.scenario.id, stars: game.scenario.stars } } : {}),
  };
}

/**
 * Ensures any legacy save under `aurelia-cdmo-v1` is indexed in slot-1
 * without rewriting `aurelia-cdmo-v1` itself.
 */
export function migrateLegacySave(): SaveSlotId | null {
  const store = readIndex();
  if (store.blocked) return null;
  const hasAnySlot = SAVE_SLOT_IDS.some((id) => !!store.slots[id]);
  if (hasAnySlot) {
    return store.activeSlot ?? SAVE_SLOT_IDS.find((id) => !!store.slots[id]) ?? null;
  }
  try {
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return null;
    if (!parseGame(legacyRaw, store.career)) return null;
    const nextStore: SlotStore = {
      version: 1,
      activeSlot: "slot-1",
      career: store.career,
      slots: {
        "slot-1": { savedAt: Date.now(), raw: legacyRaw },
      },
    };
    return writeStore(nextStore) ? "slot-1" : null;
  } catch {
    return null;
  }
}

export function loadSlot(slotId: SaveSlotId): CampusGame | null {
  const store = readStore();
  return parseGame(store.slots[slotId]?.raw, store.career);
}

// Opaque comparison value for a single slot. Keep it in memory only. Checking
// the full string catches same-name replacements even within the same millisecond.
function recordToken(id: SaveSlotId, record?: SlotRecord): string {
  return record ? id + ":" + record.savedAt + ":" + record.raw : ":empty";
}

function entryFor(store: SlotStore, slotId: SaveSlotId): SaveSlotEntry {
  const record = store.slots[slotId];
  const game = parseGame(record?.raw, store.career);
  if (store.blocked || !isSlotId(slotId) || (record && !game)) {
    return { slotId, summary: null, blocked: true, token: ":blocked" };
  }
  return {
    slotId,
    summary: record && game ? summarize(slotId, record, game) : null,
    token: recordToken(slotId, record),
  };
}

export function slotToken(slotId: SaveSlotId): string {
  return entryFor(readStore(), slotId).token;
}

function canWrite(store: SlotStore, id: SaveSlotId, expected?: string) {
  if (store.blocked || !isSlotId(id)) return false;
  const record = store.slots[id];
  // A token is only issued for a validated slot or a successful write.
  if (expected !== undefined) return recordToken(id, record) === expected;
  return !record || !!parseGame(record.raw, store.career);
}

export function saveSlot(slotId: SaveSlotId, game: CampusGame) {
  return saveCampaignSlot(slotId, game).saved;
}

type SaveResult = { saved: boolean; rewards: ScenarioReward[]; token?: string };

/** Notify only after both writes. A failed turn can be retried from the in-memory run. */
export function saveCampaignSlot(slotId: SaveSlotId, game: CampusGame, expectedToken?: string): SaveResult {
  return commitSlot(readStore(), slotId, game, expectedToken);
}

function commitSlot(store: SlotStore, slotId: SaveSlotId, game: CampusGame, expectedToken?: string, restored?: Career): SaveResult {
  if (!canWrite(store, slotId, expectedToken)) return { saved: false, rewards: [] };
  if (restored) store.career = mergeCareer(store.career, restored);
  const run = readCampus(game, store.career, !restored);
  if (game.scenario && !run) return { saved: false, rewards: [] };
  const rewards = run && !restored ? newRewards(run, store.career) : [];
  if (run && run.id !== "sandbox" && run.stars > (store.career[run.id] ?? 0)) {
    store.career[run.id] = run.stars;
  }
  const serialized = JSON.stringify(run ? { ...game, scenario: run } : game);
  store.activeSlot = slotId;
  store.slots[slotId] = { savedAt: Date.now(), raw: serialized };
  const saved = writeStore(store, serialized);
  if (!saved) return { saved: false, rewards: [] };
  return expectedToken === undefined ? { saved, rewards } :
    { saved, rewards, token: recordToken(slotId, store.slots[slotId]) };
}

export function activateSlot(slotId: SaveSlotId): CampusGame | null {
  const store = readStore();
  if (store.blocked || !isSlotId(slotId)) return null;
  const record = store.slots[slotId];
  if (!record) return null;
  const game = parseGame(record.raw, store.career);
  if (!game) return null;
  store.activeSlot = slotId;
  return writeStore(store, record.raw) ? game : null;
}

export function deleteSlot(slotId: SaveSlotId, expectedToken?: string) {
  const store = readStore();
  if (!store.slots[slotId] || !canWrite(store, slotId, expectedToken)) return false;
  delete store.slots[slotId];
  if (store.activeSlot === slotId) {
    // The legacy mirror still contains the deleted game. Only inspect surviving records.
    const fallback = SAVE_SLOT_IDS.filter(id => parseGame(store.slots[id]?.raw, store.career))
      .sort((a,b) => store.slots[b]!.savedAt - store.slots[a]!.savedAt)[0] ?? null;
    store.activeSlot = fallback;
    if (!writeStore(store, fallback ? store.slots[fallback]!.raw : null)) return false;
  } else if (!writeStore(store)) return false;
  if (getSessionSlot() === slotId) setSessionSlot(null);
  return true;
}

export function listSaveSlots(): SaveSlotEntry[] {
  const store = readStore();
  return SAVE_SLOT_IDS.map(slotId => entryFor(store, slotId));
}

export function getMostRecentSlot(): SaveSlotSummary | null {
  const filled = listSaveSlots()
    .map((e) => e.summary)
    .filter((s): s is SaveSlotSummary => !!s)
    .sort((a, b) => b.savedAt - a.savedAt);
  return filled[0] ?? null;
}

export function findFirstEmptySlot(): SaveSlotId | null {
  return listSaveSlots().find(entry => entry.token === ":empty")?.slotId ?? null;
}

export function getActiveSlot(): SaveSlotId | null {
  const store = readStore();
  if (store.activeSlot && store.slots[store.activeSlot]) return store.activeSlot;
  return getMostRecentSlot()?.slotId ?? null;
}

export function getSessionSlot(): SaveSlotId | null {
  try {
    const val = sessionStorage.getItem(ACTIVE_SESSION_KEY);
    return isSlotId(val) ? val : null;
  } catch {
    return null;
  }
}

export function setSessionSlot(slotId: SaveSlotId | null) {
  try {
    if (slotId) sessionStorage.setItem(ACTIVE_SESSION_KEY, slotId);
    else sessionStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    /* ignore sessionStorage errors */
  }
}

export function exportSlotJson(slotId: SaveSlotId): string | null {
  const store = readStore();
  const game = parseGame(store.slots[slotId]?.raw, store.career);
  if (!game) return null;
  const backup = game.scenario && game.scenario.id !== "sandbox"
    ? { ...game, scenarioCareer: store.career } : game;
  return JSON.stringify(backup, null, 2);
}

export type SlotPreview = {
  game: CampusGame;
  changes: { id: CampusId; before: number; after: number }[];
  token: string;
};

// No writes or migration during preview. Confirm by validating the original file
// again against the current destination and shared career, never a UI-provided game.
function prepareImport(store: SlotStore, slotId: SaveSlotId, raw: string) {
  if (store.blocked || !isSlotId(slotId)) return "Archivio non leggibile. Controlla i permessi del browser.";
  if (store.slots[slotId]) return "Questo slot è già occupato. Scegli uno spazio libero.";
  let game: CampusGame | null;
  try {
    game = normalizeSave(raw);
  } catch {
    return "Il file selezionato non è un salvataggio JSON valido.";
  }
  if (!game) return "Il file non contiene un salvataggio compatibile di Pharma Campus Tycoon.";
  let restored: Career = {};
  if ("scenarioCareer" in game) {
    if (!game.scenario || game.scenario.id === "sandbox") return "La carriera richiede un campus di campagna.";
    const source = game.scenarioCareer;
    restored = careerFrom(source);
    if (!validCareer(source, restored)) {
      return "I record della carriera sono incompleti o non validi.";
    }
    delete game.scenarioCareer;
  }
  if ("scenario" in game) {
    const run = readCampus(game, restored);
    if (!run) return "I dati della campagna non corrispondono alla partita.";
    game.scenario = run;
  }
  const merged = mergeCareer(store.career, restored);
  const changes = CAMPUSES.flatMap((id) => {
    const before = store.career[id] ?? 0;
    const after = merged[id] ?? 0;
    return after > before ? [{ id, before, after }] : [];
  });
  const token = slotId + ":" + JSON.stringify(store.career) + ":" + raw;
  return { restored, preview: { game, changes, token } };
}

export function previewSlotJson(slotId: SaveSlotId, raw: string): SlotPreview | string {
  const prepared = prepareImport(readStore(), slotId, raw);
  return typeof prepared === "string" ? prepared : prepared.preview;
}

export function importSlotJson(slotId: SaveSlotId, raw: string, token?: string): CampusGame | string {
  const store = readStore();
  const prepared = prepareImport(store, slotId, raw);
  if (typeof prepared === "string") return prepared;
  const { preview, restored } = prepared;
  if (token !== undefined && token !== preview.token) {
    return "Il backup o i record sono cambiati. Controlla di nuovo l’anteprima.";
  }
  if (!commitSlot(store, slotId, preview.game, ":empty", restored).saved) {
    return "Backup non salvato. Verifica lo spazio libero e i permessi del browser.";
  }
  return preview.game;
}

// Legacy single-slot compatibility helpers
export function loadGame(): CampusGame | null {
  const active = getActiveSlot() ?? "slot-1";
  return loadSlot(active);
}

export function saveGame(game: Game) {
  const active = getActiveSlot() ?? "slot-1";
  saveSlot(active, game);
}

export function clearGame() {
  // A legacy-only save is already presented as slot 1. An unreadable index
  // is never a reason to clear its mirror.
  const active = getActiveSlot();
  if (active) deleteSlot(active);
}
