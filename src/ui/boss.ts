import { gameData, t } from "../data/loader.ts";
import { engagedBoss } from "../sim/boss.ts";
import type { GameState } from "../sim/types.ts";
import { el, hud } from "./dom.ts";

/** Barra de vida do chefe em combate (topo da tela): nome, vida e fase. */
export class BossUi {
  private root = el("div", "left:50%;top:14px;transform:translateX(-50%);width:420px;display:none;text-align:center;font-weight:700;text-shadow:0 0 3px #000", hud());
  private name = el("div", "font-size:16px", this.root);
  private fill: HTMLElement; private phase = el("div", "font-size:12px;opacity:.8;margin-top:2px", this.root);

  constructor(private state: () => GameState) {
    const wrap = el("div", "height:12px;background:#000b;border:1px solid #6b2a2a;border-radius:6px;margin-top:3px;overflow:hidden", this.root);
    this.fill = el("div", "height:100%;background:linear-gradient(#e0413a,#8f1f1f)", wrap);
    this.root.insertBefore(this.name, wrap);
    this.root.appendChild(this.phase);
  }

  update(): void {
    const s = this.state(), e = engagedBoss(s, gameData);
    this.root.style.display = e ? "block" : "none";
    if (!e) return;
    const def = gameData.enemies[e.defId];
    this.name.textContent = t(def.name_key);
    this.fill.style.width = `${Math.max(0, (e.hp / def.stats.hp) * 100)}%`;
    this.phase.textContent = t("ui.boss.phase_pips", { n: (e.boss?.phase ?? 0) + 1, total: def.boss!.phases.length });
  }
}
