import Decimal from "break_infinity.js";
import type { Appearance, Block, EquipmentDef, EquipSlot, GameData, MapDef, SkillDef, StatId } from "../data/types.ts";
import { curveAt, resistanceMultiplier } from "./numbers.ts";
import type { Enemy, GameState, InputState } from "./types.ts";
import { moveWithCollision } from "./world.ts";
import { newExplored, revealAround } from "./explore.ts";
import { stepEvents } from "./events.ts";
import { aggroMultiplier, initialReputation, onEnemyKilled, onNpcStruck } from "./reputation.ts";
import { hitNode, spawnNodes, tickNodes } from "./village.ts";
import { damageFollower, resetFollowers, spawnNpcs, stepFollowers, unitDef } from "./followers.ts";
import { hurtPlayer } from "./combat.ts";
import { onBossKilled, stepBoss } from "./boss.ts";
import { onQuestKill, refreshBoard } from "./quests.ts";
import { timeOfDay } from "./time.ts";

export const EMPTY_INPUT: InputState = {
  moveX: 0, moveY: 0, aimX: 0, aimY: 0, run: false, sneak: false, light: false, heavy: false,
  dodgePressed: false, buyUpgrade: null, slotPressed: 0,
};

const currentMap = (data: GameData): MapDef => data.maps[data.balance.start_map];

// ---------- equipamento ----------
export const EQUIP_SLOTS: EquipSlot[] = ["weapon", "armor", "amulet"];
export const emptyEquipment = (): Record<EquipSlot, string | null> => ({ weapon: null, armor: null, amulet: null });
export function equippedDefs(state: GameState, data: GameData): EquipmentDef[] {
  return EQUIP_SLOTS.map((sl) => state.equipment[sl]).filter((id): id is string => !!id).map((id) => data.items[id]?.equipment).filter((x): x is EquipmentDef => !!x);
}
/** Equipa o item do inventario no espaco dele; o que estava no espaco volta ao inventario. */
export function equipItem(state: GameState, data: GameData, itemId: string): boolean {
  const eq = data.items[itemId]?.equipment;
  if (!eq || (state.inventory[itemId] ?? 0) <= 0) return false;
  const old = state.equipment[eq.slot];
  state.inventory[itemId]--; if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
  if (old) state.inventory[old] = (state.inventory[old] ?? 0) + 1;
  state.equipment[eq.slot] = itemId;
  recomputeMax(state, data);
  return true;
}
/** Evolui uma peca (no inventario ou equipada) gastando EP da carteira; devolve false se nao puder. */
export function evolveItem(state: GameState, data: GameData, itemId: string): boolean {
  const ev = data.items[itemId]?.evolves_to;
  if (!ev || state.ep.lt(ev.ep_cost)) return false;
  const slot = EQUIP_SLOTS.find((sl) => state.equipment[sl] === itemId);
  if ((state.inventory[itemId] ?? 0) > 0) {
    state.inventory[itemId]--; if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
    state.inventory[ev.item_id] = (state.inventory[ev.item_id] ?? 0) + 1;
  } else if (slot) state.equipment[slot] = ev.item_id;
  else return false;
  state.ep = state.ep.sub(ev.ep_cost);
  delete state.toolWear[itemId];
  recomputeMax(state, data);
  return true;
}
export function unequipSlot(state: GameState, data: GameData, slot: EquipSlot): boolean {
  const id = state.equipment[slot];
  if (!id) return false;
  state.inventory[id] = (state.inventory[id] ?? 0) + 1;
  state.equipment[slot] = null;
  recomputeMax(state, data);
  return true;
}

// ---------- estatisticas efetivas (passivas + buffs temporizados) ----------
export interface Effective { resist: Record<string, number>; speed: number; damage: number; range: number; cooldown: number; gather: number }

