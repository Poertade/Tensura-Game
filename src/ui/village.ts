import { gameData, t } from "../data/loader.ts";
import type { ItemStack } from "../data/types.ts";
import type { GameState } from "../sim/types.ts";
import { craft, craftStatus, countOf, placeBuilding, placeStatus, type PlaceStatus } from "../sim/village.ts";

const el = (tag: string, css = "", parent?: HTMLElement) => {
  const e = document.createElement(tag); e.style.cssText = css; parent?.appendChild(e); return e;
};
const PANEL = "right:16px;top:16px;width:300px;max-height:70%;overflow:auto;background:#17121fee;border:1px solid #6b5a8a;border-radius:10px;padding:12px;display:none;pointer-events:auto;font-size:13px";
const BTN = "padding:3px 8px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer";

export interface Ghost { buildingId: string; tx: number; ty: number; status: PlaceStatus }

/** Paineis de inventario (E), criacao (C) e construcao (B), mais o modo de colocacao na grade. */
export class VillageUi {
  private root = document.getElementById("hud")!;
  private inv = el("div", PANEL, this.root);
  private craftP = el("div", PANEL, this.root);
  private buildP = el("div", PANEL, this.root);
  private keys = new Map<HTMLElement, string>();
  /** Construcao selecionada para colocar (modo de construcao). */
  selected: string | null = null;

  constructor(private state: () => GameState) {}

  private panels() { return [this.inv, this.craftP, this.buildP]; }
  private toggle(p: HTMLElement) {
    const open = p.style.display === "block";
    for (const x of this.panels()) { x.style.display = "none"; this.keys.set(x, ""); }
    if (!open) p.style.display = "block";
    if (p !== this.buildP || open) this.selected = null;
  }
  toggleInventory() { this.toggle(this.inv); }
  toggleCrafting() { this.toggle(this.craftP); }
  toggleBuild() { this.toggle(this.buildP); }
  cancelBuild() { this.selected = null; this.keys.set(this.buildP, ""); }

  private list(stacks: ItemStack[]): string {
    return stacks.map((x) => `${x.count} ${t(gameData.items[x.item_id].name_key)}`).join(", ");
  }

  private sync(p: HTMLElement, key: string, build: () => void) {
    if (p.style.display !== "block" || this.keys.get(p) === key) return;
    this.keys.set(p, key); p.replaceChildren(); build();
  }

  update(): void {
    const s = this.state();
    this.sync(this.inv, JSON.stringify([s.inventory, s.toolWear]), () => {
      el("div", "font-weight:700;font-size:16px;margin-bottom:8px", this.inv).textContent = t("ui.inv.title");
      const ids = Object.keys(s.inventory);
      if (!ids.length) el("div", "opacity:.6", this.inv).textContent = t("ui.inv.empty");
      for (const id of ids) {
        const def = gameData.items[id];
        const row = el("div", "display:flex;justify-content:space-between;border-top:1px solid #3a3050;padding:4px 0", this.inv);
        el("span", "", row).textContent = t(def.name_key);
        const right = el("span", "", row);
        right.textContent = `×${s.inventory[id]}`;
        if (def.tool) right.textContent += `  (${t("ui.inv.durability", { left: s.toolWear[id] ?? def.tool.durability, max: def.tool.durability })})`;
      }
    });

    const status = Object.values(gameData.recipes).map((r) => craftStatus(s, gameData, r.id)).join();
    this.sync(this.craftP, JSON.stringify([s.inventory, status]), () => {
      el("div", "font-weight:700;font-size:16px;margin-bottom:8px", this.craftP).textContent = t("ui.craft.title");
      for (const r of Object.values(gameData.recipes)) {
        const st = craftStatus(s, gameData, r.id);
        const row = el("div", "border-top:1px solid #3a3050;padding:6px 0", this.craftP);
        const head = el("div", "display:flex;justify-content:space-between;gap:8px", row);
        el("b", "", head).textContent = `${r.output.count > 1 ? r.output.count + "× " : ""}${t(gameData.items[r.output.item_id].name_key)}`;
        const b = el("button", BTN, head) as HTMLButtonElement;
        b.textContent = t("ui.craft.make"); b.disabled = st !== "ok"; b.style.opacity = st === "ok" ? "1" : "0.5";
        b.addEventListener("click", () => { craft(this.state(), gameData, r.id); this.keys.set(this.craftP, ""); });
        const station = r.station === "hand" ? t("ui.craft.hand") : t(`ui.craft.station.${r.station}`);
        el("div", "opacity:.8", row).textContent = `${station} · ${t("ui.craft.inputs", { list: this.list(r.inputs) })}`;
        if (st === "no_station") el("div", "color:#ffb347", row).textContent = t("ui.craft.need_station", { station });
      }
    });

    this.sync(this.buildP, JSON.stringify([s.inventory, this.selected]), () => {
      el("div", "font-weight:700;font-size:16px;margin-bottom:8px", this.buildP).textContent = t("ui.build.title");
      for (const b of Object.values(gameData.buildings)) {
        const row = el("div", `border-top:1px solid #3a3050;padding:6px 0;${this.selected === b.id ? "background:#2a2238" : ""}`, this.buildP);
        const head = el("div", "display:flex;justify-content:space-between;gap:8px", row);
        el("b", "", head).textContent = `${t(b.name_key)} (${b.footprint.w}×${b.footprint.h})`;
        const btn = el("button", BTN, head) as HTMLButtonElement;
        btn.textContent = t("ui.build.select");
        btn.addEventListener("click", () => { this.selected = b.id; this.keys.set(this.buildP, ""); });
        el("div", "opacity:.8", row).textContent = t(b.description_key);
        el("div", "opacity:.8", row).textContent = t("ui.build.cost", { list: this.list(b.cost) });
      }
      if (this.selected) el("div", "margin-top:8px;color:#9be7ff", this.buildP).textContent = t("ui.build.place");
    });
  }

  /** Previa de colocacao para o ponto de mundo (centraliza a construcao no cursor). */
  ghostAt(wx: number, wy: number): Ghost | null {
    if (!this.selected) return null;
    const def = gameData.buildings[this.selected];
    const tx = Math.floor(wx - def.footprint.w / 2 + 0.5), ty = Math.floor(wy - def.footprint.h / 2 + 0.5);
    return { buildingId: def.id, tx, ty, status: placeStatus(this.state(), gameData, def, tx, ty) };
  }

  tryPlace(g: Ghost | null): boolean {
    if (!g) return false;
    const ok = placeBuilding(this.state(), gameData, g.buildingId, g.tx, g.ty);
    if (ok) this.keys.set(this.buildP, "");
    return ok;
  }
}
