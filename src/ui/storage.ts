import { gameData, t } from "../data/loader.ts";
import { chestNearPlayer, transferStorage } from "../sim/jobs.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud } from "./dom.ts";

/** Deposito da vila: F perto de um bau abre; mover itens entre o inventario e o bau. */
export class StorageUi {
  private panel = el("div", `${PANEL_CSS};right:16px;top:210px;width:360px;max-height:60%;overflow:auto;display:none`, hud());
  private prompt = el("div", "left:50%;bottom:130px;transform:translateX(-50%);padding:5px 12px;background:#17121fdd;border:1px solid #6b5a8a;border-radius:8px;font-size:14px;display:none;z-index:1", hud());
  private key = "";
  isOpen = false;

  constructor(private state: () => GameState) {}

  /** Abre/fecha com F; devolve true se tratou o F (bau perto ou painel aberto). */
  toggleNear(): boolean {
    if (this.isOpen) { this.close(); return true; }
    if (!chestNearPlayer(this.state(), gameData)) return false;
    this.isOpen = true; this.panel.style.display = "block"; this.key = "";
    return true;
  }
  close(): void { this.isOpen = false; this.panel.style.display = "none"; }

  /** busy: outro dialogo/prompt esta em uso (esconde a dica). */
  update(busy: boolean): void {
    const s = this.state(), near = chestNearPlayer(s, gameData) !== null;
    this.prompt.textContent = t("ui.storage.prompt");
    this.prompt.style.display = near && !this.isOpen && !busy ? "block" : "none";
    if (this.isOpen && !near) this.close();
    if (!this.isOpen) return;
    const key = JSON.stringify([s.storage, s.inventory]);
    if (key === this.key) return;
    this.key = key; this.panel.replaceChildren();
    const head = el("div", "display:flex;justify-content:space-between;margin-bottom:6px", this.panel);
    el("b", "font-size:16px", head).textContent = t("ui.storage.title");
    const x = el("button", BTN_CSS, head) as HTMLButtonElement;
    x.textContent = t("ui.storage.close"); x.addEventListener("click", () => this.close());
    this.section(t("ui.storage.chest"), s.storage, "out");
    this.section(t("ui.storage.inventory"), s.inventory, "in");
  }

  private section(title: string, items: Record<string, number>, dir: "in" | "out"): void {
    el("div", "font-weight:700;margin:8px 0 2px;color:#9be7ff", this.panel).textContent = title;
    const ids = Object.keys(items).filter((id) => gameData.items[id] && items[id] > 0);
    if (!ids.length) el("div", "opacity:.6", this.panel).textContent = t("ui.storage.empty");
    for (const id of ids) {
      const row = el("div", "display:flex;align-items:center;gap:6px;padding:2px 0;border-top:1px solid #3a3050", this.panel);
      el("span", "flex:1", row).textContent = `${t(gameData.items[id].name_key)} × ${items[id]}`;
      for (const [label, n] of [["ui.storage.one", 1], ["ui.storage.ten", 10], ["ui.storage.all", Infinity]] as const) {
        const b = el("button", BTN_CSS, row) as HTMLButtonElement;
        b.textContent = t(label);
        b.addEventListener("click", () => { transferStorage(this.state(), id, n, dir); this.key = ""; });
      }
    }
  }
}
