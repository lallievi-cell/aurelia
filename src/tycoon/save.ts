import { gameDifficulty, normalize, yearOf, type Difficulty, type Focus, type Game } from "@/tycoon/model";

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
  version: 1;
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
};

export type SaveSlotEntry = {
  slotId: SaveSlotId;
  summary: SaveSlotSummary | null;
};

function isSlotId(value: unknown): value is SaveSlotId {
  return typeof value === "string" && (SAVE_SLOT_IDS as readonly string[]).includes(value);
}

function emptyStore(): SlotStore {
  return { version: 1, activeSlot: null, slots: {} };
}

function readStore(): SlotStore {
  try {
    const raw = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<SlotStore>;
    if (!parsed || typeof parsed !== "object" || !parsed.slots || typeof parsed.slots !== "object") {
      return emptyStore();
    }
    const slots: Partial<Record<SaveSlotId, SlotRecord>> = {};
    for (const id of SAVE_SLOT_IDS) {
      const rec = parsed.slots[id];
      if (rec && typeof rec.raw === "string" && typeof rec.savedAt === "number") {
        slots[id] = { raw: rec.raw, savedAt: rec.savedAt };
      }
    }
    return {
      version: 1,
      activeSlot: isSlotId(parsed.activeSlot) ? parsed.activeSlot : null,
      slots,
    };
  } catch {
    return emptyStore();
  }
}

// Keep the index and legacy mirror paired even if the second write exceeds quota.
function writeStore(store: SlotStore, mirror?: string | null): boolean {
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

function parseGame(raw: string | null | undefined): Game | null {
  if (!raw) return null;
  try {
    return normalize(JSON.parse(raw));
  } catch {
    return null;
  }
}

function summarize(slotId: SaveSlotId, record: SlotRecord, game: Game): SaveSlotSummary {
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
  };
}

/**
 * Ensures any legacy save under `aurelia-cdmo-v1` is indexed in slot-1
 * without rewriting `aurelia-cdmo-v1` itself.
 */
export function migrateLegacySave(): SaveSlotId | null {
  const store = readStore();
  const hasAnySlot = SAVE_SLOT_IDS.some((id) => !!store.slots[id]);
  if (hasAnySlot) {
    return store.activeSlot ?? SAVE_SLOT_IDS.find((id) => !!store.slots[id]) ?? null;
  }
  try {
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return null;
    if (!parseGame(legacyRaw)) return null;
    const nextStore: SlotStore = {
      version: 1,
      activeSlot: "slot-1",
      slots: {
        "slot-1": { savedAt: Date.now(), raw: legacyRaw },
      },
    };
    return writeStore(nextStore) ? "slot-1" : null;
  } catch {
    return null;
  }
}

/**
 * Reads a slot in memory without writing to localStorage.
 * When reading the active slot, a valid external write to `aurelia-cdmo-v1`
 * (e.g. fixture injection before page reload) takes precedence.
 */
export function loadSlot(slotId: SaveSlotId): Game | null {
  const store = readStore();
  const record = store.slots[slotId];
  let raw = record?.raw ?? null;

  try {
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    const shouldCheckLegacy =
      legacyRaw &&
      ((store.activeSlot === slotId && legacyRaw !== raw) ||
        (!store.activeSlot && !SAVE_SLOT_IDS.some((id) => !!store.slots[id]) && slotId === "slot-1"));
    if (shouldCheckLegacy) {
      const legacyGame = parseGame(legacyRaw);
      if (legacyGame) return legacyGame;
    }
  } catch {
    /* ignore storage read errors */
  }

  return parseGame(raw);
}

export function saveSlot(slotId: SaveSlotId, game: Game) {
  const serialized = JSON.stringify(game);
  const store = readStore();
  if (store.activeSlot !== slotId) preserveActive(store);
  store.activeSlot = slotId;
  store.slots[slotId] = { savedAt: Date.now(), raw: serialized };
  return writeStore(store, serialized);
}

/** Preserve a valid legacy update before switching the shared mirror to another campus. */
function preserveActive(store: SlotStore) {
  const id = store.activeSlot;
  if (!id) return;
  const record = store.slots[id];
  try {
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (record && raw && raw !== record.raw && parseGame(raw)) record.raw = raw;
  } catch { /* Keep the indexed version if storage is unavailable. */ }
}

export function activateSlot(slotId: SaveSlotId): Game | null {
  const store = readStore();
  preserveActive(store);
  const record = store.slots[slotId];
  if (!record) return null;
  const game = parseGame(record.raw);
  if (!game) return null;
  store.activeSlot = slotId;
  return writeStore(store, record.raw) ? game : null;
}