export function effectiveStats(state: GameState, data: GameData): Effective {
  const e: Effective = { resist: {}, speed: 1, damage: 1, range: 1, cooldown: 1, gather: 1 };
  const apply = (stat: string, mode: "add" | "mult", value: number) => {
    if (stat.startsWith("resistance.")) {
      const k = stat.slice("resistance.".length);
      e.resist[k] = (e.resist[k] ?? 0) + value;
    } else if (stat === "speed") e.speed = mode === "mult" ? e.speed * value : e.speed + value;
    else if (stat === "damage") e.damage = mode === "mult" ? e.damage * value : e.damage + value;
  };
  for (const [k, v] of Object.entries(data.races[state.raceId].resistance_points ?? {})) e.resist[k] = (e.resist[k] ?? 0) + v;
  for (const id of state.learned) {
    const sk = data.skills[id];
    if (sk?.activation !== "passive") continue;
    for (const b of sk.blocks) if (b.type === "buff") apply(b.stat, b.mode, b.value);
  }
  for (const b of state.player.buffs) apply(b.stat, b.mode, b.value);
  for (const eq of equippedDefs(state, data)) {
    for (const [k, v] of Object.entries(eq.resist ?? {})) e.resist[k] = (e.resist[k] ?? 0) + v;
    e.speed *= eq.speed_mult ?? 1; e.damage *= eq.damage_mult ?? 1; e.range *= eq.range_mult ?? 1; e.cooldown *= eq.cooldown_mult ?? 1; e.gather *= eq.gather_mult ?? 1;
  }
  return e;
}

/** Valor maximo de PV/magicula/aura: base x multiplicador da raca + bonus das compras x multiplicador de ganho da raca. */
export function maxStatFor(data: GameData, raceId: string, levels: Record<string, number>, stat: StatId, loss = 0, bonus = 0): number {
  const race = data.races[raceId];
  let v = data.player.stats[stat] * race.base_multipliers[stat];
  for (const u of data.upgrades) if (u.stat === stat) v += curveAt(u.gain, levels[u.id] ?? 0).toNumber() * race.purchase[stat].gain;
  return (v + bonus) * (1 - loss);
}

/** Recalcula os maximos de PV/magicula/aura (compras e perdas permanentes) e limita os valores atuais. */
export function recomputeMax(state: GameState, data: GameData): void {
  const p = state.player;
  const bonus = (st: StatId) => equippedDefs(state, data).reduce((a, d) => a + (d.stat_bonus?.[st] ?? 0), 0);
  p.maxHp = maxStatFor(data, state.raceId, state.levels, "hp", 0, bonus("hp"));
  p.maxMp = maxStatFor(data, state.raceId, state.levels, "mp", state.permLoss.mp, bonus("mp"));
  p.maxAp = maxStatFor(data, state.raceId, state.levels, "ap", state.permLoss.ap, bonus("ap"));
  p.hp = Math.min(p.hp, p.maxHp); p.mp = Math.min(p.mp, p.maxMp); p.ap = Math.min(p.ap, p.maxAp);
}

// ---------- EP ----------
/** Ganho ao matar (regra da wiki, parametrizada): mob_ep * taxa * (1 - min(max, passo * floor(ep_total / mob_ep))). */
export function epGain(data: GameData, epTotal: Decimal, mobEp: number): Decimal {
  if (mobEp <= 0) return new Decimal(0);
  const { kill_rate, reduction_step, max_reduction } = data.balance.ep;
  const multiples = Math.floor(epTotal.div(mobEp).toNumber());
  const reduction = Math.min(max_reduction, reduction_step * multiples);
  return new Decimal(mobEp).mul(kill_rate * (1 - reduction));
}

// ---------- criacao ----------
/** Primeiro estilo/cor de cabelo e primeiro tom de pele permitido pela raca. */
export function defaultAppearance(data: GameData, raceId: string): Appearance {
  return {
    hair_style: data.appearance.hair_styles[0].id,
    hair_color: data.appearance.hair_colors[0].id,
    skin_tone: data.races[raceId].appearance.skin_tones[0],
  };
}

