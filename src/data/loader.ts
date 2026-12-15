import { buildGameData, makeT } from "./build.ts";
import type { GameData } from "./types.ts";

const files = import.meta.glob("/data/**/*.json", { eager: true, import: "default" });

/** Objeto unico e mutavel: em dev, editar um JSON atualiza o conteudo sem reiniciar. */
const store: GameData = (import.meta.hot?.data.store as GameData | undefined) ?? ({} as GameData);
Object.assign(store, buildGameData(files));
if (import.meta.hot) {
  import.meta.hot.data.store = store;
  import.meta.hot.accept();
}

export const gameData = store;
export const t = makeT(store);
