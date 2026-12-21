import type { BossDef, BossPhase, EnemyAttack, EnemyDef, GameData, MapDef } from "../data/types.ts";
import { hurtPlayer } from "./combat.ts";
import { damageFollower, unitDef } from "./followers.ts";
import { rand } from "./rng.ts";
import { changeRep } from "./reputation.ts";
import type { Enemy, GameState, Telegraph } from "./types.ts";
import { moveWithCollision } from "./world.ts";

const angleDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const GAP = 0.7; // pausa minima entre dois golpes do chefe

export const isBoss = (data: GameData, e: Enemy): boolean => !!data.enemies[e.defId].boss;

function phaseIndex(boss: BossDef, frac: number): number {
  let idx = 0;
  boss.phases.forEach((ph, i) => { if (frac <= ph.hp_below) idx = i; });
  return idx;
}

/** Chefe em combate (nao ocioso, nao voltando ao covil): usado pela barra de vida. */
export function engagedBoss(state: GameState, data: GameData): Enemy | null {
  let best: Enemy | null = null, bestD = Infinity;
  for (const e of state.enemies) {
    if (e.state === "dead" || e.state === "idle" || !e.boss || e.boss.returning) continue;
    const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
    if (d < bestD && d <= data.balance.world.active_radius) { best = e; bestD = d; }
  }
  return best;
}

export function bossPhase(data: GameData, e: Enemy): BossPhase {
  return data.enemies[e.defId].boss!.phases[e.boss?.phase ?? 0];
}

function summon(state: GameState, data: GameData, e: Enemy, ph: BossPhase, map: MapDef): void {
  const s = ph.summon;
  if (!s) return;
  const def = data.enemies[s.enemy_id];
  const alive = state.enemies.filter((m) => m.summonedBy === e.uid && m.state !== "dead").length;
  for (let i = 0; i < s.count && alive + i < s.max_alive; i++) {
    const a = rand(e.uid, Math.floor(state.time * 10) + i, 41) * Math.PI * 2, d = 2.2 + rand(e.uid, i, 42) * 1.5;
    let x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
    [x, y] = moveWithCollision(map, e.x, e.y, x - e.x, y - e.y, def.stats.radius, state.blocked);
    state.enemies.push({ uid: state.nextUid++, defId: def.id, spawnIndex: -1, x, y, hp: def.stats.hp, state: "chase", timer: 0, cooldown: 0, facing: 0, target: 0, summonedBy: e.uid });
  }
}

function startAttack(state: GameState, e: Enemy, atk: EnemyAttack, tx: number, ty: number): void {
  const b = e.boss!, shape = atk.shape === "ground" ? "ground" : atk.shape === "cone" ? "cone" : "circle";
  const aim = Math.atan2(ty - e.y, tx - e.x);
  const tele: Telegraph = {
    shape, x: shape === "ground" ? tx : e.x, y: shape === "ground" ? ty : e.y, angle: aim,
    radius: atk.radius ?? atk.range, arc: shape === "cone" ? atk.arc_degrees ?? 90 : 360, total: atk.windup, timer: atk.windup,
  };
  e.facing = aim; e.state = "windup"; e.timer = atk.windup; b.tele = tele; b.attackId = atk.id;
}

function inTele(tele: Telegraph, x: number, y: number, r: number): boolean {
  const d = Math.hypot(x - tele.x, y - tele.y);
  if (d > tele.radius + r) return false;
  return tele.arc >= 360 || d < r || angleDiff(Math.atan2(y - tele.y, x - tele.x), tele.angle) <= (tele.arc * Math.PI) / 360;
}

/** Fim do aviso: o golpe acerta quem estiver na area travada (a esquiva do jogador evita). */
function resolveAttack(state: GameState, data: GameData, e: Enemy, atk: EnemyAttack, eff: { resist: Record<string, number> }): void {
  const tele = e.boss!.tele!, p = state.player;
  if (p.hp > 0 && p.dodgeTimer <= 0 && inTele(tele, p.x, p.y, data.player.stats.radius)) hurtPlayer(state, data, atk.damage, atk.type, eff.resist[atk.type] ?? 0);
  for (const f of state.followers) if (f.state !== "down" && inTele(tele, f.x, f.y, unitDef(data, f.defId).stats.radius)) damageFollower(state, data, f, atk.damage, atk.type);
  state.events.push({ type: "swing", x: tele.x, y: tele.y, angle: tele.angle, range: tele.radius, arc: tele.arc, kind: "heavy" });
}

function stepReturn(state: GameState, e: Enemy, def: EnemyDef, dt: number, data: GameData, map: MapDef): void {
  const b = e.boss!, home = map.spawns[e.spawnIndex] ?? { x: e.x, y: e.y };
  const dx = home.x - e.x, dy = home.y - e.y, d = Math.hypot(dx, dy);
  e.hp = Math.min(def.stats.hp, e.hp + def.stats.hp * (def.boss!.regen_fraction ?? 0.1) * dt);
  if (d < 0.6) {
    e.hp = def.stats.hp; e.state = "idle"; e.target = 0; b.returning = false; b.phase = 0; b.tele = null; b.attackId = null; b.cds = {}; b.summonTimer = 0;
    return;
  }
  const step = (def.stats.speed / data.balance.units_per_tile) * 1.5 * dt;
  [e.x, e.y] = moveWithCollision(map, e.x, e.y, (dx / d) * step, (dy / d) * step, def.stats.radius, state.blocked);
  e.facing = Math.atan2(dy, dx);
}