function spawnEnemies(state: GameState, data: GameData): void {
  const map = currentMap(data);
  state.enemies = [];
  state.respawn = map.spawns.map(() => 0);
  map.spawns.forEach((_, i) => spawnOne(state, data, i));
}

function spawnOne(state: GameState, data: GameData, index: number): void {
  const s = currentMap(data).spawns[index];
  const killed = (ids: string[]) => ids.every((d) => state.bossesKilled.includes(d));
  if (s.requires_defeated && !killed(s.requires_defeated)) { state.respawn[index] = 5; return; } // covi ainda fechado: tenta de novo em 5 s
  let id = s.enemy_id;
  for (const v of s.variants ?? []) if (killed(v.requires_defeated)) id = v.enemy_id;
  const def = data.enemies[id];
  state.enemies.push({
    uid: state.nextUid++, defId: def.id, spawnIndex: index, x: s.x, y: s.y, hp: def.stats.hp,
    state: "idle", timer: 0, cooldown: 0, facing: 0, target: 0,
  });
  state.respawn[index] = 0;
}

export function createState(
  data: GameData, raceId: string = data.balance.default_race, appearance: Appearance = defaultAppearance(data, raceId),
): GameState {
  const map = currentMap(data);
  const levels = Object.fromEntries(data.upgrades.map((u) => [u.id, 0]));
  const maxHp = maxStatFor(data, raceId, levels, "hp");
  const maxMp = maxStatFor(data, raceId, levels, "mp"), maxAp = maxStatFor(data, raceId, levels, "ap");
  const state: GameState = {
    time: 0, nextUid: 1, raceId, appearance,
    player: {
      x: map.player_spawn.x, y: map.player_spawn.y, facing: 0, hp: maxHp, maxHp,
      mp: maxMp, maxMp, ap: maxAp, maxAp, buffs: [],
      dodgeTimer: 0, dodgeCooldown: 0, dodgeDx: 0, dodgeDy: 0, attackCooldown: 0, pending: null, deadTimer: 0,
    },
    enemies: [], respawn: [], ep: new Decimal(0), epTotal: new Decimal(0), levels, events: [],
    learned: [], hotbar: Array(data.balance.hotbar_slots).fill(null), cooldowns: {}, warnings: [],
    inventory: {}, toolWear: {}, equipment: emptyEquipment(), nodes: [], buildings: [], blocked: new Set(),
    npcs: [], followers: [], permLoss: { mp: 0, ap: 0 }, explored: newExplored(map, data.balance.world.map_cell), storage: {}, eventTimers: {}, reputation: initialReputation(data), activeNight: 0, eventNights: {}, quests: [], questBoardLevel: 0, questDay: 0, questSeq: 1, questsDone: 0, bossesKilled: [],
  };
  spawnEnemies(state, data);
  for (const b of map.buildings ?? []) state.buildings.push({ uid: state.nextUid++, buildingId: b.building_id, tx: b.tx, ty: b.ty, fixed: true });
  spawnNodes(state, data, map);
  spawnNpcs(state, data, map);
  for (const id of data.races[raceId].starting_skills) grantSkill(state, data, id);
  revealAround(state, data, map);
  refreshBoard(state, data, timeOfDay(state, data).day);
  return state;
}

// ---------- compras ----------
export function upgradeInfo(state: GameState, data: GameData, id: string) {
  const u = data.upgrades.find((x) => x.id === id)!;
  const buy = data.races[state.raceId].purchase[u.stat];
  const level = state.levels[id] ?? 0;
  return {
    def: u, level,
    cost: curveAt(u.cost, level).mul(buy.cost),
    gain: curveAt(u.gain, level + 1).sub(curveAt(u.gain, level)).toNumber() * buy.gain,
  };
}

