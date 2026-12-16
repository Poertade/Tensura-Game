import Decimal from "break_infinity.js";
import { gameData, t } from "../data/loader.ts";
import { skillParams } from "../sim/describe.ts";
import { formatNumber } from "../sim/numbers.ts";
import { buyUpgrade, learnSkill, learnStatus, upgradeInfo } from "../sim/step.ts";
import type { GameState } from "../sim/types.ts";

const el = (tag: string, css = "", parent?: HTMLElement) => {
  const e = document.createElement(tag); e.style.cssText = css; parent?.appendChild(e); return e;
};

/** HUD em DOM; todo texto vem de data/text via t(). */
export class Hud {
  private root = document.getElementById("hud")!;
  private hpText: HTMLElement; private hpFill: HTMLElement;
  private mpText: HTMLElement; private mpFill: HTMLElement;
  private apText: HTMLElement; private apFill: HTMLElement;
  private ep: HTMLElement; private buys: { id: string; btn: HTMLButtonElement }[] = []; private dead: HTMLElement;
  private bar: HTMLElement; private slots: { box: HTMLElement; name: HTMLElement; cd: HTMLElement }[] = [];
  private panel: HTMLElement; private panelOpen = false; private panelKey = "";

  constructor(private state: () => GameState) {
    const bars = el("div", "left:16px;top:12px;width:260px;font-weight:600", this.root);
    const mkBar = (color: string) => {
      const text = el("div", "font-size:13px;margin-top:4px", bars);
      const wrap = el("div", "height:9px;background:#000a;border-radius:5px;margin-top:2px;overflow:hidden", bars);
      return { text, fill: el("div", `height:100%;background:${color}`, wrap) };
    };
    const hp = mkBar("#d94a4a"), mp = mkBar("#6b8cff"), ap = mkBar("#f0b04a");
    [this.hpText, this.hpFill, this.mpText, this.mpFill, this.apText, this.apFill] = [hp.text, hp.fill, mp.text, mp.fill, ap.text, ap.fill];
    this.ep = el("div", "left:16px;top:116px;font-weight:600;color:#9be7ff", this.root);
    const buyBox = el("div", "left:16px;top:142px;display:flex;flex-direction:column;gap:4px;align-items:flex-start", this.root);
    for (const u of gameData.upgrades) {
      const btn = el("button", "padding:5px 10px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer", buyBox) as HTMLButtonElement;
      btn.addEventListener("click", () => buyUpgrade(this.state(), gameData, u.id));
      this.buys.push({ id: u.id, btn });
    }
    this.dead = el("div", "left:0;right:0;top:40%;text-align:center;font-size:28px;font-weight:700;display:none", this.root);
    el("div", "left:16px;bottom:8px;font-size:12px;opacity:.7", this.root).textContent = t("ui.hud.help");

    this.bar = el("div", "left:50%;bottom:36px;transform:translateX(-50%);display:flex;gap:6px", this.root);
    for (let i = 0; i < gameData.balance.hotbar_slots; i++) {
      const box = el("div", "position:relative;width:64px;height:56px;background:#1b1626d9;border:1px solid #4a3d66;border-radius:6px;overflow:hidden", this.bar);
      el("div", "position:absolute;left:4px;top:2px;font-size:11px;opacity:.7", box).textContent = String(i + 1);
      const name = el("div", "position:absolute;left:3px;right:3px;bottom:3px;font-size:10px;text-align:center;line-height:1.1", box);
      const cd = el("div", "position:absolute;left:0;right:0;bottom:0;background:#000b;height:0", box);
      this.slots.push({ box, name, cd });
    }

    this.panel = el("div", "left:50%;top:50%;transform:translate(-50%,-50%);width:560px;max-height:70%;overflow:auto;background:#17121fee;border:1px solid #6b5a8a;border-radius:10px;padding:14px;display:none;pointer-events:auto", this.root);
  }

  toggleSkills(): void {
    this.panelOpen = !this.panelOpen;
    this.panel.style.display = this.panelOpen ? "block" : "none";
    this.panelKey = "";
  }

