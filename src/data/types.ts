export type Curve =
  | { kind: "exponential"; base: number; growth: number }
  | { kind: "linear"; base: number; step: number };

export interface Attack {
  damage: number; type: string; range: number; arc_degrees: number; windup: number; cooldown: number;
}
export interface Balance {
  resistance_base: number; resistance_min: number; resistance_max: number; player_resistance_max?: number; units_per_tile: number;
  ep: { kill_rate: number; reduction_step: number; max_reduction: number };
  hotbar_slots: number; default_race: string;
  naming: { cost_multiplier: Record<NamingKind, number>; permanent_loss_chance: Record<NamingKind, number>; permanent_loss_fraction: number; default_hp_threshold: number };
  followers: { max: number; interact_range: number; follow_distance: number; leash: number; engage_radius: number; hold_radius: number; regen_fraction: number; home_regen_multiplier: number; revive_seconds: number; revive_hp_fraction: number; focus_range: number; select_range: number };
  world: { active_radius: number; load_chunks_per_frame: number; map_cell: number; reveal_radius: number; minimap_radius: number; blend_width: number; blend_alpha: number };
  save: { autosave_seconds: number; slots: number };
  time: { day_seconds: number; start_fraction: number };
  events: { max_active: number };
  reputation: { min: number; max: number; friendly: number; hostile: number; hostile_aggro_multiplier: number };
  quests: { currency_item_id: string; levels: QuestBoardLevel[] };
  status: { boss_stun_mult: number; poison_tick_seconds: number };
  jobs: { danger_radius: number; arrive_margin: number; player_range: number };
  station_radius: number; build_range: number; gather: { bare_hand_power: number; heavy_multiplier: number }; player_respawn_seconds: number; start_map: string;
}
export interface PlayerDef {
  id: "player"; asset_id: string;
  stats: { hp: number; mp: number; ap: number; mp_regen: number; ap_regen: number; speed: number; run_multiplier: number; sneak_multiplier: number; sneak_aggro_multiplier: number; radius: number };
  dodge: { duration: number; cooldown: number; distance: number };
  resistance_points?: Record<string, number>;
  attacks: { light: Attack; heavy: Attack };
}
export interface EnemyAttack {
  id: string; damage: number; type: string; range: number; windup: number; cooldown: number;
  /** Chefes: formato da area (padrao "melee"), tamanho em tiles e abertura do cone. */
  shape?: "melee" | "circle" | "cone" | "ground"; radius?: number; arc_degrees?: number;
}
export interface BossPhase {
  hp_below: number; attack_ids: string[]; speed_mult?: number; announce_key?: string;
  summon?: { enemy_id: string; count: number; interval_seconds: number; max_alive: number };
}
export interface BossDef {
  leash?: number; regen_fraction?: number; phases: BossPhase[];
  rewards?: { items?: { item_id: string; min: number; max: number }[]; reputation?: { faction_id: string; amount: number }[] };
}
export interface EnemyDef {
  id: string; name_key: string; asset_id: string; tags?: string[];
  stats: { hp: number; speed: number; aggro_radius: number; radius: number };
  attacks: EnemyAttack[]; resistance_points?: Record<string, number>; ep_value: number;
  faction?: string; boss?: BossDef;
  tamable?: { hp_threshold: number }; evolves_to?: string; evolve_ep_cost?: number; scale?: number;
}
export interface NpcDef extends EnemyDef { dialogue_id: string; named: boolean; portrait_asset_id?: string; variants?: { asset_id: string; portrait_asset_id?: string }[] }
/** Qualquer unidade que luta (inimigo selvagem, NPC): subordinados usam estes dados. */
export type UnitDef = EnemyDef | NpcDef;
export type NamingKind = "subdue" | "evolve" | "endow";
export type DialogueCond =
  | { type: "ep_total_min"; value: number } | { type: "race"; race_id: string }
  | { type: "has_item"; item_id: string; count: number } | { type: "free_housing"; count: number }
  | { type: "building_count"; building_id: string; count: number }
  | { type: "reputation_min" | "reputation_max"; faction_id: string; value: number };
export type DialogueEffect =
  | { type: "agree_to_serve" } | { type: "join_village" }
  | { type: "give_item" | "take_item"; item_id: string; count: number } | { type: "give_ep"; amount: number } | { type: "change_reputation"; faction_id: string; amount: number };