export function buyUpgrade(state: GameState, data: GameData, id: string): boolean {
  const info = upgradeInfo(state, data, id);
  if (state.ep.lt(info.cost)) return false;
  state.ep = state.ep.sub(info.cost);
  state.levels[id] = info.level + 1;
  const p = state.player, stat = info.def.stat;
  recomputeMax(state, data);
  if (stat === "hp") p.hp = Math.min(p.maxHp, p.hp + info.gain);
  else if (stat === "mp") p.mp = Math.min(p.maxMp, p.mp + info.gain);
  else p.ap = Math.min(p.maxAp, p.ap + info.gain);
  return true;
}

export type LearnStatus = "learned" | "locked" | "no_item" | "no_ep" | "ok";
export function learnStatus(state: GameState, data: GameData, id: string): LearnStatus {
  const sk = data.skills[id];
  if (state.learned.includes(id)) return "learned";
  if ((sk.requires?.skills ?? []).some((r) => !state.learned.includes(r))) return "locked";
  if ((sk.requires?.items ?? []).some((x) => (state.inventory[x.item_id] ?? 0) < x.count)) return "no_item";
  return state.ep.gte(sk.learn_cost_ep) ? "ok" : "no_ep";
}

/** Aprende a skill; ativas entram no primeiro slot livre da barra. */
export function learnSkill(state: GameState, data: GameData, id: string): boolean {
  if (learnStatus(state, data, id) !== "ok") return false;
  state.ep = state.ep.sub(data.skills[id].learn_cost_ep);
  for (const x of data.skills[id].requires?.items ?? []) { // ex.: essencia de chefe, consumida ao aprender
    const left = (state.inventory[x.item_id] ?? 0) - x.count;
    if (left > 0) state.inventory[x.item_id] = left; else delete state.inventory[x.item_id];
  }
  grantSkill(state, data, id);
  return true;
}

/** Concede a skill sem custo (ex.: skill inicial da raca); ativas entram no primeiro slot livre. */
export function grantSkill(state: GameState, data: GameData, id: string): void {
  if (state.learned.includes(id)) return;
  state.learned.push(id);
  if (data.skills[id].activation === "active") {
    const free = state.hotbar.indexOf(null);
    if (free >= 0) state.hotbar[free] = id;
  }
}

// ---------- dano ----------
const angleDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function killEnemy(state: GameState, data: GameData, e: Enemy): void {
  e.state = "dead";
  const def = data.enemies[e.defId];
  const ep = epGain(data, state.epTotal, def.ep_value);
  state.ep = state.ep.add(ep);
  state.epTotal = state.epTotal.add(ep);
  if (e.spawnIndex >= 0) state.respawn[e.spawnIndex] = currentMap(data).spawns[e.spawnIndex].respawn_seconds;
  state.events.push({ type: "kill", x: e.x, y: e.y, ep });
  onEnemyKilled(state, data, e);
  onBossKilled(state, data, e);
  onQuestKill(state, data, e);
}

/** Aplica dano a um inimigo (com resistencia) e devolve o dano efetivo. */
export function damageEnemy(state: GameState, data: GameData, e: Enemy, amount: number, type: string, penetration = 0): number {
  const def = data.enemies[e.defId];
  const dmg = amount * resistanceMultiplier(def.resistance_points?.[type] ?? 0, penetration, data.balance);
  e.hp -= dmg;
  if (e.state === "idle") { e.state = "chase"; e.target = 0; } // quem apanha reage, mesmo sendo amigavel
  state.events.push({ type: "hit", x: e.x, y: e.y, amount: dmg, target: "enemy" });
  if (e.hp <= 0) killEnemy(state, data, e);
  return dmg;
}

function enemiesInShape(state: GameState, data: GameData, angle: number, radius: number, arcDeg: number): Enemy[] {
  const p = state.player;
  return state.enemies.filter((e) => {
    if (e.state === "dead") return false;
    const r = data.enemies[e.defId].stats.radius;
    const dx = e.x - p.x, dy = e.y - p.y, dist = Math.hypot(dx, dy);
    if (dist > radius + r) return false;
    return arcDeg >= 360 || dist < r || angleDiff(Math.atan2(dy, dx), angle) <= (arcDeg * Math.PI) / 360;
  });
}

