import type { GameData, JobDef, MapDef } from "../data/types.ts";
import { homePoint, unitDef } from "./followers.ts";
import { breakNode } from "./village.ts";
import type { Building, Follower, GameState, WorkState } from "./types.ts";
import { findPath } from "./path.ts";
import { timeOfDay } from "./time.ts";
import { moveWithCollision } from "./world.ts";

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

// ---------- deposito da vila ----------
export const isChest = (data: GameData, b: Building): boolean => !!data.buildings[b.buildingId].storage;
export const chests = (s: GameState, data: GameData): Building[] => s.buildings.filter((b) => isChest(data, b));
const centerOf = (data: GameData, b: Building) => {
  const { w, h } = data.buildings[b.buildingId].footprint;
  return { x: b.tx + w / 2, y: b.ty + h / 2, half: Math.max(w, h) / 2 };
};
function nearestBuilding(s: GameState, data: GameData, x: number, y: number, pred: (b: Building) => boolean, avoid: number[] = []): Building | null {
  let best: Building | null = null, bd = Infinity;
  for (const b of s.buildings) {
    if (!pred(b) || avoid.includes(b.uid)) continue;
    const c = centerOf(data, b), d = dist(x, y, c.x, c.y);
    if (d < bd) { best = b; bd = d; }
  }
  return best;
}
/** Bau ao alcance do jogador (para abrir o deposito), ou null. */
export function chestNearPlayer(s: GameState, data: GameData): Building | null {
  const p = s.player, range = data.balance.jobs.player_range;
  const b = nearestBuilding(s, data, p.x, p.y, (x) => isChest(data, x));
  if (!b) return null;
  const c = centerOf(data, b);
  return dist(p.x, p.y, c.x, c.y) <= range + c.half ? b : null;
}
export const storedCount = (s: GameState, id: string): number => s.storage[id] ?? 0;
export function storageAdd(s: GameState, id: string, n: number): void { s.storage[id] = storedCount(s, id) + n; }
export function storageHas(s: GameState, stacks: { item_id: string; count: number }[]): boolean { return stacks.every((x) => storedCount(s, x.item_id) >= x.count); }
export function storageTake(s: GameState, stacks: { item_id: string; count: number }[]): void {
  for (const x of stacks) { const left = storedCount(s, x.item_id) - x.count; if (left > 0) s.storage[x.item_id] = left; else delete s.storage[x.item_id]; }
}
/** Move itens entre o inventario do jogador e o deposito; devolve quanto foi movido. */
export function transferStorage(s: GameState, itemId: string, count: number, dir: "in" | "out"): number {
  const from = dir === "in" ? s.inventory : s.storage, to = dir === "in" ? s.storage : s.inventory;
  const n = Math.min(count, from[itemId] ?? 0);
  if (n <= 0) return 0;
  const left = from[itemId] - n;
  if (left > 0) from[itemId] = left; else delete from[itemId];
  to[itemId] = (to[itemId] ?? 0) + n;
  return n;
}

// ---------- atribuicao ----------
export const jobDef = (data: GameData, f: Follower): JobDef | null => (f.job ? data.jobs[f.job] ?? null : null);

/** Atribui (ou remove, jobId null) o trabalho; exige moradia. Trabalhador fica na postura "em casa". */
export function setJob(s: GameState, data: GameData, uid: number, jobId: string | null, recipeId: string | null = null): boolean {
  const f = s.followers.find((x) => x.uid === uid);
  if (!f) return false;
  if (jobId !== null && (!data.jobs[jobId] || f.homeUid === null)) return false;
  for (const [id, n] of Object.entries(f.carry)) storageAdd(s, id, n); // nao perde o que carrega
  f.carry = {}; f.work = null; f.job = jobId;
  const def = jobId ? data.jobs[jobId] : null;
  f.jobRecipe = def?.kind === "craft" ? (recipeId && def.recipe_ids!.includes(recipeId) ? recipeId : def.recipe_ids![0]) : null;
  if (def && def.kind !== "heal") f.stance = "home";
  return true;
}
export function setJobRecipe(s: GameState, data: GameData, uid: number, recipeId: string): void {
  const f = s.followers.find((x) => x.uid === uid), def = f && jobDef(data, f);
  if (f && def?.kind === "craft" && def.recipe_ids!.includes(recipeId)) { f.jobRecipe = recipeId; f.work = null; }
}

