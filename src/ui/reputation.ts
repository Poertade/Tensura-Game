import { gameData, t } from "../data/loader.ts";
import { repOf, tierOf } from "../sim/reputation.ts";
import type { GameState } from "../sim/types.ts";
import { PANEL_CSS, el, hud } from "./dom.ts";

const TIER_COLOR = { hostile: "#ff6b6b", neutral: "#b8b2c8", friendly: "#8fe39a", ally: "#9be7ff" };

/** Painel de reputacao (R): uma barra de -100 a 100 por faccao. */
export class ReputationUi {
  private panel = el("div", `${PANEL_CSS};left:50%;top:90px;transform:translateX(-50%);width:440px;display:none`, hud());
  private key = "";
  isOpen = false;

  constructor(private state: () => GameState) {}

  toggle(): void { this.isOpen = !this.isOpen; this.panel.style.display = this.isOpen ? "block" : "none"; this.key = ""; }

  update(): void {
    if (!this.isOpen) return;
    const s = this.state(), key = JSON.stringify(s.reputation);
    if (key === this.key) return;
    this.key = key; this.panel.replaceChildren();
    el("div", "font-weight:700;font-size:16px;margin-bottom:4px", this.panel).textContent = t("ui.rep.title");
    el("div", "opacity:.65;font-size:12px;margin-bottom:8px", this.panel).textContent = t("ui.rep.help");
    const { min, max } = gameData.balance.reputation;
    for (const f of Object.values(gameData.factions)) {
      const v = repOf(s, f.id), tier = tierOf(gameData, v);
      const row = el("div", "border-top:1px solid #3a3050;padding:6px 0", this.panel);
      const head = el("div", "display:flex;justify-content:space-between", row);
      el("b", "", head).textContent = t(f.name_key);
      const label = el("span", `color:${TIER_COLOR[tier]}`, head);
      label.textContent = `${t(`ui.rep.tier.${tier}`)} · ${Math.round(v * 10) / 10}`;
      el("div", "font-size:12px;opacity:.8;margin:2px 0 4px", row).textContent = t(f.description_key);
      const bar = el("div", "position:relative;height:8px;background:#000a;border-radius:4px;overflow:hidden", row);
      const pct = (x: number) => ((x - min) / (max - min)) * 100;
      const from = Math.min(pct(0), pct(v)), to = Math.max(pct(0), pct(v));
      el("div", `position:absolute;left:${from}%;width:${to - from}%;top:0;bottom:0;background:${TIER_COLOR[tier]}`, bar);
      el("div", `position:absolute;left:${pct(0)}%;width:1px;top:0;bottom:0;background:#fff8`, bar);
    }
  }
}