export interface DialogueOption { text_key: string; next?: string; requires?: DialogueCond[]; hint_key?: string; effects?: DialogueEffect[] }
export interface DialogueDef { id: string; start: string; start_if?: { node: string; requires: DialogueCond[] }[]; nodes: Record<string, { text_key: string; options: DialogueOption[] }> }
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
  tile_types: Record<string, { asset_id: string; variant_asset_ids?: string[]; walkable: boolean; layers?: number; tall?: boolean; map_color?: string; decorations?: { asset_ids: string[]; min: number; max: number }[] }>;
  legend: Record<string, string>;
  chunks: { cx: number; cy: number; rows: string[] }[];
  resource_nodes: { resource_id: string; x: number; y: number }[];
  player_spawn: { x: number; y: number };
  spawns: { enemy_id: string; x: number; y: number; respawn_seconds: number; requires_defeated?: string[]; variants?: LairVariant[] }[];
  npcs?: { npc_id: string; x: number; y: number }[];
  /** Cenario fixo (postes, barris...) e construcoes prontas (cidade). */
  props?: { asset_id: string; x: number; y: number; blocks: boolean }[];
  buildings?: { building_id: string; tx: number; ty: number }[];
  /** Regioes nomeadas (mundo gerado). */
  regions?: RegionInfo[];
  /** Covis de chefes (marcados no mapa). */
  lairs?: { enemy_id: string; x: number; y: number; requires_defeated?: string[] }[];
}
export interface LairVariant { enemy_id: string; requires_defeated: string[] }
export interface RegionInfo { id: string; name_key: string; centers: { x: number; y: number }[] }
export interface WorldDef {
  id: string; seed: number; chunk_size: number; size_chunks: { w: number; h: number }; border_tile: string;
  tile_types: MapDef["tile_types"]; legend: Record<string, string>; player_spawn: { x: number; y: number };
  warp?: { scale: number; amount: number }; safe_radius?: number;
  clearings?: { x: number; y: number; radius: number; no_resources?: boolean }[];
  roads?: { tile: string; width?: number; points: { x: number; y: number }[] }[];
  stamps?: { stamp_id: string; x: number; y: number }[];
  npcs?: { npc_id: string; x: number; y: number }[];
  lairs?: { enemy_id: string; x: number; y: number; radius: number; respawn_seconds: number; requires_defeated?: string[]; variants?: LairVariant[] }[];
  regions: {
    id: string; name_key: string; ground: string; centers: { x: number; y: number }[];
    features?: { tile: string; scale: number; salt: number; min: number }[];
    resources?: { resource_id: string; density: number }[];
    spawns?: { enemy_id: string; density: number; respawn_seconds: number }[];
  }[];
}
export interface StampDef {
  id: string; rows: string[];
  props?: { asset_id: string; x: number; y: number; blocks: boolean }[];
  npcs?: { npc_id: string; x: number; y: number }[];
  buildings?: { building_id: string; tx: number; ty: number }[];
}
export type SkillCategory = "intrinsic" | "common" | "extra" | "unique" | "legendary";
export type Effect =
  | { type: "damage"; amount: number; damage_type: string; penetration?: number }
  | { type: "stun"; duration: number }
  | { type: "poison"; dps: number; duration: number; damage_type?: string };
export type Block =
  | { type: "area"; shape: "circle" | "cone"; radius: number; arc_degrees?: number; effects: Effect[] }
  | { type: "buff"; stat: string; mode: "add" | "mult"; value: number; duration?: number }
  | { type: "heal"; amount?: number; of_damage_dealt?: number; per_second?: boolean }
  | { type: "resource_gain"; resource: "mp" | "ap"; amount?: number; of_damage_dealt?: number }
  | { type: "sense"; range: number };