/** Um quadro do chefe: ocioso -> combate por fases -> volta ao covil se perder o alvo ou passar da coleira. */
export function stepBoss(state: GameState, e: Enemy, dt: number, data: GameData, map: MapDef, sneak: boolean, eff: { resist: Record<string, number> }): void {
  const def = data.enemies[e.defId], boss = def.boss!, upt = data.balance.units_per_tile, p = state.player;
  const b = e.boss ??= { phase: 0, attackId: null, tele: null, cds: {}, summonTimer: 0, returning: false };
  e.cooldown = Math.max(0, e.cooldown - dt);
  for (const k of Object.keys(b.cds)) b.cds[k] = Math.max(0, b.cds[k] - dt);
  if (b.returning) { stepReturn(state, e, def, dt, data, map); return; }

  const cands: { id: number; x: number; y: number; r: number; mult: number }[] = [];
  if (p.hp > 0) cands.push({ id: 0, x: p.x, y: p.y, r: data.player.stats.radius, mult: sneak ? data.player.stats.sneak_aggro_multiplier : 1 });
  for (const f of state.followers) if (f.state !== "down") cands.push({ id: f.uid, x: f.x, y: f.y, r: unitDef(data, f.defId).stats.radius, mult: 1 });
  const distTo = (c: { x: number; y: number }) => Math.hypot(c.x - e.x, c.y - e.y);
  const nearest = (limit: (m: number) => number) => {
    let best: (typeof cands)[number] | undefined, bd = Infinity;
    for (const c of cands) { const d = distTo(c); if (d <= limit(c.mult) && d < bd) { best = c; bd = d; } }
    return best;
  };

  if (e.state === "idle") {
    const c = nearest((m) => def.stats.aggro_radius * m);
    if (c) { e.state = "chase"; e.target = c.id; b.phase = phaseIndex(boss, e.hp / def.stats.hp); b.summonTimer = 2; }
    return;
  }

  // coleira: longe demais do covil, ou ninguem por perto -> desiste, cura e limpa os lacaios
  const home = map.spawns[e.spawnIndex] ?? { x: e.x, y: e.y };
  const far = Math.hypot(e.x - home.x, e.y - home.y) > (boss.leash ?? 26);
  if (e.state !== "windup" && (far || !nearest(() => def.stats.aggro_radius * 2.2))) {
    b.returning = true; b.tele = null; b.attackId = null; e.state = "chase";
    for (const m of state.enemies) if (m.summonedBy === e.uid) m.state = "dead";
    return;
  }

  // fases
  const np = phaseIndex(boss, e.hp / def.stats.hp);
  if (np > b.phase && e.state !== "windup") {
    b.phase = np; b.summonTimer = 0.5; e.cooldown = 1.0;
    state.events.push({ type: "boss_phase", x: e.x, y: e.y, bossId: e.defId, phase: np });
  }
  const ph = boss.phases[b.phase];
  if (ph.summon && e.state !== "windup" && (b.summonTimer -= dt) <= 0) { summon(state, data, e, ph, map); b.summonTimer = ph.summon.interval_seconds; }

  if (e.state === "windup") {
    e.timer -= dt;
    if (b.tele) b.tele.timer = Math.max(0, e.timer);
    if (e.timer <= 0) {
      const atk = def.attacks.find((a) => a.id === b.attackId);
      if (atk) { resolveAttack(state, data, e, atk, eff); b.cds[atk.id] = atk.cooldown; }
      e.state = "chase"; e.cooldown = GAP; b.tele = null; b.attackId = null;
    }
    return;
  }

  // alvo: o atual se ainda valido, senao o mais proximo
  let cur = cands.find((c) => c.id === e.target);
  if (!cur) { cur = nearest(() => def.stats.aggro_radius * 2.2); if (!cur) return; e.target = cur.id; }
  const dx = cur.x - e.x, dy = cur.y - e.y, dist = Math.hypot(dx, dy);
  e.facing = Math.atan2(dy, dx);
  const attacks = ph.attack_ids.map((id) => def.attacks.find((a) => a.id === id)!).filter(Boolean);
  if (e.cooldown <= 0) {
    const ready = attacks.filter((a) => (b.cds[a.id] ?? 0) <= 0 && dist <= a.range + cur!.r);
    if (ready.length) {
      const atk = ready[Math.floor(rand(e.uid, Math.floor(state.time * 10), 43) * ready.length)];
      startAttack(state, e, atk, cur.x, cur.y);
      return;
    }
  }
  const stopAt = Math.min(...attacks.map((a) => a.range)) * 0.7;
  if (dist > stopAt) {
    const step = (def.stats.speed * (ph.speed_mult ?? 1) / upt) * dt;
    [e.x, e.y] = moveWithCollision(map, e.x, e.y, (dx / dist) * step, (dy / dist) * step, def.stats.radius, state.blocked);
  }
}

/** Morte do chefe: lacaios somem e as recompensas (itens e reputacao) vao ao jogador. */
export function onBossKilled(state: GameState, data: GameData, e: Enemy): void {
  const boss = data.enemies[e.defId].boss;
  if (!boss) return;
  for (const m of state.enemies) if (m.summonedBy === e.uid) m.state = "dead";
  if (!state.bossesKilled.includes(e.defId)) state.bossesKilled.push(e.defId);
  for (const it of boss.rewards?.items ?? []) {
    const n = it.min + Math.floor(rand(e.uid, it.item_id.length, 44) * (it.max - it.min + 1));
    state.inventory[it.item_id] = (state.inventory[it.item_id] ?? 0) + n;
    state.events.push({ type: "gather", x: e.x, y: e.y, itemId: it.item_id, count: n });
  }
  for (const r of boss.rewards?.reputation ?? []) changeRep(state, data, r.faction_id, r.amount, e);
  state.events.push({ type: "boss_down", x: e.x, y: e.y, bossId: e.defId });
}
