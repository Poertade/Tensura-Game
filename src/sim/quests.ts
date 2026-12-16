import type { GameData, QuestDef } from "../data/types.ts";
import { changeRep, repOf } from "./reputation.ts";
import { rand } from "./rng.ts";
import type { Enemy, GameState, Quest } from "./types.ts";
import { addItem, countOf, removeItems, stationsNear } from "./village.ts";

/** Ids alvo possiveis do modelo (itens, inimigos ou construcoes, conforme o tipo). */
export const targetsOf = (q: QuestDef): string[] => (q.kind === "gather" ? q.item_ids : q.kind === "hunt" ? q.enemy_ids : q.building_ids) ?? [];

/** Nome do alvo para o {target} do texto (sem texto no codigo: vem das chaves de cada dado). */
export function targetNameKey(data: GameData, kind: QuestDef["kind"], id: string): string {
  return kind === "gather" ? data.items[id].name_key : kind === "hunt" ? data.enemies[id].name_key : data.buildings[id].name_key;
}

const builtCount = (s: GameState, id: string): number => s.buildings.filter((b) => !b.fixed && b.buildingId === id).length;
export const activeQuests = (s: GameState): Quest[] => s.quests.filter((q) => q.accepted);
export const boardQuests = (s: GameState): Quest[] => s.quests.filter((q) => !q.accepted);

/** Sorteia o quadro do dia: mantem as missoes aceitas, repoe o resto de forma determinista (dia + vaga). */
export function refreshBoard(s: GameState, data: GameData, day: number): void {
  s.questDay = day;
  s.quests = s.quests.filter((q) => q.accepted);
  const cfg = data.balance.quests, templates = Object.values(data.quests).sort((a, b) => a.id.localeCompare(b.id));
  const board: Quest[] = [];
  for (let slot = 0; slot < cfg.board_size; slot++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const salt = slot * 31 + attempt * 7;
      const pool = templates.filter((t) => t.min_reputation === undefined || repOf(s, t.faction_id) >= t.min_reputation);
      if (!pool.length) break;
      const t = pool[Math.floor(rand(day, 1, salt) * pool.length)], ids = targetsOf(t);
      const targetId = ids[Math.floor(rand(day, 2, salt) * ids.length)];
      if ([...s.quests, ...board].some((q) => q.templateId === t.id && q.targetId === targetId)) continue; // sem repeticao no mesmo quadro
      const count = t.count_min + Math.floor(rand(day, 3, salt) * (t.count_max - t.count_min + 1));
      board.push({ uid: s.questSeq++, templateId: t.id, targetId, count, marks: Math.max(1, Math.round((t.marks_base ?? 0) + count * t.marks_per_unit)), accepted: false, progress: 0, baseline: 0 });
      break;
    }
  }
  s.quests.push(...board);
}

/** Progresso atual (0..count): entrega = itens no inventario; caca = mortes depois de aceitar; construcao = construcoes novas. */
export function questProgress(s: GameState, data: GameData, q: Quest): number {
  const kind = data.quests[q.templateId].kind;
  const v = kind === "gather" ? countOf(s, q.targetId) : kind === "hunt" ? q.progress : builtCount(s, q.targetId) - q.baseline;
  return Math.max(0, Math.min(q.count, v));
}
export const questComplete = (s: GameState, data: GameData, q: Quest): boolean => q.accepted && questProgress(s, data, q) >= q.count;

/** Jogador perto do quadro de avisos (mesma distancia de estacao da bancada). */
export const boardNearPlayer = (s: GameState, data: GameData): boolean => stationsNear(s, data).has("quest_board");

export function acceptQuest(s: GameState, data: GameData, uid: number): boolean {
  const q = s.quests.find((x) => x.uid === uid);
  if (!q || q.accepted || activeQuests(s).length >= data.balance.quests.max_active) return false;
  q.accepted = true; q.progress = 0; q.baseline = builtCount(s, q.targetId);
  return true;
}

/** Desiste: a missao some do quadro de hoje (volta a ser sorteada so depois). */
export function abandonQuest(s: GameState, uid: number): boolean {
  const i = s.quests.findIndex((q) => q.uid === uid && q.accepted);
  if (i < 0) return false;
  s.quests.splice(i, 1);
  return true;
}

/** Entrega no quadro: consome os itens (coleta), paga marcos e reputacao. */
export function turnInQuest(s: GameState, data: GameData, uid: number): boolean {
  const q = s.quests.find((x) => x.uid === uid);
  if (!q || !questComplete(s, data, q)) return false;
  const t = data.quests[q.templateId];
  if (t.kind === "gather") removeItems(s, [{ item_id: q.targetId, count: q.count }]);
  addItem(s, data.balance.quests.currency_item_id, q.marks);
  changeRep(s, data, t.faction_id, t.reputation);
  s.quests = s.quests.filter((x) => x.uid !== uid);
  s.questsDone++;
  s.events.push({ type: "quest_done", questId: t.id, marks: q.marks });
  return true;
}

/** Inimigo morto: conta para as missoes de caca aceitas. */
export function onQuestKill(s: GameState, data: GameData, e: Enemy): void {
  for (const q of s.quests) if (q.accepted && q.targetId === e.defId && data.quests[q.templateId].kind === "hunt") q.progress = Math.min(q.count, q.progress + 1);
}
