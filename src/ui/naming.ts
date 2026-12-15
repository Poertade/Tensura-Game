import { gameData, t } from "../data/loader.ts";
import { formatNumber } from "../sim/numbers.ts";
import Decimal from "break_infinity.js";
import { nameTarget, namingInfo, type NameResult, type TargetRef } from "../sim/followers.ts";
import type { NamingKind } from "../data/types.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud, setEnabled } from "./dom.ts";

/** Janela de nomeacao: tipo (subjugar/evoluir/dotar), custo, chance de perda permanente e nome. Pausa o jogo. */
export class NamingUi {
  private box = el("div", `${PANEL_CSS};left:50%;top:50%;transform:translate(-50%,-50%);width:440px;display:none;font-size:14px`, hud());
  private ref: TargetRef | null = null; private kind: NamingKind = "subdue"; private name = ""; private msg = "";
  isOpen = false;

  constructor(private state: () => GameState, private onNamed: (r: Extract<NameResult, { ok: true }>) => void) {
    addEventListener("keydown", (e) => { if (e.code === "Escape" && this.isOpen) this.close(); });
  }

  start(ref: TargetRef): void {
    if (!namingInfo(this.state(), gameData, ref)) return;
    this.ref = ref; this.kind = "subdue"; this.name = ""; this.msg = "";
    this.isOpen = true; this.box.style.display = "block"; this.render();
  }
  close(): void { this.isOpen = false; this.box.style.display = "none"; }

  private render(): void {
    const info = namingInfo(this.state(), gameData, this.ref!);
    if (!info) { this.close(); return; }
    const keep = this.box.querySelector("input")?.selectionStart;
    this.box.replaceChildren();
    el("div", "font-weight:700;font-size:17px;margin-bottom:8px", this.box).textContent = t("ui.name.title", { target: t(info.nameKey) });
    if (!info.eligible) el("div", "color:#ffb347;margin-bottom:8px", this.box).textContent = t("ui.name.too_healthy", { pct: info.thresholdPct });
    for (const o of info.options) {
      const row = el("div", `border:1px solid ${o.kind === this.kind ? "#9be7ff" : "#3a3050"};border-radius:8px;padding:8px;margin-bottom:6px;cursor:pointer;opacity:${o.affordable ? 1 : 0.6}`, this.box);
      el("b", "", row).textContent = t(`ui.name.kind.${o.kind}`);
      el("div", "opacity:.8;font-size:12px", row).textContent = t(`ui.name.kind.${o.kind}.desc`);
      el("div", `font-size:12px;color:${o.affordable ? "#9be7ff" : "#ff8a8a"}`, row).textContent = t("ui.name.cost", { cost: formatNumber(new Decimal(o.cost)) });
      el("div", "font-size:12px;opacity:.8", row).textContent = o.evolvesTo ? t("ui.name.evolves", { name: t(gameData.enemies[o.evolvesTo].name_key) }) : t("ui.name.no_evolution");
      if (o.lossChance > 0) el("div", "font-size:12px;color:#ffb347", row).textContent = t("ui.name.loss", { pct: Math.round(o.lossChance * 100) });
      row.addEventListener("click", () => { this.kind = o.kind; this.msg = ""; this.render(); });
    }
    const field = el("div", "display:flex;gap:8px;align-items:center;margin-top:10px", this.box);
    el("span", "", field).textContent = t("ui.name.field");
    const input = el("input", "flex:1;padding:5px 8px;background:#0d0b10;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;font:inherit", field) as HTMLInputElement;
    input.maxLength = 24; input.value = this.name;
    input.addEventListener("input", () => { this.name = input.value; });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") confirm.click(); });
    const bar = el("div", "display:flex;justify-content:flex-end;gap:8px;margin-top:12px", this.box);
    const cancel = el("button", BTN_CSS, bar) as HTMLButtonElement; cancel.textContent = t("ui.name.cancel");
    cancel.addEventListener("click", () => this.close());
    const confirm = el("button", BTN_CSS, bar) as HTMLButtonElement; confirm.textContent = t("ui.name.confirm");
    setEnabled(confirm, info.eligible);
    confirm.addEventListener("click", () => {
      const r = nameTarget(this.state(), gameData, this.ref!, this.kind, this.name);
      if (r.ok) { this.close(); this.onNamed(r); return; }
      this.msg = t({ no_mana: "ui.name.no_mana", need_name: "ui.name.need_name", full: "ui.name.full", not_eligible: "ui.name.too_healthy", gone: "ui.name.too_healthy" }[r.reason], { pct: info.thresholdPct });
      this.render();
    });
    if (this.msg) el("div", "color:#ff8a8a;margin-top:8px", this.box).textContent = this.msg;
    if (info.full) el("div", "color:#ffb347;margin-top:8px", this.box).textContent = t("ui.name.full");
    input.focus(); if (keep != null) input.setSelectionRange(keep, keep);
  }
}
