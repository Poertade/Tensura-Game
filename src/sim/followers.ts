import type { GameData, MapDef, NamingKind, UnitDef } from "../data/types.ts";
import { rand } from "./rng.ts";
import { damageEnemy, recomputeMax } from "./step.ts";
import type { Enemy, Follower, GameState, Npc, Stance } from "./types.ts";
import { resistanceMultiplier } from "./numbers.ts";
import { moveWithCollision } from "./world.ts";
import { stepWorker } from "./jobs.ts";

/** Dados de combate de qualquer unidade (inimigo selvagem ou NPC). */
export const unitDef = (data: GameData, id: string): UnitDef => data.enemies[id] ?? data.npcs[id];
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

export function spawnNpcs(state: GameState, data: GameData, map: MapDef): void {
  state.npcs = (map.npcs ?? []).map((n) => {
    const uid = state.nextUid++, nv = data.npcs[n.npc_id].variants?.length ?? 1;
    return { uid, npcId: n.npc_id, x: n.x, y: n.y, facing: 0, agreed: false, variant: uid % nv };
  });
}

/** Asset do sprite da unidade, considerando a variacao visual. */
export const unitAssetId = (def: UnitDef, variant: number): string => (def as { variants?: { asset_id: string }[] }).variants?.[variant]?.asset_id ?? def.asset_id;

export const followerName = (f: Follower, t: (k: string) => string, data: GameData): string =>
  f.name ?? t(f.nameKey ?? unitDef(data, f.defId).name_key);

// ---------- moradia ----------
export const housingCapacity = (state: GameState, data: GameData): number =>
  state.buildings.reduce((n, b) => n + (b.fixed ? 0 : data.buildings[b.buildingId].housing?.capacity ?? 0), 0);
export const housingUsed = (state: GameState): number => state.followers.filter((f) => f.homeUid !== null).length;
export const housingFree = (state: GameState, data: GameData): number => housingCapacity(state, data) - housingUsed(state);

/** Ponto em frente a casa onde o morador fica (uma posicao por vaga). */
export function homePoint(state: GameState, data: GameData, f: Follower): { x: number; y: number } | null {
  const b = state.buildings.find((x) => x.uid === f.homeUid);
  if (!b) return null;
  const def = data.buildings[b.buildingId];
  const slot = state.followers.filter((o) => o.homeUid === b.uid).findIndex((o) => o.uid === f.uid);
  return { x: b.tx + def.footprint.w / 2 - 0.4 + Math.max(0, slot) * 0.8, y: b.ty + def.footprint.h + 0.7 };
}

function assignHome(state: GameState, data: GameData, f: Follower): boolean {
  for (const b of state.buildings) {
    if (b.fixed) continue;
    const cap = data.buildings[b.buildingId].housing?.capacity ?? 0;
    if (cap > state.followers.filter((o) => o.homeUid === b.uid).length) {
      f.homeUid = b.uid; f.stance = "home"; f.focus = null;
      return true;
    }
  }
  return false;
}

// ---------- criacao de subordinados ----------
function makeFollower(state: GameState, data: GameData, defId: string, x: number, y: number, name: string | null, nameKey: string | null, variant = 0): Follower {
  const f: Follower = {
    variant,
    uid: state.nextUid++, defId, name, nameKey, x, y, hp: unitDef(data, defId).stats.hp, facing: 0,
    stance: "follow", anchorX: x, anchorY: y, focus: null, homeUid: null, state: "idle", target: 0, timer: 0, cooldown: 0,
    job: null, jobRecipe: null, carry: {}, work: null,
  };
  state.followers.push(f);
  return f;
}

// ---------- interacao ----------
export type TargetRef = { kind: "enemy" | "npc"; uid: number };
export interface Interactable extends TargetRef { action: "talk" | "name" }

export function enemyTarget(state: GameState, uid: number): Enemy | undefined {
  return state.enemies.find((e) => e.uid === uid && e.state !== "dead");
}

const hpThreshold = (data: GameData, def: UnitDef) => def.tamable?.hp_threshold ?? data.balance.naming.default_hp_threshold;

/** O alvo mais proximo com que se pode interagir: falar com NPC, ou nomear inimigo enfraquecido / NPC que ja aceitou. */
export function interactTarget(state: GameState, data: GameData): Interactable | null {
  const p = state.player, range = data.balance.followers.interact_range;
  let best: Interactable | null = null, bestD = Infinity;
  for (const n of state.npcs) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d > range || d >= bestD) continue;
    best = { kind: "npc", uid: n.uid, action: !data.npcs[n.npcId].named && n.agreed ? "name" : "talk" }; bestD = d;
  }
  for (const e of state.enemies) {
    const def = data.enemies[e.defId];
    if (e.state === "dead" || !def.tamable || e.hp > hpThreshold(data, def) * def.stats.hp) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d <= range && d < bestD) { best = { kind: "enemy", uid: e.uid, action: "name" }; bestD = d; }
  }
  return best;
}

