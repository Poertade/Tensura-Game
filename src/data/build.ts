import { generateWorld } from "../sim/worldgen.ts";
import type { GameData } from "./types.ts";

/**
 * Monta GameData a partir de um mapa caminho -> JSON (ex.: "/data/balance.json").
 * Usado pelo Vite (import.meta.glob) e por testes/ferramentas em Node.
 */
export function buildGameData(files: Record<string, any>): GameData {
  const norm: Record<string, any> = {};
  for (const [p, v] of Object.entries(files)) norm[p.replace(/^.*?\/data\//, "data/")] = v;
  const inDir = (dir: string) => Object.entries(norm).filter(([p]) => p.startsWith(dir + "/")).map(([, v]) => v);

  const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x]));
  const text: Record<string, string> = {};
  for (const f of inDir("data/text/pt-BR")) Object.assign(text, f);

  const buildings = byId(inDir("data/buildings")), worlds = byId<any>(inDir("data/worlds")), stamps = byId<any>(inDir("data/stamps"));
  const maps = byId<any>(inDir("data/maps"));
  for (const w of Object.values(worlds)) maps[w.id] = generateWorld(w, stamps, { buildings });

  return {
    worlds, stamps,
    balance: norm["data/balance.json"],
    player: norm["data/player.json"],
    upgrades: norm["data/upgrades.json"].upgrades,
    assets: byId(norm["data/assets.json"].assets),
    enemies: byId(inDir("data/enemies")),
    npcs: byId(inDir("data/npcs")),
    dialogues: byId(inDir("data/dialogues")),
    skills: byId(inDir("data/skills")),
    races: byId(inDir("data/races")),
    items: byId(inDir("data/items")),
    resources: byId(inDir("data/resources")),
    buildings,
    recipes: byId(inDir("data/recipes")),
    jobs: byId(inDir("data/jobs")), quests: byId(inDir("data/quests")), events: byId(inDir("data/events")), factions: byId(inDir("data/factions")), daycycle: norm["data/daycycle.json"], lighting: norm["data/lighting.json"], style: norm["data/style.json"],
    maps,
    input: norm["data/input.json"],
    appearance: norm["data/appearance.json"],
    text,
  };
}

/** Texto por chave, com placeholders {nome}. */
export function makeT(data: { text: Record<string, string> }) {
  return (key: string, params: Record<string, string | number> = {}): string => {
    const raw = data.text[key] ?? key;
    return raw.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
  };
}