function resolvePlayerAttack(state: GameState, data: GameData, eff: Effective): void {
  const p = state.player, pend = p.pending!;
  const atk = data.player.attacks[pend.kind], reach = atk.range * eff.range;
  state.events.push({ type: "swing", x: p.x, y: p.y, angle: pend.angle, range: reach, arc: atk.arc_degrees, kind: pend.kind });
  for (const e of enemiesInShape(state, data, pend.angle, reach, atk.arc_degrees)) {
    damageEnemy(state, data, e, atk.damage * eff.damage, atk.type);
  }
  for (const n of state.npcs) { // NPCs nao morrem, mas golpeá-los custa reputacao
    const dx = n.x - p.x, dy = n.y - p.y, dist = Math.hypot(dx, dy), r = data.npcs[n.npcId].stats.radius;
    if (dist > reach + r) continue;
    if (dist > r && angleDiff(Math.atan2(dy, dx), pend.angle) > (atk.arc_degrees * Math.PI) / 360) continue;
    onNpcStruck(state, data, n);
  }
  for (const n of state.nodes) {
    if (n.respawn > 0) continue;
    const dx = n.x - p.x, dy = n.y - p.y, dist = Math.hypot(dx, dy);
    if (dist > reach + 0.5) continue;
    if (dist > 0.5 && angleDiff(Math.atan2(dy, dx), pend.angle) > (atk.arc_degrees * Math.PI) / 360) continue;
    hitNode(state, data, n, pend.kind === "heavy");
  }
  p.pending = null;
}

// ---------- estados (atordoar, veneno) ----------
/** Atordoa o inimigo (chefes sofrem so uma fracao); mantem o maior tempo restante. */
export function applyStun(data: GameData, e: Enemy, duration: number): void {
  const d = duration * (data.enemies[e.defId].boss ? data.balance.status.boss_stun_mult : 1);
  e.stun = Math.max(e.stun ?? 0, d);
}

/** Tique de veneno e contagem do atordoamento; roda antes da IA de todos os inimigos vivos. */
function tickStatus(state: GameState, data: GameData, dt: number): void {
  const tick = data.balance.status.poison_tick_seconds;
  for (const e of state.enemies) {
    if (e.state === "dead") continue;
    const po = e.poison;
    if (po) {
      po.remaining -= dt; po.tick -= dt;
      if (po.tick <= 0) { po.tick += tick; damageEnemy(state, data, e, po.dps * tick, po.type); }
      if (po.remaining <= 0 || (e.state as string) === "dead") e.poison = undefined;
    }
  }
}

// ---------- skills ----------
function runBlock(state: GameState, data: GameData, sk: SkillDef, b: Block, ctx: { dealt: number }, eff: Effective): void {
  const p = state.player;
  switch (b.type) {
    case "area": {
      const arc = b.shape === "circle" ? 360 : b.arc_degrees ?? 90;
      state.events.push({ type: "swing", x: p.x, y: p.y, angle: p.facing, range: b.radius, arc, kind: "skill" });
      for (const e of enemiesInShape(state, data, p.facing, b.radius, arc)) {
        for (const fx of b.effects) {
          if (fx.type === "damage") ctx.dealt += damageEnemy(state, data, e, fx.amount * eff.damage, fx.damage_type, fx.penetration ?? 0);
          else if (fx.type === "stun") applyStun(data, e, fx.duration);
          else e.poison = { dps: fx.dps * eff.damage, remaining: fx.duration, type: fx.damage_type ?? "poison", tick: data.balance.status.poison_tick_seconds };
        }
      }
      break;
    }
    case "buff":
      if (b.duration) {
        p.buffs = p.buffs.filter((x) => !(x.skillId === sk.id && x.stat === b.stat));
        p.buffs.push({ skillId: sk.id, stat: b.stat, mode: b.mode, value: b.value, remaining: b.duration });
      }
      break;
    case "heal":
      p.hp = Math.min(p.maxHp, p.hp + (b.amount ?? ctx.dealt * (b.of_damage_dealt ?? 0)));
      break;
    case "resource_gain": {
      const gain = b.amount ?? ctx.dealt * (b.of_damage_dealt ?? 0);
      if (b.resource === "mp") p.mp = Math.min(p.maxMp, p.mp + gain);
      else p.ap = Math.min(p.maxAp, p.ap + gain);
      break;
    }
    case "sense":
      break;
  }
}

