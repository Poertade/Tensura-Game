import type { DialogueCond, DialogueDef, DialogueEffect, DialogueOption, GameData } from "../data/types.ts";
import Decimal from "break_infinity.js";
import { housingFree, joinVillage } from "./followers.ts";
import { changeRep, repOf } from "./reputation.ts";
import type { GameState } from "./types.ts";
import { addItem, countOf, removeItems } from "./village.ts";

export function checkCond(state: GameState, data: GameData, c: DialogueCond): boolean {
  switch (c.type) {
    case "ep_total_min": return state.epTotal.gte(c.value);
    case "race": return state.raceId === c.race_id;
    case "has_item": return countOf(state, c.item_id) >= c.count;
    case "free_housing": return housingFree(state, data) >= c.count;
    case "reputation_min": return repOf(state, c.faction_id) >= c.value;
    case "reputation_max": return repOf(state, c.faction_id) <= c.value;
    case "building_count": return state.buildings.filter((b) => b.buildingId === c.building_id).length >= c.count;
  }
}

export const optionAvailable = (state: GameState, data: GameData, o: DialogueOption): boolean =>
  (o.requires ?? []).every((c) => checkCond(state, data, c));

export interface EffectOutcome { joined: boolean }

/** Aplica os efeitos de uma opcao escolhida ao NPC em conversa. */
export function applyEffects(state: GameState, data: GameData, npcUid: number, effects: DialogueEffect[] = []): EffectOutcome {
  const out: EffectOutcome = { joined: false };
  for (const fx of effects) {
    switch (fx.type) {
      case "agree_to_serve": { const n = state.npcs.find((o) => o.uid === npcUid); if (n) n.agreed = true; break; }
      case "join_village": out.joined = joinVillage(state, data, npcUid) !== null; break;
      case "give_item": addItem(state, fx.item_id, fx.count); break;
      case "take_item": removeItems(state, [{ item_id: fx.item_id, count: fx.count }]); break;
      case "change_reputation": changeRep(state, data, fx.faction_id, fx.amount); break;
      case "give_ep": state.ep = state.ep.add(fx.amount); state.epTotal = state.epTotal.add(new Decimal(fx.amount)); break;
    }
  }
  return out;
}

/** No de entrada do dialogo: o primeiro "start_if" cujas condicoes valem, senao "start". */
export function startNode(state: GameState, data: GameData, dlg: DialogueDef): string {
  return dlg.start_if?.find((s) => s.requires.every((c) => checkCond(state, data, c)))?.node ?? dlg.start;
}