// ---------- nomeacao ----------
export interface NamingOption { kind: NamingKind; cost: number; affordable: boolean; evolvesTo: string | null; lossChance: number }
export interface NamingInfo {
  defId: string; nameKey: string; eligible: boolean; thresholdPct: number; options: NamingOption[]; full: boolean;
}

export function namingInfo(state: GameState, data: GameData, ref: TargetRef): NamingInfo | null {
  const unit = ref.kind === "enemy" ? enemyTarget(state, ref.uid) : state.npcs.find((n) => n.uid === ref.uid);
  if (!unit) return null;
  const defId = ref.kind === "enemy" ? (unit as Enemy).defId : (unit as Npc).npcId, def = unitDef(data, defId);
  const nm = data.balance.naming, p = state.player;
  const eligible = ref.kind === "npc"
    ? !data.npcs[defId].named && (unit as Npc).agreed
    : !!def.tamable && (unit as Enemy).hp <= hpThreshold(data, def) * def.stats.hp;
  const options = (["subdue", "evolve", "endow"] as NamingKind[]).map((kind) => {
    const cost = def.ep_value * nm.cost_multiplier[kind];
    return { kind, cost, affordable: p.mp + p.ap >= cost, evolvesTo: kind === "subdue" ? null : def.evolves_to ?? null, lossChance: nm.permanent_loss_chance[kind] };
  });
  return { defId, nameKey: def.name_key, eligible, thresholdPct: Math.round(hpThreshold(data, def) * 100), options, full: state.followers.length >= data.balance.followers.max };
}

export type NameResult = { ok: true; follower: Follower; lost: { stat: "mp" | "ap"; fraction: number } | null } | { ok: false; reason: "gone" | "not_eligible" | "full" | "no_mana" | "need_name" };

/** Paga o custo (magicula primeiro, depois aura), sorteia a perda permanente e cria o subordinado. */
export function nameTarget(state: GameState, data: GameData, ref: TargetRef, kind: NamingKind, name: string): NameResult {
  const info = namingInfo(state, data, ref);
  if (!info) return { ok: false, reason: "gone" };
  if (!info.eligible) return { ok: false, reason: "not_eligible" };
  if (info.full) return { ok: false, reason: "full" };
  const clean = name.trim().slice(0, 24);
  if (!clean) return { ok: false, reason: "need_name" };
  const opt = info.options.find((o) => o.kind === kind)!;
  if (!opt.affordable) return { ok: false, reason: "no_mana" };

  const p = state.player;
  const fromMp = Math.min(p.mp, opt.cost);
  p.mp -= fromMp; p.ap -= opt.cost - fromMp;

  let lost: { stat: "mp" | "ap"; fraction: number } | null = null;
  const seed = Math.floor(state.time * 1000);
  if (rand(state.nextUid, seed, 11) < opt.lossChance) {
    const stat = rand(state.nextUid, seed, 12) < 0.5 ? "mp" : "ap";
    const fraction = Math.min(0.9 - state.permLoss[stat], data.balance.naming.permanent_loss_fraction);
    if (fraction > 0) {
      state.permLoss[stat] += fraction;
      lost = { stat, fraction };
      state.events.push({ type: "perm_loss", x: p.x, y: p.y, stat, fraction });
    }
  }
  recomputeMax(state, data);

  let x: number, y: number, variant = 0;
  if (ref.kind === "enemy") {
    const e = enemyTarget(state, ref.uid)!;
    [x, y] = [e.x, e.y];
    // sai do mundo como inimigo; o ponto de nascimento repovoa depois
    state.enemies = state.enemies.filter((o) => o !== e);
    if (e.spawnIndex >= 0) state.respawn[e.spawnIndex] = currentRespawn(data, e.spawnIndex);
  } else {
    const n = state.npcs.find((o) => o.uid === ref.uid)!;
    [x, y] = [n.x, n.y]; variant = n.variant;
    state.npcs = state.npcs.filter((o) => o !== n);
  }
  const follower = makeFollower(state, data, opt.evolvesTo ?? info.defId, x, y, clean, null, variant);
  return { ok: true, follower, lost };
}

function currentRespawn(data: GameData, index: number): number {
  return data.maps[data.balance.start_map].spawns[index].respawn_seconds;
}