/** Usa a skill do slot (1-9). Devolve true se foi conjurada. */
export function castSlot(state: GameState, data: GameData, slot: number, eff: Effective): boolean {
  const id = state.hotbar[slot - 1];
  if (!id) return false;
  const sk = data.skills[id];
  if (sk.activation !== "active" || (state.cooldowns[id] ?? 0) > 0) return false;
  const p = state.player;
  if (sk.cost) {
    const have = sk.cost.resource === "mp" ? p.mp : sk.cost.resource === "ap" ? p.ap : p.hp;
    if (have < sk.cost.amount || (sk.cost.resource === "hp" && have <= sk.cost.amount)) return false;
    if (sk.cost.resource === "mp") p.mp -= sk.cost.amount;
    else if (sk.cost.resource === "ap") p.ap -= sk.cost.amount;
    else p.hp -= sk.cost.amount;
  }
  state.cooldowns[id] = sk.cooldown ?? 0;
  const ctx = { dealt: 0 };
  for (const b of sk.blocks) runBlock(state, data, sk, b, ctx, eff);
  return true;
}

function tickPassives(state: GameState, data: GameData, dt: number): void {
  const p = state.player;
  let senseRange = 0;
  for (const id of state.learned) {
    const sk = data.skills[id];
    if (sk.activation !== "passive") continue;
    for (const b of sk.blocks) {
      if (b.type === "heal" && b.per_second && b.amount) p.hp = Math.min(p.maxHp, p.hp + b.amount * dt);
      if (b.type === "sense") senseRange = Math.max(senseRange, b.range);
    }
  }
  state.warnings = senseRange > 0
    ? state.enemies.filter((e) => e.state === "windup" && Math.hypot(e.x - p.x, e.y - p.y) <= senseRange).map((e) => e.uid)
    : [];
}

// ---------- jogador ----------
function stepPlayer(state: GameState, input: InputState, dt: number, data: GameData, map: MapDef, eff: Effective): void {
  const p = state.player, ps = data.player.stats, upt = data.balance.units_per_tile;
  p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.facing = Math.atan2(input.aimY - p.y, input.aimX - p.x);

  // intencao de tela -> mundo isometrico 2:1 (cima na tela = (-1,-1) no mundo)
  let wx = input.moveX + input.moveY, wy = -input.moveX + input.moveY;
  const len = Math.hypot(wx, wy);
  if (len > 0) { wx /= len; wy /= len; }

  if (input.dodgePressed && p.dodgeTimer <= 0 && p.dodgeCooldown <= 0) {
    p.dodgeTimer = data.player.dodge.duration;
    p.dodgeCooldown = data.player.dodge.cooldown;
    p.dodgeDx = len > 0 ? wx : Math.cos(p.facing);
    p.dodgeDy = len > 0 ? wy : Math.sin(p.facing);
    p.pending = null;
  }

  if (p.dodgeTimer > 0) {
    const step = Math.min(dt, p.dodgeTimer) * (data.player.dodge.distance / data.player.dodge.duration);
    [p.x, p.y] = moveWithCollision(map, p.x, p.y, p.dodgeDx * step, p.dodgeDy * step, ps.radius, state.blocked);
    p.dodgeTimer -= dt;
  } else if (len > 0) {
    const mult = (input.sneak ? ps.sneak_multiplier : input.run ? ps.run_multiplier : 1) * eff.speed;
    const step = (ps.speed / upt) * mult * dt;
    [p.x, p.y] = moveWithCollision(map, p.x, p.y, wx * step, wy * step, ps.radius, state.blocked);
  }

  if (input.slotPressed > 0 && p.dodgeTimer <= 0) castSlot(state, data, input.slotPressed, eff);

  if (p.dodgeTimer <= 0 && p.pending === null && p.attackCooldown <= 0 && (input.light || input.heavy)) {
    const kind = input.heavy ? "heavy" : "light";
    const atk = data.player.attacks[kind];
    p.pending = { kind, timer: atk.windup, angle: p.facing };
    p.attackCooldown = atk.cooldown * eff.cooldown;
  }
  if (p.pending) {
    p.pending.timer -= dt;
    if (p.pending.timer <= 0) resolvePlayerAttack(state, data, eff);
  }
}

