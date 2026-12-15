export type Curve =
  | { kind: "exponential"; base: number; growth: number }
  | { kind: "linear"; base: number; step: number };

export interface Attack {
  damage: number; type: string; range: number; arc_degrees: number; windup: number; cooldown: number;
}
export interface Balance {
  resistance_base: number; resistance_min: number; resistance_max: number; units_per_tile: number;
  ep: { kill_rate: number; reduction_step: number; max_reduction: number };
  hotbar_slots: number; default_race: string;
  station_radius: number; build_range: number; gather: { bare_hand_power: number; heavy_multiplier: number }; player_respawn_seconds: number; start_map: string;
}
export interface PlayerDef {
  id: "player"; asset_id: string;
  stats: { hp: number; mp: number; ap: number; mp_regen: number; ap_regen: number; speed: number; run_multiplier: number; sneak_multiplier: number; sneak_aggro_multiplier: number; radius: number };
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
export type StatId = "hp" | "mp" | "ap";
export interface RaceDef {
  id: string; name_key: string; description_key: string; tags?: string[];
  base_multipliers: Record<StatId, number>;
  purchase: Record<StatId, { gain: number; cost: number }>;
  resistance_points?: Record<string, number>; starting_skills: string[];
  appearance: { skin_tones: string[]; ears_asset_id?: string; gloss_asset_id?: string; skin_alpha?: number };
}
export interface UpgradeDef { id: string; name_key: string; stat: StatId; cost: Curve; gain: Curve }
export interface AssetDef {
  id: string; file?: string; size: { w: number; h: number }; anchor: { x: number; y: number };
  frames?: number; placeholder_color?: string; directions?: { s: string; e: string; n: string; w: string };
}
export interface MapDef {
  id: string; chunk_size: number;
  tile_types: Record<string, { asset_id: string; variant_asset_ids?: string[]; walkable: boolean; layers?: number; decorations?: { asset_ids: string[]; min: number; max: number }[] }>;
  legend: Record<string, string>;
  chunks: { cx: number; cy: number; rows: string[] }[];
  resource_nodes: { resource_id: string; x: number; y: number }[];
  player_spawn: { x: number; y: number };
  spawns: { enemy_id: string; x: number; y: number; respawn_seconds: number }[];
}
export type SkillCategory = "intrinsic" | "common" | "extra" | "unique" | "legendary";
export type Effect = { type: "damage"; amount: number; damage_type: string; penetration?: number };
export type Block =
  | { type: "area"; shape: "circle" | "cone"; radius: number; arc_degrees?: number; effects: Effect[] }
  | { type: "buff"; stat: string; mode: "add" | "mult"; value: number; duration?: number }
  | { type: "heal"; amount?: number; of_damage_dealt?: number; per_second?: boolean }
  | { type: "resource_gain"; resource: "mp" | "ap"; amount?: number; of_damage_dealt?: number }
  | { type: "sense"; range: number };
export interface SkillDef {
  id: string; name_key: string; description_key: string; category: SkillCategory; origin: "mod" | "original";
  tags?: string[]; activation: "active" | "passive"; cost?: { resource: "mp" | "ap" | "hp"; amount: number };
  cooldown?: number; learn_cost_ep: number; requires?: { skills?: string[] }; blocks: Block[];
}
export interface Swatch { id: string; name_key: string; color: string }
export interface AppearanceDef {
  base_layers: { outfit_back: string; outfit: string; skin: string; eyes: string };
  hair_styles: { id: string; name_key: string; back_asset_id: string; front_asset_id: string }[];
  hair_colors: Swatch[]; skin_tones: Swatch[];
}
/** Escolhas de aparencia do jogador (ids de appearance.json). */
export interface Appearance { hair_style: string; hair_color: string; skin_tone: string }
export interface ItemStack { item_id: string; count: number }
export interface ItemDef {
  id: string; name_key: string; kind: "resource" | "material" | "tool"; icon_asset_id: string;
  tool?: { kind: "axe" | "pickaxe"; power: number; durability: number };
}
export interface ResourceDef {
  id: string; name_key: string; asset_id: string; depleted_asset_id?: string; variants?: { asset_id: string; depleted_asset_id?: string }[]; tool: "none" | "axe" | "pickaxe";
  hp: number; drops: { item_id: string; min: number; max: number }[]; respawn_seconds: number; blocks_movement: boolean;
}
export interface BuildingDef {
  id: string; name_key: string; description_key: string; asset_id: string; footprint: { w: number; h: number };
  cost: ItemStack[]; provides_station?: string; blocks_movement: boolean;
}
export interface RecipeDef { id: string; station: string; inputs: ItemStack[]; output: ItemStack }
export interface InputDef { bindings: Record<string, string[]> }

export interface GameData {
  balance: Balance; player: PlayerDef; upgrades: UpgradeDef[]; assets: Record<string, AssetDef>;
  enemies: Record<string, EnemyDef>; skills: Record<string, SkillDef>; races: Record<string, RaceDef>;
  items: Record<string, ItemDef>; resources: Record<string, ResourceDef>; buildings: Record<string, BuildingDef>; recipes: Record<string, RecipeDef>; appearance: AppearanceDef; maps: Record<string, MapDef>; input: InputDef;
  text: Record<string, string>;
}
