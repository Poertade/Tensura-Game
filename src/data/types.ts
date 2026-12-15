export type Curve =
  | { kind: "exponential"; base: number; growth: number }
  | { kind: "linear"; base: number; step: number };

export interface Attack {
  damage: number; type: string; range: number; arc_degrees: number; windup: number; cooldown: number;
}
export interface Balance {
  resistance_base: number; resistance_min: number; resistance_max: number; units_per_tile: number;
  ep_kill_fraction: number; player_respawn_seconds: number; start_map: string;
}
export interface PlayerDef {
  id: "player"; asset_id: string;
  stats: { hp: number; speed: number; run_multiplier: number; sneak_multiplier: number; sneak_aggro_multiplier: number; radius: number };
  dodge: { duration: number; cooldown: number; distance: number };
  resistance_points?: Record<string, number>;
  attacks: { light: Attack; heavy: Attack };
}
export interface EnemyAttack { id: string; damage: number; type: string; range: number; windup: number; cooldown: number }
export interface EnemyDef {
  id: string; name_key: string; asset_id: string; tags?: string[];
  stats: { hp: number; speed: number; aggro_radius: number; radius: number };
  attacks: EnemyAttack[]; resistance_points?: Record<string, number>; ep_value: number;
}
export interface UpgradeDef { id: string; name_key: string; stat: "hp"; cost: Curve; gain: Curve }
export interface AssetDef {
  id: string; file?: string; size: { w: number; h: number }; anchor: { x: number; y: number };
  frames?: number; placeholder_color?: string;
}
export interface MapDef {
  id: string; chunk_size: number;
  tile_types: Record<string, { asset_id: string; walkable: boolean }>;
  legend: Record<string, string>;
  chunks: { cx: number; cy: number; rows: string[] }[];
  player_spawn: { x: number; y: number };
  spawns: { enemy_id: string; x: number; y: number; respawn_seconds: number }[];
}
export interface InputDef { bindings: Record<string, string[]> }

export interface GameData {
  balance: Balance; player: PlayerDef; upgrades: UpgradeDef[]; assets: Record<string, AssetDef>;
  enemies: Record<string, EnemyDef>; maps: Record<string, MapDef>; input: InputDef;
  text: Record<string, string>;
}