function stepEnemy(state: GameState, e: Enemy, input: InputState, dt: number, data: GameData, map: MapDef, eff: Effective): void {
  const p = state.player, def = data.enemies[e.defId], atk = def.attacks[0], upt = data.balance.units_per_tile;
  if ((e.stun ?? 0) > 0) { // atordoado: para tudo e perde o golpe em preparo
    e.stun = (e.stun ?? 0) - dt; e.cooldown = Math.max(0, e.cooldown - dt);
    if (e.stun <= 0) e.stun = undefined;
    if (e.state === "windup") { e.state = "chase"; e.cooldown = Math.max(e.cooldown, atk.cooldown * 0.5); if (e.boss) { e.boss.tele = null; e.boss.attackId = null; } }
    return;
  }
  if (def.boss) { stepBoss(state, e, dt, data, map, input.sneak, eff); return; }
  e.cooldown = Math.max(0, e.cooldown - dt);

  // alvos possiveis: jogador (vivo) e subordinados em pe; a furtividade so reduz a deteccao do jogador
  const sneak = input.sneak ? data.player.stats.sneak_aggro_multiplier : 1;
  const cands: { id: number; x: number; y: number; r: number; mult: number }[] = [];
  if (p.hp > 0) cands.push({ id: 0, x: p.x, y: p.y, r: data.player.stats.radius, mult: sneak });
  for (const f of state.followers) if (f.state !== "down") cands.push({ id: f.uid, x: f.x, y: f.y, r: unitDef(data, f.defId).stats.radius, mult: 1 });
  const distTo = (c: { x: number; y: number }) => Math.hypot(c.x - e.x, c.y - e.y);
  const nearest = (limit: (c: (typeof cands)[number]) => number) => {
    let best: (typeof cands)[number] | undefined, bestD = Infinity;
    for (const c of cands) { const d = distTo(c); if (d <= limit(c) && d < bestD) { best = c; bestD = d; } }
    return best;
  };
  const cur = cands.find((c) => c.id === e.target);

  /** Inimigo de evento sem alvo ao alcance marcha ate o ponto do evento; la chegando, fica parado. */
  const march = (): boolean => {
    if (!e.goal) return false;
    const gd = Math.hypot(e.goal.x - e.x, e.goal.y - e.y);
    if (gd < 3) { e.goal = undefined; return false; }
    const step = (def.stats.speed / upt) * dt;
    e.state = "chase"; e.target = -1; e.facing = Math.atan2(e.goal.y - e.y, e.goal.x - e.x);
    [e.x, e.y] = moveWithCollision(map, e.x, e.y, ((e.goal.x - e.x) / gd) * step, ((e.goal.y - e.y) / gd) * step, def.stats.radius, state.blocked);
    return true;
  };
  if (e.state === "idle") {
    const am = aggroMultiplier(state, data, e), c = nearest((x) => def.stats.aggro_radius * x.mult * am);
    if (c) { e.state = "chase"; e.target = c.id; } else march();
  } else if (e.state === "chase") {
    if (!cur || distTo(cur) > def.stats.aggro_radius * 1.5) {
      const c = nearest((x) => def.stats.aggro_radius * x.mult);
      if (!c) { if (!march()) e.state = "idle"; return; }
      e.target = c.id; return;
    }
    const dx = cur.x - e.x, dy = cur.y - e.y, dist = Math.hypot(dx, dy);
    e.facing = Math.atan2(dy, dx);
    if (dist <= atk.range && e.cooldown <= 0) {
      e.state = "windup"; e.timer = atk.windup;
    } else if (dist > atk.range * 0.8) {
      const step = (def.stats.speed / upt) * dt;
      [e.x, e.y] = moveWithCollision(map, e.x, e.y, (dx / dist) * step, (dy / dist) * step, def.stats.radius, state.blocked);
    }
  } else if (e.state === "windup") {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = "chase";
      e.cooldown = Math.max(0, atk.cooldown - atk.windup);
      if (!cur) return;
      const dist = distTo(cur);
      if (e.target === 0) {
        if (dist <= atk.range + data.player.stats.radius && p.dodgeTimer <= 0) {
          hurtPlayer(state, data, atk.damage, atk.type, eff.resist[atk.type] ?? 0);
        }
      } else if (dist <= atk.range + cur.r) {
        const f = state.followers.find((x) => x.uid === e.target);
        if (f) damageFollower(state, data, f, atk.damage, atk.type);
      }
    }
  }
}

