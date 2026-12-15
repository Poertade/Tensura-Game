import type { GameData } from "../data/types.ts";
import type { GameState } from "./types.ts";

export interface TimeOfDay {
  /** Fracao do dia (0-1). */
  fraction: number;
  /** Dia atual (1 = primeiro). */
  day: number;
  hour: number; minute: number;
  isNight: boolean;
  /** Numero da noite em curso (1 = primeira), 0 de dia. */
  night: number;
}

export function timeOfDay(state: GameState, data: GameData): TimeOfDay {
  const total = data.balance.time.start_fraction + state.time / data.balance.time.day_seconds;
  const dayIndex = Math.floor(total), fraction = total - dayIndex;
  const { start, end } = data.daycycle.night;
  const isNight = start > end ? fraction >= start || fraction < end : fraction >= start && fraction < end;
  const minutes = Math.floor(fraction * 24 * 60);
  // a madrugada pertence a noite iniciada no dia anterior
  const night = isNight ? (start > end && fraction < end ? dayIndex : dayIndex + 1) : 0;
  return { fraction, day: dayIndex + 1, hour: Math.floor(minutes / 60), minute: minutes % 60, isNight, night };
}

/** Cor de iluminacao (RGB 0xRRGGBB) que multiplica a tela, interpolada entre os pontos do ciclo. */
export function tintAt(data: GameData, fraction: number): number {
  const pts = data.daycycle.tint;
  let a = pts[0], b = pts[pts.length - 1];
  for (let i = 0; i + 1 < pts.length; i++) if (fraction >= pts[i].at && fraction <= pts[i + 1].at) { a = pts[i]; b = pts[i + 1]; break; }
  const k = b.at === a.at ? 0 : (fraction - a.at) / (b.at - a.at);
  const ch = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const mix = (i: number) => Math.round(ch(a.color, i) + (ch(b.color, i) - ch(a.color, i)) * k);
  return (mix(0) << 16) | (mix(1) << 8) | mix(2);
}