// ---------- maquina de trabalho ----------
/** Controla o subordinado neste quadro? true = ja agiu (pula o comportamento normal de postura/combate). */
export function stepWorker(s: GameState, data: GameData, f: Follower, dt: number, map: MapDef): boolean {
  const job = data.jobs[f.job!];
  if (!job) { f.job = null; f.work = null; return false; }
  const home = f.homeUid === null ? undefined : s.buildings.find((b) => b.uid === f.homeUid);
  if (!home) { f.work = null; return false; }
  const w: WorkState = f.work ??= { phase: "idle", target: 0, timer: 0, stuck: 0, avoid: [], status: "ok" };

  if (job.kind === "heal") { heal(s, data, f, job, dt); w.status = "ok"; return false; }

  if (timeOfDay(s, data).isNight) { // noite: o morador recolhe (volta ao comportamento de postura, "em casa")
    if (w.phase === "crafting" && w.recipe) for (const i of data.recipes[w.recipe].inputs) storageAdd(s, i.item_id, i.count);
    w.phase = "idle"; w.target = 0; w.status = "night";
    return false;
  }
  if (s.enemies.some((e) => e.state !== "dead" && dist(e.x, e.y, f.x, f.y) <= data.balance.jobs.danger_radius)) {
    if (w.phase === "crafting" && w.recipe) for (const i of data.recipes[w.recipe].inputs) storageAdd(s, i.item_id, i.count); // devolve o material
    w.phase = "idle"; w.target = 0; w.status = "danger";
    return false;
  }
  w.status = "ok";

  const def = unitDef(data, f.defId), speed = (def.stats.speed / data.balance.units_per_tile) * dt;
  const margin = data.balance.jobs.arrive_margin;
  /** Anda ate (x,y) por A* em tiles; true ao chegar a "reach". Sem caminho ou travado: abandona o alvo. */
  const approach = (x: number, y: number, reach: number): boolean => {
    const d = dist(f.x, f.y, x, y);
    if (d <= reach) { w.stuck = 0; w.path = undefined; return true; }
    const abandon = () => { if (w.target) w.avoid.push(w.target); w.stuck = 0; w.path = undefined; w.pathKey = undefined; w.phase = "idle"; w.target = 0; };
    const key = `${w.target}:${w.phase}`;
    if (w.target && (w.pathKey !== key || (w.stuck > 1 && w.stuck - dt <= 1))) { // novo alvo, ou travou: recalcula
      const path = findPath(map, s.blocked, f.x, f.y, x, y, reach);
      w.pathKey = key;
      if (!path) { abandon(); return false; }
      w.path = path;
    }
    let tx = x, ty = y, last = true;
    if (w.path?.length) {
      while (w.path.length > 1 && dist(f.x, f.y, w.path[0].x, w.path[0].y) < 0.35) w.path.shift();
      tx = w.path[0].x; ty = w.path[0].y; last = w.path.length === 1 && dist(f.x, f.y, tx, ty) < 0.35;
      if (last) { w.path.shift(); tx = x; ty = y; }
    }
    const dd = dist(f.x, f.y, tx, ty), step = Math.min(Math.max(0, dd - (tx === x && ty === y ? reach : 0)), speed);
    if (dd < 1e-6) return false;
    const [ox, oy] = [f.x, f.y];
    f.facing = Math.atan2(ty - f.y, tx - f.x);
    [f.x, f.y] = moveWithCollision(map, f.x, f.y, ((tx - f.x) / dd) * step, ((ty - f.y) / dd) * step, def.stats.radius, s.blocked);
    w.stuck = w.target && dist(ox, oy, f.x, f.y) < step * 0.25 ? w.stuck + dt : 0;
    if (w.stuck > 2.5) abandon();
    return false;
  };
  const rest = () => { const h = homePoint(s, data, f); if (h) approach(h.x, h.y, 0.3); };
  const toBuilding = (b: Building | undefined): boolean => { // true = chegou
    if (!b) { w.phase = "idle"; w.target = 0; return false; }
    const c = centerOf(data, b);
    return approach(c.x, c.y, c.half + margin);
  };

  if (job.kind === "gather") {
    const cap = job.carry_capacity!;
    const goChest = () => {
      const c = nearestBuilding(s, data, f.x, f.y, (b) => isChest(data, b), w.avoid) ?? (w.avoid.length ? nearestBuilding(s, data, f.x, f.y, (b) => isChest(data, b)) : null);
      if (!c) { w.status = "no_chest"; w.phase = "idle"; rest(); return; }
      w.phase = "to_chest"; w.target = c.uid; w.stuck = 0;
    };
    if (w.phase === "idle") {
      const hc = centerOf(data, home);
      if (sum(f.carry) >= cap) goChest();
      else {
        let best = null as (typeof s.nodes)[number] | null, bd = Infinity;
        for (const n of s.nodes) {
          if (n.respawn > 0 || data.resources[n.resourceId].tool !== job.tool || (data.resources[n.resourceId].min_tool_power ?? 0) > job.power! || w.avoid.includes(n.uid)) continue;
          if (dist(n.x, n.y, hc.x, hc.y) > job.radius!) continue;
          const d = dist(n.x, n.y, f.x, f.y);
          if (d < bd) { best = n; bd = d; }
        }
        if (best) { w.phase = "to_node"; w.target = best.uid; w.stuck = 0; }
        else if (sum(f.carry) > 0) goChest();
        else { w.avoid = []; rest(); }
      }
    } else if (w.phase === "to_node") {
      const n = s.nodes.find((x) => x.uid === w.target);
      if (!n || n.respawn > 0) { w.phase = "idle"; w.target = 0; }
      else if (approach(n.x, n.y, 0.5 + margin)) { w.phase = "working"; w.timer = job.work_seconds!; f.facing = Math.atan2(n.y - f.y, n.x - f.x); }
    } else if (w.phase === "working") {
      const n = s.nodes.find((x) => x.uid === w.target);
      if (!n || n.respawn > 0) { w.phase = "idle"; w.target = 0; }
      else if ((w.timer -= dt) <= 0) {
        n.hp -= job.power!;
        if (n.hp <= 0) for (const d of breakNode(s, data, n)) f.carry[d.item_id] = (f.carry[d.item_id] ?? 0) + d.count;
        w.phase = "idle"; w.target = 0;
      }
    } else if (w.phase === "to_chest") {
      if (toBuilding(s.buildings.find((b) => b.uid === w.target))) {
        for (const [id, n] of Object.entries(f.carry)) storageAdd(s, id, n);
        f.carry = {}; w.phase = "idle"; w.target = 0; w.avoid = [];
      }
    } else w.phase = "idle";
    return true;
  }

  // craft
  const recipeId = job.recipe_ids!.includes(f.jobRecipe ?? "") ? f.jobRecipe! : job.recipe_ids![0], r = data.recipes[recipeId];
  if (w.phase === "idle") {
    if (!chests(s, data).length) { w.status = "no_chest"; rest(); return true; }
    if (!storageHas(s, r.inputs)) { w.status = "no_materials"; rest(); return true; }
    const st = r.station === "hand"
      ? nearestBuilding(s, data, f.x, f.y, (b) => isChest(data, b), w.avoid)
      : nearestBuilding(s, data, f.x, f.y, (b) => data.buildings[b.buildingId].provides_station === r.station, w.avoid);
    if (!st) { w.status = "no_station"; w.avoid = []; rest(); return true; }
    w.phase = "to_station"; w.target = st.uid; w.recipe = recipeId; w.stuck = 0;
  } else if (w.phase === "to_station") {
    if (toBuilding(s.buildings.find((b) => b.uid === w.target))) {
      if (storageHas(s, r.inputs)) { storageTake(s, r.inputs); w.phase = "crafting"; w.timer = job.work_seconds!; w.recipe = recipeId; }
      else { w.phase = "idle"; w.target = 0; }
    }
  } else if (w.phase === "crafting") {
    if ((w.timer -= dt) <= 0) {
      const out = data.recipes[w.recipe ?? recipeId].output;
      storageAdd(s, out.item_id, out.count);
      s.events.push({ type: "gather", x: f.x, y: f.y, itemId: out.item_id, count: out.count });
      w.phase = "idle"; w.target = 0; w.avoid = [];
    }
  } else w.phase = "idle";
  return true;
}

function heal(s: GameState, data: GameData, f: Follower, job: JobDef, dt: number): void {
  const amount = job.heal_per_second! * dt, r = job.radius!, p = s.player;
  if (p.hp > 0 && dist(p.x, p.y, f.x, f.y) <= r) p.hp = Math.min(p.maxHp, p.hp + amount);
  for (const o of s.followers) {
    if (o.state === "down" || dist(o.x, o.y, f.x, f.y) > r) continue;
    const max = unitDef(data, o.defId).stats.hp;
    o.hp = Math.min(max, o.hp + amount);
  }
}