export interface SkillDef {
  id: string; name_key: string; description_key: string; category: SkillCategory; origin: "mod" | "original";
  tags?: string[]; activation: "active" | "passive"; cost?: { resource: "mp" | "ap" | "hp"; amount: number };
  cooldown?: number; learn_cost_ep: number; requires?: { skills?: string[]; items?: ItemStack[] }; blocks: Block[];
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
export type EquipSlot = "weapon" | "armor" | "amulet";
export interface EquipmentDef {
  slot: EquipSlot; damage_mult?: number; range_mult?: number; cooldown_mult?: number; resist?: Record<string, number>;
  stat_bonus?: Partial<Record<StatId, number>>; speed_mult?: number; gather_mult?: number;
}
export interface ItemDef {
  id: string; name_key: string; kind: "resource" | "material" | "tool" | "equipment"; icon_asset_id: string;
  tool?: { kind: "axe" | "pickaxe"; power: number; durability: number };
  equipment?: EquipmentDef; evolves_to?: { item_id: string; ep_cost: number };
}
export interface ResourceDef {
  id: string; name_key: string; asset_id: string; depleted_asset_id?: string; variants?: { asset_id: string; depleted_asset_id?: string }[]; tool: "none" | "axe" | "pickaxe";
  hp: number; drops: { item_id: string; min: number; max: number }[]; respawn_seconds: number; blocks_movement: boolean; min_tool_power?: number;
}
export interface BuildingDef {
  id: string; name_key: string; description_key: string; asset_id: string; footprint: { w: number; h: number };
  cost: ItemStack[]; provides_station?: string; housing?: { capacity: number }; blocks_movement: boolean; storage?: boolean; buildable?: boolean; level_asset_ids?: string[];
}
export interface QuestBoardLevel { name_key: string; board_size: number; max_active: number; reward_mult: number; upgrade_cost?: ItemStack[] }
export interface QuestDef {
  id: string; kind: "gather" | "hunt" | "build"; title_key: string; desc_key: string; faction_id: string;
  item_ids?: string[]; enemy_ids?: string[]; building_ids?: string[];
  count_min: number; count_max: number; marks_base?: number; marks_per_unit: number; reputation: number; min_reputation?: number; min_board_level?: number;
}
export interface JobDef {
  id: string; name_key: string; description_key: string; icon_asset_id: string; kind: "gather" | "craft" | "heal";
  tool?: "axe" | "pickaxe"; radius?: number; work_seconds?: number; power?: number; carry_capacity?: number; recipe_ids?: string[]; heal_per_second?: number;
}
export interface LightingDef {
  sources: { asset_id: string; radius: number; color: string; intensity: number; flicker?: number; offset_y?: number }[];
  player_light: { radius: number; color: string; intensity: number; offset_y?: number };
  regions: { region_id: string; ambient: string; fog?: { color: string; alpha: number; speed: number } }[];
  fog_night_mult: number; max_lights: number; blend_seconds: number;
}
export interface StyleDef {
  paper: {
    enabled: boolean;
    grain: { strength: number; scale: number; tone: string };
    boil: { fps: number; rotation_deg: number; scale: number; offset_px: number };
    contact_shadow: { alpha: number; width: number; height: number };
  };
}
export interface DayCycleDef { night: { start: number; end: number }; tint: { at: number; color: string }[] }
export interface EventDef {
  id: string; announce_key: string; when: "night" | "day" | "any"; regions?: string[]; interval_seconds: number; chance: number;
  min_night?: number; scale_per_night?: number; max_scale?: number; target: "village" | "player"; spawn_distance: { min: number; max: number };
  groups?: { enemy_id: string; min: number; max: number; min_night?: number }[];
  spawn_npc?: { npc_id: string; max_alive: number }; requires_reputation?: { faction_id: string; min: number };
  dawn_reputation?: { faction_id: string; amount: number }[];
}
export interface FactionDef {
  id: string; name_key: string; description_key: string; start: number; kill_penalty?: number; strike_penalty?: number;
  rivals?: { faction_id: string; kill_bonus: number }[];
}
export interface RecipeDef { id: string; station: string; inputs: ItemStack[]; output: ItemStack }
export interface InputDef { bindings: Record<string, string[]> }

export interface GameData {
  balance: Balance; player: PlayerDef; upgrades: UpgradeDef[]; assets: Record<string, AssetDef>;
  enemies: Record<string, EnemyDef>; worlds: Record<string, WorldDef>; stamps: Record<string, StampDef>; npcs: Record<string, NpcDef>; dialogues: Record<string, DialogueDef>; skills: Record<string, SkillDef>; races: Record<string, RaceDef>;
  items: Record<string, ItemDef>; resources: Record<string, ResourceDef>; buildings: Record<string, BuildingDef>; recipes: Record<string, RecipeDef>; jobs: Record<string, JobDef>; quests: Record<string, QuestDef>; events: Record<string, EventDef>; factions: Record<string, FactionDef>; daycycle: DayCycleDef; lighting: LightingDef; style: StyleDef; appearance: AppearanceDef; maps: Record<string, MapDef>; input: InputDef;
  text: Record<string, string>;
}