export function step(state: GameState, input: InputState, dt: number, data: GameData): void {
  const map = currentMap(data);
  state.events = [];
  state.time += dt;
  const day = timeOfDay(state, data).day;
  if (day !== state.questDay) refreshBoard(state, data, day);
  const p = state.player;

  if (p.hp <= 0) {
    p.deadTimer -= dt;
    if (p.deadTimer <= 0) {
      p.hp = p.maxHp; p.mp = p.maxMp; p.ap = p.maxAp; p.x = map.player_spawn.x; p.y = map.player_spawn.y;
      p.pending = null; p.dodgeTimer = 0; p.buffs = []; state.cooldowns = {};
      spawnEnemies(state, data);
      resetFollowers(state, data);
    }
    return;
  }

  revealAround(state, data, map);
  const ps = data.player.stats;
  p.mp = Math.min(p.maxMp, p.mp + ps.mp_regen * dt);
  p.ap = Math.min(p.maxAp, p.ap + ps.ap_regen * dt);
  for (const id of Object.keys(state.cooldowns)) state.cooldowns[id] = Math.max(0, state.cooldowns[id] - dt);
  for (const b of p.buffs) b.remaining -= dt;
  p.buffs = p.buffs.filter((b) => b.remaining > 0);
  tickPassives(state, data, dt);
  tickNodes(state, data, dt);
  const eff = effectiveStats(state, data);

  if (input.buyUpgrade) buyUpgrade(state, data, input.buyUpgrade);
  stepPlayer(state, input, dt, data, map, eff);
  if (p.hp <= 0) return;
  stepEvents(state, data, dt, map);
  stepFollowers(state, data, dt, map);
  tickStatus(state, data, dt);
  const act = data.balance.world.active_radius;
  for (const e of state.enemies) if (e.state !== "dead" && (e.state !== "idle" || Math.abs(e.x - p.x) <= act && Math.abs(e.y - p.y) <= act)) stepEnemy(state, e, input, dt, data, map, eff);
  state.enemies = state.enemies.filter((e) => e.state !== "dead");
  state.respawn.forEach((t, i) => {
    if (t > 0 && (state.respawn[i] = t - dt) <= 0) spawnOne(state, data, i);
  });
}
