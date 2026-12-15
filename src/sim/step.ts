import Decimal from "break_infinity.js";
import type { GameData, MapDef } from "../data/types.ts";
import { curveAt, resistanceMultiplier } from "./numbers.ts";
import type { Enemy, GameState, InputState } from "./types.ts";
import { moveWithCollision } from "./world.ts";

export const EMPTY_INPUT: InputState = {
  moveX: 0, moveY: 0, aimX: 0, aimY: 0, run: false, sneak: false, light: false, heavy: false,
  dodgePressed: false, buyHpPressed: false,
};

const currentMap = (data: GameData): MapDef => data.maps[data.balance.start_map];

export function maxHpFor(data: GameData, levels: Record<string, number>): number {
  let hp = data.player.stats.hp;
  for (const u of data.upgrades) if (u.stat === "hp") hp += curveAt(u.gain, levels[u.id] ?? 0).toNumber();
  return hp;
}

function spawnEnemies(state: GameState, data: GameData): void {
  const map = currentMap(data);
  state.enemies = [];
  state.respawn = map.spawns.map(() => 0);
  map.spawns.forEach((_, i) => spawnOne(state, data, i));
}

function spawnOne(state: GameState, data: GameData, index: number): void {
  const s = currentMap(data).spawns[index];
  const def = data.enemies[s.enemy_id];
  state.enemies.push({
    uid: state.nextUid++, defId: def.id, spawnIndex: index, x: s.x, y: s.y, hp: def.stats.hp,
    state: "idle", timer: 0, cooldown: 0, facing: 0,
  });
  state.respawn[index] = 0;
}

export function createState(data: GameData): GameState {
  const map = currentMap(data);
  const levels = Object.fromEntries(data.upgrades.map((u) => [u.id, 0]));
  const maxHp = maxHpFor(data, levels);
  const state: GameState = {
    time: 0, nextUid: 1,
    player: {
      x: map.player_spawn.x, y: map.player_spawn.y, facing: 0, hp: maxHp, maxHp,
      dodgeTimer: 0, dodgeCooldown: 0, dodgeDx: 0, dodgeDy: 0, attackCooldown: 0, pending: null, deadTimer: 0,
    },
    enemies: [], respawn: [], ep: new Decimal(0), levels, events: [],
  };
  spawnEnemies(state, data);
  return state;
}

/** Custo do proximo nivel e ganho que ele traz. */
export function upgradeInfo(state: GameState, data: GameData, id: string) {
  const u = data.upgrades.find((x) => x.id === id)!;
  const level = state.levels[id] ?? 0;
  return { def: u, level, cost: curveAt(u.cost, level), gain: curveAt(u.gain, level + 1).sub(curveAt(u.gain, level)).toNumber() };
}

export function buyUpgrade(state: GameState, data: GameData, id: string): boolean {
  const info = upgradeInfo(state, data, id);
  if (state.ep.lt(info.cost)) return false;
  state.ep = state.ep.sub(info.cost);
  state.levels[id] = info.level + 1;
  state.player.maxHp = maxHpFor(data, state.levels);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + info.gain);
  return true;
}

const angleDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function killEnemy(state: GameState, data: GameData, e: Enemy): void {
  e.state = "dead";
  const def = data.enemies[e.defId];
  const ep = new Decimal(def.ep_value).mul(data.balance.ep_kill_fraction);
  state.ep = state.ep.add(ep);
  state.respawn[e.spawnIndex] = currentMap(data).spawns[e.spawnIndex].respawn_seconds;
  state.events.push({ type: "kill", x: e.x, y: e.y, ep });
}

function resolvePlayerAttack(state: GameState, data: GameData): void {
  const p = state.player, pend = p.pending!;
  const atk = data.player.attacks[pend.kind];
  state.events.push({ type: "swing", x: p.x, y: p.y, angle: pend.angle, range: atk.range, arc: atk.arc_degrees, kind: pend.kind });
  for (const e of state.enemies) {
    if (e.state === "dead") continue;
    const def = data.enemies[e.defId];
    const dx = e.x - p.x, dy = e.y - p.y, dist = Math.hypot(dx, dy);
    if (dist > atk.range + def.stats.radius) continue;
    const inArc = dist < def.stats.radius || angleDiff(Math.atan2(dy, dx), pend.angle) <= (atk.arc_degrees * Math.PI) / 360;
    if (!inArc) continue;
    const dmg = atk.damage * resistanceMultiplier(def.resistance_points?.[atk.type] ?? 0, 0, data.balance);
    e.hp -= dmg;
    state.events.push({ type: "hit", x: e.x, y: e.y, amount: dmg, target: "enemy" });
    if (e.hp <= 0) killEnemy(state, data, e);
  }
  p.pending = null;
}