/** NPC ja nomeado (ex.: viajante) passa a morar na vila: exige vaga livre. */
export function joinVillage(state: GameState, data: GameData, npcUid: number): Follower | null {
  const n = state.npcs.find((o) => o.uid === npcUid);
  if (!n || state.followers.length >= data.balance.followers.max || housingFree(state, data) < 1) return null;
  state.npcs = state.npcs.filter((o) => o !== n);
  const f = makeFollower(state, data, n.npcId, n.x, n.y, null, data.npcs[n.npcId].name_key, n.variant);
  assignHome(state, data, f);
  return f;
}

// ---------- ordens (estilo RTS) ----------
const pick = (state: GameState, ids: number[] | null) => state.followers.filter((f) => !ids || ids.includes(f.uid));

export function setStance(state: GameState, data: GameData, ids: number[] | null, stance: Stance): void {
  for (const f of pick(state, ids)) {
    if (stance === "home") { if (!assignHome(state, data, f)) continue; }
    else { f.homeUid = null; f.stance = stance; f.focus = null; if (stance === "hold") { f.anchorX = f.x; f.anchorY = f.y; } }
  }
}

/** follow -> hold -> home (se houver vaga) -> follow; usa a postura do primeiro selecionado. */
export function cycleStance(state: GameState, data: GameData, ids: number[] | null): Stance | null {
  const group = pick(state, ids);
  if (!group.length) return null;
  const order: Stance[] = ["follow", "hold", "home"];
  let next = order[(order.indexOf(group[0].stance) + 1) % order.length];
  if (next === "home" && housingFree(state, data) + group.filter((f) => f.homeUid !== null).length < 1) next = "follow";
  setStance(state, data, ids, next);
  return next;
}

/** Mover = manter posicao no ponto (espalha em anel para nao empilhar). */
export function orderMove(state: GameState, ids: number[] | null, x: number, y: number): void {
  const group = pick(state, ids);
  group.forEach((f, i) => {
    const a = (i / Math.max(1, group.length)) * Math.PI * 2, r = group.length > 1 ? 0.7 : 0;
    f.stance = "hold"; f.homeUid = null; f.focus = null; f.anchorX = x + Math.cos(a) * r; f.anchorY = y + Math.sin(a) * r;
  });
}

export function orderFocus(state: GameState, ids: number[] | null, enemyUid: number): void {
  for (const f of pick(state, ids)) { f.focus = enemyUid; if (f.stance === "home") { f.homeUid = null; f.stance = "follow"; } }
}

/** G: inimigo perto do cursor = foco; senao, mover ate o ponto. */
export function command(state: GameState, data: GameData, ids: number[] | null, x: number, y: number): "focus" | "move" | null {
  if (!pick(state, ids).length) return null;
  let best: Enemy | null = null, bestD = data.balance.followers.focus_range;
  for (const e of state.enemies) {
    const d = dist(e.x, e.y, x, y);
    if (e.state !== "dead" && d <= bestD) { best = e; bestD = d; }
  }
  if (best) { orderFocus(state, ids, best.uid); return "focus"; }
  orderMove(state, ids, x, y);
  return "move";
}

/** Subordinado mais proximo do ponto (para selecionar com o mouse). */
export function followerNear(state: GameState, data: GameData, x: number, y: number): Follower | null {
  let best: Follower | null = null, bestD = data.balance.followers.select_range;
  for (const f of state.followers) {
    const d = dist(f.x, f.y, x, y);
    if (d <= bestD) { best = f; bestD = d; }
  }
  return best;
}

// ---------- evolucao por EP ----------
export function evolveInfo(state: GameState, data: GameData, f: Follower): { to: string; cost: number; ok: boolean } | null {
  const def = unitDef(data, f.defId);
  if (!def.evolves_to) return null;
  const cost = def.evolve_ep_cost ?? 0;
  return { to: def.evolves_to, cost, ok: state.ep.gte(cost) && f.state !== "down" };
}

export function evolveFollower(state: GameState, data: GameData, uid: number): boolean {
  const f = state.followers.find((x) => x.uid === uid);
  const info = f && evolveInfo(state, data, f);
  if (!f || !info || !info.ok) return false;
  state.ep = state.ep.sub(info.cost);
  f.defId = info.to; f.hp = unitDef(data, info.to).stats.hp;
  return true;
}

// ---------- combate e movimento ----------
export function damageFollower(state: GameState, data: GameData, f: Follower, amount: number, type: string): void {
  const def = unitDef(data, f.defId);
  const dmg = amount * resistanceMultiplier(def.resistance_points?.[type] ?? 0, 0, data.balance);
  f.hp -= dmg;
  state.events.push({ type: "hit", x: f.x, y: f.y, amount: dmg, target: "player" });
  if (f.hp <= 0) {
    f.hp = 0; f.state = "down"; f.timer = data.balance.followers.revive_seconds; f.focus = null;
    state.events.push({ type: "follower_down", x: f.x, y: f.y });
  }
}

