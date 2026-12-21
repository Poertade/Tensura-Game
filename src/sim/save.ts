import Decimal from "break_infinity.js";
import type { EquipSlot, GameData } from "../data/types.ts";
import { exploredDims } from "./explore.ts";
import { unitDef } from "./followers.ts";
import { targetsOf } from "./quests.ts";
import { createState, defaultAppearance, EQUIP_SLOTS, recomputeMax } from "./step.ts";
import type { Follower, GameState, Npc, Quest } from "./types.ts";
import { refreshBlocked } from "./village.ts";

export const SAVE_VERSION = 1;

/** Dados do jogo que persistem. Inimigos e recursos coletados voltam ao estado inicial ao carregar. */
export interface SaveData {
  version: number; raceId: string; appearance: GameState["appearance"];
  time: number; nextUid: number;
  player: { x: number; y: number; facing: number; hp: number; mp: number; ap: number; deadTimer: number };
  ep: string; epTotal: string; levels: Record<string, number>;
  learned: string[]; hotbar: (string | null)[]; cooldowns: Record<string, number>;
  inventory: Record<string, number>; toolWear: Record<string, number>; equipment?: Partial<Record<EquipSlot, string | null>>; storage?: Record<string, number>; eventTimers?: Record<string, number>; reputation?: Record<string, number>; activeNight?: number; eventNights?: Record<string, number>;
  quests?: Quest[]; questBoardLevel?: number; questDay?: number; questSeq?: number; questsDone?: number; bossesKilled?: string[];
  buildings: { uid: number; buildingId: string; tx: number; ty: number }[];
  npcs: Npc[]; followers: Follower[]; permLoss: { mp: number; ap: number };
  /** Nevoa do mapa como texto de "0"/"1". */
  explored: string;
}

export function serializeState(s: GameState): SaveData {
  const p = s.player;
  return {
    version: SAVE_VERSION, raceId: s.raceId, appearance: { ...s.appearance }, time: s.time, nextUid: s.nextUid,
    player: { x: p.x, y: p.y, facing: p.facing, hp: p.hp, mp: p.mp, ap: p.ap, deadTimer: p.deadTimer },
    ep: s.ep.toString(), epTotal: s.epTotal.toString(), levels: { ...s.levels },
    learned: [...s.learned], hotbar: [...s.hotbar], cooldowns: { ...s.cooldowns },
    inventory: { ...s.inventory }, toolWear: { ...s.toolWear }, equipment: { ...s.equipment }, storage: { ...s.storage }, eventTimers: { ...s.eventTimers }, reputation: { ...s.reputation }, activeNight: s.activeNight, eventNights: { ...s.eventNights },
    quests: s.quests.map((q) => ({ ...q })), questBoardLevel: s.questBoardLevel, questDay: s.questDay, questSeq: s.questSeq, questsDone: s.questsDone, bossesKilled: [...s.bossesKilled],
    buildings: s.buildings.filter((b) => !b.fixed).map((b) => ({ uid: b.uid, buildingId: b.buildingId, tx: b.tx, ty: b.ty })),
    npcs: s.npcs.map((n) => ({ ...n })), followers: s.followers.map((f) => ({ ...f })), permLoss: { ...s.permLoss },
    explored: Array.from(s.explored, (v) => (v ? "1" : "0")).join(""),
  };
}

const num = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const dec = (v: unknown): Decimal => {
  try { const d = new Decimal(typeof v === "string" || typeof v === "number" ? v : 0); return Number.isNaN(d.mantissa) || d.lt(0) ? new Decimal(0) : d; } catch { return new Decimal(0); }
};