function stepPlayer(state: GameState, input: InputState, dt: number, data: GameData, map: MapDef): void {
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
    [p.x, p.y] = moveWithCollision(map, p.x, p.y, p.dodgeDx * step, p.dodgeDy * step, ps.radius);
    p.dodgeTimer -= dt;
  } else if (len > 0) {
    const mult = input.sneak ? ps.sneak_multiplier : input.run ? ps.run_multiplier : 1;
    const step = (ps.speed / upt) * mult * dt;
    [p.x, p.y] = moveWithCollision(map, p.x, p.y, wx * step, wy * step, ps.radius);
  }

  if (p.dodgeTimer <= 0 && p.pending === null && p.attackCooldown <= 0 && (input.light || input.heavy)) {
    const kind = input.heavy ? "heavy" : "light";
    const atk = data.player.attacks[kind];
    p.pending = { kind, timer: atk.windup, angle: p.facing };
    p.attackCooldown = atk.cooldown;
  }
  if (p.pending) {
    p.pending.timer -= dt;
    if (p.pending.timer <= 0) resolvePlayerAttack(state, data);
  }
}

function stepEnemy(state: GameState, e: Enemy, input: InputState, dt: number, data: GameData, map: MapDef): void {
  const p = state.player, def = data.enemies[e.defId], atk = def.attacks[0], upt = data.balance.units_per_tile;
  e.cooldown = Math.max(0, e.cooldown - dt);
  const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
  const aggro = def.stats.aggro_radius * (input.sneak ? data.player.stats.sneak_aggro_multiplier : 1);

  if (e.state === "idle") {
    if (dist <= aggro) e.state = "chase";
  } else if (e.state === "chase") {
    if (dist > def.stats.aggro_radius * 1.5) { e.state = "idle"; return; }
    e.facing = Math.atan2(dy, dx);
    if (dist <= atk.range && e.cooldown <= 0) {
      e.state = "windup"; e.timer = atk.windup;
    } else if (dist > atk.range * 0.8) {
      const step = (def.stats.speed / upt) * dt;
      [e.x, e.y] = moveWithCollision(map, e.x, e.y, (dx / dist) * step, (dy / dist) * step, def.stats.radius);
    }
  } else if (e.state === "windup") {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = "chase";
      e.cooldown = Math.max(0, atk.cooldown - atk.windup);
      if (dist <= atk.range + data.player.stats.radius && p.dodgeTimer <= 0) {
        const dmg = atk.damage * resistanceMultiplier(data.player.resistance_points?.[atk.type] ?? 0, 0, data.balance);
        p.hp -= dmg;
        state.events.push({ type: "hit", x: p.x, y: p.y, amount: dmg, target: "player" });
        if (p.hp <= 0) {
          p.hp = 0; p.deadTimer = data.balance.player_respawn_seconds;
          state.events.push({ type: "player_died" });
        }
      }
    }
  }
}

export function step(state: GameState, input: InputState, dt: number, data: GameData): void {
  const map = currentMap(data);
  state.events = [];
  state.time += dt;
  const p = state.player;

  if (p.hp <= 0) {
    p.deadTimer -= dt;
    if (p.deadTimer <= 0) {
      p.hp = p.maxHp; p.x = map.player_spawn.x; p.y = map.player_spawn.y;
      p.pending = null; p.dodgeTimer = 0;
      spawnEnemies(state, data);
    }
    return;
  }

  if (input.buyHpPressed) buyUpgrade(state, data, "hp");
  stepPlayer(state, input, dt, data, map);
  if (p.hp <= 0) return;
  for (const e of state.enemies) if (e.state !== "dead") stepEnemy(state, e, input, dt, data, map);
  state.enemies = state.enemies.filter((e) => e.state !== "dead");
  state.respawn.forEach((t, i) => {
    if (t > 0 && (state.respawn[i] = t - dt) <= 0) spawnOne(state, data, i);
  });
}
