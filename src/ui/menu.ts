import { t } from "../data/loader.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud } from "./dom.ts";
import { renderSlotList } from "./slotList.ts";

/** Menu de pausa (Esc): continuar, salvar/carregar, exportar/importar, voltar ao inicio. O jogo fica parado enquanto aberto. */
export class PauseMenu {
  private overlay = el("div", "left:0;top:0;right:0;bottom:0;background:#000a;display:none;align-items:center;justify-content:center;pointer-events:auto;z-index:20", hud());
  private msg: HTMLElement | null = null;
  isOpen = false;

  constructor(private state: () => GameState, private hooks: { load: (slot: string) => void; toTitle: () => void }) {}

  open(): void { this.isOpen = true; this.render(); this.overlay.style.display = "flex"; }
  close(): void { this.isOpen = false; this.overlay.style.display = "none"; }

  private render(): void {
    this.overlay.replaceChildren();
    const panel = el("div", `${PANEL_CSS};width:640px;max-height:80%;overflow:auto;display:flex;flex-direction:column;gap:10px`, this.overlay);
    el("div", "font-weight:700;font-size:20px", panel).textContent = t("ui.menu.title");
    this.msg = el("div", "min-height:18px;color:#9be7ff", panel);
    renderSlotList(panel, { state: this.state, onLoad: this.hooks.load, onMessage: (m) => { this.msg!.textContent = m; } });
    const row = el("div", "display:flex;gap:8px;justify-content:flex-end", panel);
    const back = el("button", BTN_CSS, row) as HTMLButtonElement;
    back.textContent = t("ui.menu.to_title");
    back.addEventListener("click", () => { if (confirm(t("ui.menu.confirm_load"))) this.hooks.toTitle(); });
    const cont = el("button", BTN_CSS, row) as HTMLButtonElement;
    cont.textContent = t("ui.menu.continue");
    cont.addEventListener("click", () => this.close());
  }
}