export function deleteSlot(slotId: SaveSlotId) {
  const store = readStore();
  delete store.slots[slotId];
  if (store.activeSlot === slotId) {
    // The legacy mirror still contains the deleted game. Only inspect surviving records.
    const fallback = SAVE_SLOT_IDS.filter(id => parseGame(store.slots[id]?.raw))
      .sort((a,b) => store.slots[b]!.savedAt - store.slots[a]!.savedAt)[0] ?? null;
    store.activeSlot = fallback;
    if (!writeStore(store, fallback ? store.slots[fallback]!.raw : null)) return false;
  } else if (!writeStore(store)) return false;
  if (getSessionSlot() === slotId) setSessionSlot(null);
  return true;
}

function listSaveSlotsFromStore(store: SlotStore): SaveSlotEntry[] {
  let legacyRaw: string | null = null;
  try {
    legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
  } catch {
    legacyRaw = null;
  }
  const hasAny = SAVE_SLOT_IDS.some((id) => !!store.slots[id]);
  return SAVE_SLOT_IDS.map((slotId) => {
    const record = store.slots[slotId];
    let effectiveRecord = record;
    if (store.activeSlot === slotId && legacyRaw && legacyRaw !== record?.raw) {
      const legacyGame = parseGame(legacyRaw);
      if (legacyGame) {
        effectiveRecord = { raw: legacyRaw, savedAt: record?.savedAt ?? Date.now() };
        return { slotId, summary: summarize(slotId, effectiveRecord, legacyGame) };
      }
    }
    if (!hasAny && slotId === "slot-1" && legacyRaw) {
      const legacyGame = parseGame(legacyRaw);
      if (legacyGame) {
        return { slotId, summary: summarize(slotId, { raw: legacyRaw, savedAt: Date.now() }, legacyGame) };
      }
    }
    if (!effectiveRecord) return { slotId, summary: null };
    const game = parseGame(effectiveRecord.raw);
    return { slotId, summary: game ? summarize(slotId, effectiveRecord, game) : null };
  });
}

export function listSaveSlots(): SaveSlotEntry[] {
  return listSaveSlotsFromStore(readStore());
}

export function getMostRecentSlot(): SaveSlotSummary | null {
  const filled = listSaveSlots()
    .map((e) => e.summary)
    .filter((s): s is SaveSlotSummary => !!s)
    .sort((a, b) => b.savedAt - a.savedAt);
  return filled[0] ?? null;
}

export function findFirstEmptySlot(): SaveSlotId {
  const entries = listSaveSlots();
  const empty = entries.find((e) => !e.summary);
  if (empty) return empty.slotId;
  const oldest = entries
    .map((e) => e.summary!)
    .sort((a, b) => a.savedAt - b.savedAt)[0];
  return oldest?.slotId ?? "slot-1";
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
  const record = store.slots[slotId];
  let raw = record?.raw ?? null;
  try {
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (store.activeSlot === slotId && legacyRaw && parseGame(legacyRaw)) {
      raw = legacyRaw;
    } else if (!SAVE_SLOT_IDS.some(id => store.slots[id]) && slotId === "slot-1" && legacyRaw && parseGame(legacyRaw)) {
      raw = legacyRaw;
    }
  } catch {
    /* ignore */
  }
  const game = parseGame(raw);
  return game ? JSON.stringify(game, null, 2) : null;
}

export function importSlotJson(slotId: SaveSlotId, raw: string): Game | string {
  if (listSaveSlots().some(entry => entry.slotId === slotId && entry.summary)) {
    return "Questo slot è già occupato. Scegli uno spazio libero.";
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return "Il file selezionato non è un JSON valido.";
  }
  const game = normalize(parsed);
  if (!game) {
    return "Il file non contiene un salvataggio compatibile di Pharma Campus Tycoon.";
  }
  if (!saveSlot(slotId, game)) return "Backup non salvato. Verifica lo spazio libero e i permessi del browser.";
  return game;
}

// Legacy single-slot compatibility helpers
export function loadGame(): Game | null {
  const active = getActiveSlot() ?? "slot-1";
  return loadSlot(active);
}

export function saveGame(game: Game) {
  const active = getActiveSlot() ?? "slot-1";
  saveSlot(active, game);
}

export function clearGame() {
  const active = getActiveSlot();
  if (active) {
    deleteSlot(active);
    return;
  }
  try {
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch (e) {
    console.warn("Storage remove failed:", e);
  }
}
