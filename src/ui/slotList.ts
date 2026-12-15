import Decimal from "break_infinity.js";
import { gameData, t } from "../data/loader.ts";
import { formatNumber } from "../sim/numbers.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS, el } from "./dom.ts";
import { exportSlot, importText, readEnvelope, slotKeys, writeSlot } from "./saves.ts";

export interface SlotListOpts {
  /** Estado atual (so no menu de pausa): habilita "Salvar". */
  state?: () => GameState;
  onLoad: (slot: string) => void;
  onMessage: (text: string) => void;
}

const slotName = (slot: string) => (slot === "auto" ? t("ui.menu.slot_auto") : t("ui.menu.slot_n", { n: slot }));
const timeText = (seconds: number) => t("ui.time.hm", { h: Math.floor(seconds / 3600), m: Math.floor((seconds % 3600) / 60) });

/** Lista de slots (autosave + manuais) com Salvar/Carregar/Exportar/Importar. */
export function renderSlotList(parent: HTMLElement, opts: SlotListOpts): void {
  const box = el("div", "display:flex;flex-direction:column;gap:6px", parent);
  const draw = () => {
    box.replaceChildren();
    for (const slot of slotKeys()) {
      const env = readEnvelope(slot);
      const row = el("div", "display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3a3050;border-radius:8px", box);
      const info = el("div", "flex:1;min-width:0", row);
      el("b", "", info).textContent = slotName(slot);
      const race = env ? gameData.races[env.save.raceId] : null;
      el("div", "font-size:12px;opacity:.8", info).textContent = env && race
        ? `${t("ui.menu.summary", { race: t(race.name_key), ep: formatNumber(new Decimal(env.save.epTotal)), time: timeText(env.save.time) })} · ${t("ui.menu.saved_at", { date: new Date(env.savedAt).toLocaleString("pt-BR") })}`
        : t("ui.menu.empty");
      const btn = (label: string, on: () => void, enabled = true) => {
        const b = el("button", BTN_CSS, row) as HTMLButtonElement;
        b.textContent = label; b.disabled = !enabled; b.style.opacity = enabled ? "1" : "0.4";
        b.addEventListener("click", on);
      };
      if (opts.state && slot !== "auto") btn(t("ui.menu.save"), () => {
        if (env && !confirm(t("ui.menu.confirm_overwrite"))) return;
        opts.onMessage(writeSlot(slot, opts.state!()) ? t("ui.menu.saved") : t("ui.menu.save_failed")); draw();
      });
      btn(t("ui.menu.load"), () => { if (!opts.state || confirm(t("ui.menu.confirm_load"))) opts.onLoad(slot); }, !!env);
      btn(t("ui.menu.export"), () => exportSlot(slot), !!env);
      if (slot !== "auto") btn(t("ui.menu.import"), () => {
        const input = document.createElement("input");
        input.type = "file"; input.accept = "application/json,.json";
        input.addEventListener("change", async () => {
          const file = input.files?.[0];
          if (!file) return;
          opts.onMessage(importText(slot, await file.text()) ? t("ui.menu.imported") : t("ui.menu.import_failed")); draw();
        });
        input.click();
      });
    }
  };
  draw();
}
