import type { Appearance, GameData } from "../data/types.ts";

export interface CharacterLayer { slot: string; assetId: string; tint: string | null; alpha: number }

/**
 * Camadas do personagem, de baixo para cima:
 * outfit_back, hair_back, ears, outfit, skin, gloss, eyes, hair_front.
 * Cabelo e pele sao tingidos (multiplicacao); camadas extras vem da raca.
 */
export function characterLayers(data: GameData, raceId: string, a: Appearance): CharacterLayer[] {
  const ap = data.appearance, race = data.races[raceId].appearance;
  const style = ap.hair_styles.find((h) => h.id === a.hair_style) ?? ap.hair_styles[0];
  const hair = (ap.hair_colors.find((c) => c.id === a.hair_color) ?? ap.hair_colors[0]).color;
  const skin = (ap.skin_tones.find((c) => c.id === a.skin_tone) ?? ap.skin_tones[0]).color;
  const layers: CharacterLayer[] = [
    { slot: "outfit_back", assetId: ap.base_layers.outfit_back, tint: null, alpha: 1 },
    { slot: "hair_back", assetId: style.back_asset_id, tint: hair, alpha: 1 },
  ];
  if (race.ears_asset_id) layers.push({ slot: "ears", assetId: race.ears_asset_id, tint: skin, alpha: 1 });
  layers.push(
    { slot: "outfit", assetId: ap.base_layers.outfit, tint: null, alpha: 1 },
    { slot: "skin", assetId: ap.base_layers.skin, tint: skin, alpha: race.skin_alpha ?? 1 },
  );
  if (race.gloss_asset_id) layers.push({ slot: "gloss", assetId: race.gloss_asset_id, tint: null, alpha: 1 });
  layers.push(
    { slot: "eyes", assetId: ap.base_layers.eyes, tint: null, alpha: 1 },
    { slot: "hair_front", assetId: style.front_asset_id, tint: hair, alpha: 1 },
  );
  return layers;
}
