import { gameData, t } from "../data/loader.ts";
import { buyUpgrade, upgradeInfo } from "../sim/step.ts";
import { formatNumber } from "../sim/numbers.ts";
import type { GameState } from "../sim/types.ts";

/** HUD em DOM; todo texto vem de data/text via t(). */
export class Hud {
  private root = document.getElementById("hud")!;
  private hp = document.createElement("div");
  private ep = document.createElement("div");
  private buy = document.createElement("button");
  private dead = document.createElement("div");
  private help = document.createElement("div");
  private hpFill = document.createElement("div");

  constructor(private state: () => GameState) {
    const panel = (el: HTMLElement, css: string) => { el.style.cssText = css; this.root.appendChild(el); };
    panel(this.hp, "left:16px;top:12px;width:240px;font-weight:600");
    const bar = document.createElement("div");
    bar.style.cssText = "height:10px;background:#000a;border-radius:5px;margin-top:4px;overflow:hidden";
    this.hpFill.style.cssText = "height:100%;background:#d94a4a";
    bar.appendChild(this.hpFill);
    this.hp.appendChild(document.createElement("span"));
    this.hp.appendChild(bar);
    panel(this.ep, "left:16px;top:56px;font-weight:600;color:#9be7ff");
    panel(this.buy, "left:16px;top:84px;padding:6px 10px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer");
    panel(this.dead, "left:0;right:0;top:40%;text-align:center;font-size:28px;font-weight:700;display:none");
    panel(this.help, "left:16px;bottom:12px;font-size:12px;opacity:.7");
    this.help.textContent = t("ui.hud.help");
    this.buy.addEventListener("click", () => buyUpgrade(this.state(), gameData, "hp"));
  }

  update(): void {
    const s = this.state(), info = upgradeInfo(s, gameData, "hp");
    (this.hp.firstChild as HTMLElement).textContent = t("ui.hud.hp", { hp: Math.ceil(s.player.hp), max: s.player.maxHp });
    this.hpFill.style.width = `${Math.max(0, (s.player.hp / s.player.maxHp) * 100)}%`;
    this.ep.textContent = t("ui.hud.ep", { ep: formatNumber(s.ep) });
    this.buy.textContent = t("ui.hud.buy", { name: t(info.def.name_key), level: info.level, gain: info.gain, cost: formatNumber(info.cost) });
    this.buy.style.opacity = s.ep.gte(info.cost) ? "1" : "0.5";
    this.dead.style.display = s.player.hp <= 0 ? "block" : "none";
    if (s.player.hp <= 0) this.dead.textContent = t("ui.hud.dead", { seconds: Math.ceil(s.player.deadTimer) });
  }
}