/** Reconstroi o estado a partir de um save; lanca Error se o save nao for utilizavel. Ids desconhecidos sao descartados. */
export function deserializeState(data: GameData, raw: unknown): GameState {
  const sv = raw as Partial<SaveData> | null;
  if (!sv || typeof sv !== "object" || sv.version !== SAVE_VERSION) throw new Error("save_version");
  if (typeof sv.raceId !== "string" || !data.races[sv.raceId]) throw new Error("save_race");
  const ap = data.appearance, race = data.races[sv.raceId], a = sv.appearance;
  const appearance = a && ap.hair_styles.some((h) => h.id === a.hair_style) && ap.hair_colors.some((c) => c.id === a.hair_color) && race.appearance.skin_tones.includes(a.skin_tone)
    ? { hair_style: a.hair_style, hair_color: a.hair_color, skin_tone: a.skin_tone } : defaultAppearance(data, sv.raceId);
  const s = createState(data, sv.raceId, appearance);
  const baseUid = s.nextUid;

  s.time = num(sv.time, 0);
  s.ep = dec(sv.ep); s.epTotal = dec(sv.epTotal);
  for (const u of data.upgrades) s.levels[u.id] = Math.max(0, Math.floor(num(sv.levels?.[u.id], 0)));
  s.learned = (sv.learned ?? []).filter((id) => !!data.skills[id]);
  s.hotbar = Array.from({ length: data.balance.hotbar_slots }, (_, i) => { const id = sv.hotbar?.[i]; return id && s.learned.includes(id) ? id : null; });
  s.cooldowns = Object.fromEntries(Object.entries(sv.cooldowns ?? {}).filter(([id, v]) => data.skills[id] && num(v, 0) > 0));
  s.inventory = Object.fromEntries(Object.entries(sv.inventory ?? {}).filter(([id, n]) => data.items[id] && num(n, 0) > 0));
  s.toolWear = Object.fromEntries(Object.entries(sv.toolWear ?? {}).filter(([id, n]) => data.items[id] && num(n, 0) > 0));
  for (const sl of EQUIP_SLOTS) { const id = sv.equipment?.[sl]; s.equipment[sl] = id && data.items[id]?.equipment?.slot === sl ? id : null; }
  s.storage = Object.fromEntries(Object.entries(sv.storage ?? {}).filter(([id, n]) => data.items[id] && num(n, 0) > 0));
  s.eventTimers = Object.fromEntries(Object.entries(sv.eventTimers ?? {}).filter(([id, v]) => data.events[id] && num(v, 0) > 0));
  for (const f of Object.values(data.factions)) s.reputation[f.id] = Math.max(data.balance.reputation.min, Math.min(data.balance.reputation.max, num(sv.reputation?.[f.id], f.start)));
  s.activeNight = Math.max(0, Math.floor(num(sv.activeNight, 0)));
  s.eventNights = Object.fromEntries(Object.entries(sv.eventNights ?? {}).filter(([id, v]) => data.events[id] && num(v, 0) > 0));
  // missoes: so as que ainda tem modelo e alvo validos; sem quadro salvo, o sorteio do dia de createState fica
  s.questBoardLevel = Math.max(0, Math.min(data.balance.quests.levels.length - 1, Math.floor(num(sv.questBoardLevel, 0))));
  if (Array.isArray(sv.quests)) {
    s.quests = sv.quests.filter((q) => { const t = data.quests[q?.templateId]; return t && targetsOf(t).includes(q.targetId) && num(q.count, 0) > 0 && num(q.uid, 0) > 0; })
      .map((q) => ({ uid: q.uid, templateId: q.templateId, targetId: q.targetId, count: Math.floor(q.count), marks: Math.max(1, Math.floor(num(q.marks, 1))), accepted: !!q.accepted, progress: Math.max(0, Math.floor(num(q.progress, 0))), baseline: Math.max(0, Math.floor(num(q.baseline, 0))) }));
    s.questDay = Math.floor(num(sv.questDay, s.questDay)); s.questSeq = Math.max(1, Math.floor(num(sv.questSeq, 1)), ...s.quests.map((q) => q.uid + 1));
  }
  s.questsDone = Math.max(0, Math.floor(num(sv.questsDone, 0)));
  s.bossesKilled = Array.isArray(sv.bossesKilled) ? sv.bossesKilled.filter((x): x is string => typeof x === "string" && !!data.enemies[x]) : [];
  s.permLoss = { mp: Math.max(0, num(sv.permLoss?.mp, 0)), ap: Math.max(0, num(sv.permLoss?.ap, 0)) };

  for (const b of sv.buildings ?? []) {
    if (data.buildings[b.buildingId]) s.buildings.push({ uid: b.uid, buildingId: b.buildingId, tx: b.tx, ty: b.ty });
  }
  const npcUids = new Set(s.npcs.map((n) => n.uid));
  s.npcs = (sv.npcs ?? []).filter((n) => data.npcs[n.npcId] && (npcUids.has(n.uid) || n.uid >= baseUid)).map((n) => ({ ...n }));
  const buildingUids = new Set(s.buildings.map((b) => b.uid));
  s.followers = (sv.followers ?? []).filter((f) => f.defId && unitDef(data, f.defId)).map((f) => ({
    ...f, job: f.job && data.jobs[f.job] ? f.job : null, jobRecipe: f.jobRecipe && data.recipes[f.jobRecipe] ? f.jobRecipe : null,
    carry: Object.fromEntries(Object.entries(f.carry ?? {}).filter(([id, n]) => data.items[id] && num(n, 0) > 0)), work: null,
    focus: null, target: 0, timer: f.state === "down" ? f.timer : 0, cooldown: 0, state: (f.state === "down" ? "down" : "idle") as Follower["state"],
    homeUid: f.homeUid !== null && buildingUids.has(f.homeUid) ? f.homeUid : null,
  }));

  const p = s.player, sp = sv.player;
  p.x = num(sp?.x, p.x); p.y = num(sp?.y, p.y); p.facing = num(sp?.facing, 0);
  p.hp = num(sp?.hp, p.maxHp); p.mp = num(sp?.mp, p.maxMp); p.ap = num(sp?.ap, p.maxAp); p.deadTimer = num(sp?.deadTimer, 0);
  recomputeMax(s, data); // limita hp/mp/ap pelos maximos reais

  const { cw, ch } = exploredDims(data.maps[data.balance.start_map], data.balance.world.map_cell);
  if (typeof sv.explored === "string" && sv.explored.length === cw * ch) {
    for (let i = 0; i < sv.explored.length; i++) if (sv.explored[i] === "1") s.explored[i] = 1;
  }

  const maxUid = Math.max(baseUid, num(sv.nextUid, 0), ...s.buildings.map((b) => b.uid + 1), ...s.followers.map((f) => f.uid + 1), ...s.npcs.map((n) => n.uid + 1));
  s.nextUid = maxUid;
  refreshBlocked(s, data);
  return s;
}
