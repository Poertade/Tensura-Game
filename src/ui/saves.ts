import { gameData } from "../data/loader.ts";
import { deserializeState, serializeState, type SaveData } from "../sim/save.ts";
import type { GameState } from "../sim/types.ts";

/** Armazenamento de saves no navegador (localStorage): "auto" + slots numerados. */
export interface Envelope { savedAt: number; save: SaveData }

const keyOf = (slot: string) => `tensura.save.${slot}`;
export const slotKeys = (): string[] => ["auto", ...Array.from({ length: gameData.balance.save.slots }, (_, i) => String(i + 1))];

export function readEnvelope(slot: string): Envelope | null {
  try {
    const raw = localStorage.getItem(keyOf(slot));
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope;
    return env && typeof env.savedAt === "number" && env.save ? env : null;
  } catch { return null; }
}

export function writeSlot(slot: string, state: GameState): boolean {
  try {
    localStorage.setItem(keyOf(slot), JSON.stringify({ savedAt: Date.now(), save: serializeState(state) } satisfies Envelope));
    return true;
  } catch { return false; }
}

/** Le e valida o slot; lanca Error se vazio ou invalido. */
export function loadSlot(slot: string): GameState {
  const env = readEnvelope(slot);
  if (!env) throw new Error("save_empty");
  return deserializeState(gameData, env.save);
}

export function latestSlot(): string | null {
  let best: { slot: string; at: number } | null = null;
  for (const slot of slotKeys()) {
    const env = readEnvelope(slot);
    if (env && (!best || env.savedAt > best.at)) best = { slot, at: env.savedAt };
  }
  return best?.slot ?? null;
}

export function exportSlot(slot: string): void {
  const raw = localStorage.getItem(keyOf(slot));
  if (!raw) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  a.download = `tensura-${slot}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Importa o texto de um arquivo exportado para o slot; devolve false se invalido. */
export function importText(slot: string, text: string): boolean {
  try {
    const env = JSON.parse(text) as Envelope;
    deserializeState(gameData, env.save); // valida
    localStorage.setItem(keyOf(slot), JSON.stringify({ savedAt: Date.now(), save: env.save } satisfies Envelope));
    return true;
  } catch { return false; }
}