/** Depois que o jogador morre e renasce, os subordinados voltam inteiros ao lado dele. */
export function resetFollowers(state: GameState, data: GameData): void {
  for (const f of state.followers) {
    f.hp = unitDef(data, f.defId).stats.hp; f.state = "idle"; f.cooldown = 0; f.focus = null; f.work = null;
    f.x = state.player.x; f.y = state.player.y;
  }
}

export function stepFollowers(state: GameState, data: GameData, dt: number, map: MapDef): void {
  const F = data.balance.followers, p = state.player, upt = data.balance.units_per_tile;
  for (const f of state.followers) {
    const def = unitDef(data, f.defId), atk = def.attacks[0];
    f.cooldown = Math.max(0, f.cooldown - dt);

    if (f.state === "down") {
      f.timer -= dt;
      if (f.timer <= 0) {
        f.hp = def.stats.hp * F.revive_hp_fraction; f.state = "idle"; f.x = p.x; f.y = p.y;
        state.events.push({ type: "follower_back", x: f.x, y: f.y });
      }
      continue;
    }
    if (f.homeUid !== null && !state.buildings.some((b) => b.uid === f.homeUid)) { f.homeUid = null; f.stance = "follow"; }
    if (f.job && stepWorker(state, data, f, dt, map)) continue;
    const home = f.stance === "home" ? homePoint(state, data, f) : null;

    // ponto de referencia da postura e raio de engajamento
    const ax = f.stance === "follow" ? p.x : home ? home.x : f.anchorX;
    const ay = f.stance === "follow" ? p.y : home ? home.y : f.anchorY;
    const radius = f.stance === "follow" ? F.engage_radius : F.hold_radius;

    if (f.stance === "follow" && dist(f.x, f.y, p.x, p.y) > F.leash) { f.x = p.x; f.y = p.y; f.state = "idle"; }

    if (f.state === "windup") {
      f.timer -= dt;
      if (f.timer <= 0) {
        f.state = "idle"; f.cooldown = Math.max(0, atk.cooldown - atk.windup);
        const e = enemyTarget(state, f.target);
        if (e && dist(f.x, f.y, e.x, e.y) <= atk.range + data.enemies[e.defId].stats.radius) damageEnemy(state, data, e, atk.damage, atk.type);
      }
      continue;
    }

    // alvo: foco do jogador, senao o inimigo mais proximo do ponto de referencia
    let tgt: Enemy | undefined;
    if (f.focus !== null) {
      tgt = enemyTarget(state, f.focus);
      if (!tgt || dist(tgt.x, tgt.y, p.x, p.y) > F.leash) { f.focus = null; tgt = undefined; }
    }
    if (!tgt) {
      let bestD = radius;
      for (const e of state.enemies) {
        const d = dist(e.x, e.y, ax, ay);
        if (e.state !== "dead" && d <= bestD) { tgt = e; bestD = d; }
      }
    }

    const speed = (def.stats.speed / upt) * dt, r = def.stats.radius;
    const goto = (tx: number, ty: number, mult = 1) => {
      const d = dist(f.x, f.y, tx, ty);
      if (d < 0.05) return;
      const s = Math.min(d, speed * mult);
      f.facing = Math.atan2(ty - f.y, tx - f.x);
      [f.x, f.y] = moveWithCollision(map, f.x, f.y, ((tx - f.x) / d) * s, ((ty - f.y) / d) * s, r, state.blocked);
    };

    if (tgt) {
      f.state = "chase"; f.facing = Math.atan2(tgt.y - f.y, tgt.x - f.x);
      const d = dist(f.x, f.y, tgt.x, tgt.y);
      if (d <= atk.range && f.cooldown <= 0) { f.state = "windup"; f.timer = atk.windup; f.target = tgt.uid; }
      else if (d > atk.range * 0.8) goto(tgt.x, tgt.y);
      continue;
    }

    f.state = "idle";
    const missing = def.stats.hp - f.hp;
    if (missing > 0) f.hp = Math.min(def.stats.hp, f.hp + F.regen_fraction * def.stats.hp * (home ? F.home_regen_multiplier : 1) * dt);
    if (f.stance === "follow") {
      const d = dist(f.x, f.y, p.x, p.y);
      if (d > F.follow_distance) goto(p.x, p.y, d > F.follow_distance + 2 ? 1.6 : 1);
    } else if (f.stance === "home" && home) goto(home.x, home.y);
    else goto(f.anchorX, f.anchorY);
  }
}
