import { t } from "../data/loader.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS } from "./dom.ts";
import { latestSlot, loadSlot } from "./saves.ts";
import { renderSlotList } from "./slotList.ts";

/** Tela inicial: novo jogo, continuar o save mais recente ou carregar/importar um slot. Resolve com o estado carregado ou null (novo jogo). */
export function showTitle(): Promise<GameState | null> {
  return new Promise((resolve) => {
    const root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;background:#0d0b10f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:10;overflow:auto";
    const title = document.createElement("div");
    title.style.cssText = "font-size:34px;font-weight:700";
    title.textContent = t("ui.game.title");
    const msg = document.createElement("div");
    msg.style.cssText = "min-height:18px;color:#ff9b9b";
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px";
    const mk = (label: string, on: () => void) => {
      const b = document.createElement("button");
      b.style.cssText = `${BTN_CSS};padding:10px 22px;font-size:16px`;
      b.textContent = label; b.addEventListener("click", on); row.appendChild(b);
    };
    const start = (slot: string) => {
      try { const s = loadSlot(slot); root.remove(); resolve(s); } catch { msg.textContent = t("ui.menu.import_failed"); }
    };
    const last = latestSlot();
    if (last) mk(t("ui.title.continue"), () => start(last));
    mk(t("ui.title.new"), () => { root.remove(); resolve(null); });
    const list = document.createElement("div");
    list.style.cssText = "width:640px;max-width:92vw";
    root.append(title, row, msg, list);
    renderSlotList(list, { onLoad: start, onMessage: (m) => { msg.textContent = m; } });
    document.body.appendChild(root);
  });
}