  private renderPanel(): void {
    const s = this.state();
    const key = JSON.stringify([s.learned, s.ep.toString(), s.inventory]);
    if (key === this.panelKey) return;
    this.panelKey = key;
    this.panel.replaceChildren();
    el("div", "font-weight:700;font-size:18px;margin-bottom:8px", this.panel).textContent = t("ui.skills.title");
    const order = ["intrinsic", "common", "extra", "unique", "legendary"];
    const skills = Object.values(gameData.skills).sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
    for (const sk of skills) {
      const row = el("div", "border-top:1px solid #3a3050;padding:8px 0", this.panel);
      const head = el("div", "display:flex;justify-content:space-between;gap:8px", row);
      const label = `${t(sk.name_key)} · ${t(`ui.category.${sk.category}`)} · ${t(sk.activation === "active" ? "ui.skills.active" : "ui.skills.passive")}${sk.origin === "original" ? " · " + t("ui.skills.original") : ""}`;
      el("b", "", head).textContent = label;
      const status = learnStatus(s, gameData, sk.id);
      const btn = el("button", "padding:3px 8px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer", head) as HTMLButtonElement;
      btn.textContent = status === "learned" ? t("ui.skills.learned")
        : status === "locked" ? t("ui.skills.requires", { name: sk.requires!.skills!.map((r) => t(gameData.skills[r].name_key)).join(", ") })
        : status === "no_item" ? t("ui.skills.needs_item", { list: sk.requires!.items!.map((x) => `${x.count} ${t(gameData.items[x.item_id].name_key)}`).join(", ") })
        : t("ui.skills.learn", { cost: formatNumber(new Decimal(sk.learn_cost_ep)) });
      btn.disabled = status !== "ok";
      btn.style.opacity = status === "ok" ? "1" : "0.5";
      btn.addEventListener("click", () => { learnSkill(this.state(), gameData, sk.id); this.panelKey = ""; });
      el("div", "font-size:13px;opacity:.85;margin-top:4px", row).textContent = t(sk.description_key, skillParams(sk, t));
    }
  }

  update(): void {
    const s = this.state(), p = s.player;
    const bar = (text: HTMLElement, fill: HTMLElement, key: string, cur: number, max: number, name: string) => {
      text.textContent = t(key, { [name]: Math.ceil(cur), max });
      fill.style.width = `${Math.max(0, (cur / max) * 100)}%`;
    };
    bar(this.hpText, this.hpFill, "ui.hud.hp", p.hp, p.maxHp, "hp");
    bar(this.mpText, this.mpFill, "ui.hud.mp", p.mp, p.maxMp, "mp");
    bar(this.apText, this.apFill, "ui.hud.ap", p.ap, p.maxAp, "ap");
    this.ep.textContent = t("ui.hud.ep", { ep: formatNumber(s.ep) });
    for (const { id, btn } of this.buys) {
      const info = upgradeInfo(s, gameData, id);
      btn.textContent = t("ui.hud.buy", { name: t(info.def.name_key), level: info.level, gain: Math.round(info.gain * 100) / 100, cost: formatNumber(info.cost) });
      btn.style.opacity = s.ep.gte(info.cost) ? "1" : "0.5";
    }
    this.dead.style.display = p.hp <= 0 ? "block" : "none";
    if (p.hp <= 0) this.dead.textContent = t("ui.hud.dead", { seconds: Math.ceil(p.deadTimer) });

    this.slots.forEach((sl, i) => {
      const id = s.hotbar[i];
      const sk = id ? gameData.skills[id] : null;
      sl.name.textContent = sk ? t(sk.name_key) : "";
      const cd = id ? s.cooldowns[id] ?? 0 : 0;
      sl.cd.style.height = sk?.cooldown ? `${Math.min(100, (cd / sk.cooldown) * 100)}%` : "0";
      const have = !sk?.cost ? Infinity : sk.cost.resource === "mp" ? p.mp : sk.cost.resource === "ap" ? p.ap : p.hp;
      sl.box.style.opacity = sk ? (sk.cost && have < sk.cost.amount ? "0.5" : "1") : "0.45";
    });
    if (this.panelOpen) this.renderPanel();
  }
}
