import { gameData, t } from "../data/loader.ts";
import { abandonQuest, acceptQuest, activeQuests, boardLevel, boardNearPlayer, boardQuests, nextBoardLevel, questComplete, questProgress, targetNameKey, turnInQuest, upgradeBoard, upgradeMissing } from "../sim/quests.ts";
import type { GameState, Quest } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud, itemIcon, setEnabled } from "./dom.ts";

/** Quadro de avisos: F perto do quadro abre; aceitar, entregar e desistir. O rastreador no canto mostra as missoes aceitas. */
export class QuestUi {
  private panel = el("div", `${PANEL_CSS};right:16px;top:222px;width:400px;max-height:62%;overflow:auto;display:none`, hud());
  private prompt = el("div", "left:50%;bottom:130px;transform:translateX(-50%);padding:5px 12px;background:#17121fdd;border:1px solid #6b5a8a;border-radius:8px;font-size:14px;display:none;z-index:1", hud());
  private tracker = el("div", "left:16px;top:244px;max-width:260px;padding:6px 10px;background:#17121fb0;border:1px solid #3a3050;border-radius:8px;font-size:12px;display:none;pointer-events:none", hud());
  private key = "";
  private trackKey = "";
  isOpen = false;

  constructor(private state: () => GameState) {}

  /** F: abre/fecha; devolve true se tratou o F (perto do quadro ou painel aberto). */
  toggleNear(): boolean {
    if (this.isOpen) { this.close(); return true; }
    if (!boardNearPlayer(this.state(), gameData)) return false;
    this.isOpen = true; this.panel.style.display = "block"; this.key = "";
    return true;
  }
  close(): void { this.isOpen = false; this.panel.style.display = "none"; }

  private title(q: Quest): string { return t(gameData.quests[q.templateId].title_key); }
  private desc(q: Quest): string {
    const d = gameData.quests[q.templateId];
    return t(d.desc_key, { count: q.count, target: t(targetNameKey(gameData, d.kind, q.targetId)) });
  }

  update(busy: boolean): void {
    const s = this.state(), near = boardNearPlayer(s, gameData);
    this.prompt.textContent = t("ui.quest.prompt");
    this.prompt.style.display = near && !this.isOpen && !busy ? "block" : "none";
    if (this.isOpen && !near) this.close();
    this.updateTracker(s);
    if (!this.isOpen) return;
    const key = JSON.stringify([s.quests, s.inventory, s.buildings.length, s.questBoardLevel]);
    if (key === this.key) return;
    this.key = key; this.panel.replaceChildren();
    const head = el("div", "display:flex;justify-content:space-between;margin-bottom:6px", this.panel);
    el("b", "font-size:16px", head).textContent = t("ui.quest.title");
    const x = el("button", BTN_CSS, head) as HTMLButtonElement;
    x.textContent = t("ui.quest.close"); x.addEventListener("click", () => this.close());
    const active = activeQuests(s), lvl = boardLevel(s, gameData);
    el("div", "opacity:.75;margin-bottom:2px", this.panel).textContent = t("ui.quest.level", { name: t(lvl.name_key), size: lvl.board_size, max: lvl.max_active, mult: Math.round(lvl.reward_mult * 100) });
    this.upgradeRow(s);
    this.heading(t("ui.quest.active", { n: active.length, max: lvl.max_active }));
    if (!active.length) el("div", "opacity:.6", this.panel).textContent = t("ui.quest.none_active");
    for (const q of active) this.row(q, true);
    this.heading(t("ui.quest.board"));
    const board = boardQuests(s);
    if (!board.length) el("div", "opacity:.6", this.panel).textContent = t("ui.quest.none_board");
    for (const q of board) this.row(q, false);
    el("div", "opacity:.55;font-size:11px;margin-top:8px", this.panel).textContent = t("ui.quest.footer", { done: s.questsDone });
  }

  /** Melhoria do quadro (madeira -> pedra): beneficios do proximo nivel, custo e botao. */
  private upgradeRow(s: GameState): void {
    const next = nextBoardLevel(s, gameData);
    if (!next) { el("div", "opacity:.6;font-size:12px", this.panel).textContent = t("ui.quest.upgrade_max"); return; }
    const box = el("div", "border:1px solid #6b5a8a;border-radius:8px;padding:6px 8px;margin:6px 0", this.panel);
    el("b", "", box).textContent = t("ui.quest.upgrade_title", { name: t(next.name_key) });
    el("div", "opacity:.85", box).textContent = t("ui.quest.upgrade_gain", { size: next.board_size, max: next.max_active, mult: Math.round(next.reward_mult * 100) });
    const cost = (next.upgrade_cost ?? []).map((x) => `${x.count} ${t(gameData.items[x.item_id].name_key)}`).join(", ");
    const missing = upgradeMissing(s, gameData), row = el("div", "display:flex;align-items:center;gap:8px;margin-top:4px", box);
    el("span", `flex:1;${missing.length ? "color:#ffb347" : ""}`, row).textContent = t("ui.quest.upgrade_cost", { list: cost });
    const b = el("button", BTN_CSS, row) as HTMLButtonElement;
    b.textContent = t("ui.quest.upgrade"); setEnabled(b, missing.length === 0);
    b.addEventListener("click", () => { upgradeBoard(this.state(), gameData); this.key = ""; });
  }

  private heading(text: string): void { el("div", "font-weight:700;margin:8px 0 2px;color:#9be7ff", this.panel).textContent = text; }

  private row(q: Quest, active: boolean): void {
    const s = this.state(), d = gameData.quests[q.templateId];
    const row = el("div", "border-top:1px solid #3a3050;padding:6px 0", this.panel);
    const top = el("div", "display:flex;justify-content:space-between;gap:8px;align-items:center", row);
    el("b", "", top).textContent = this.title(q);
    const reward = el("span", "display:flex;align-items:center;gap:4px;white-space:nowrap", top);
    reward.append(itemIcon(gameData.items[gameData.balance.quests.currency_item_id].icon_asset_id ?? "", 18));
    reward.append(`${q.marks}`);
    el("div", "opacity:.85", row).textContent = this.desc(q);
    el("div", "opacity:.6;font-size:12px", row).textContent = t("ui.quest.reputation", { faction: t(gameData.factions[d.faction_id].name_key), amount: d.reputation });
    const bar = el("div", "display:flex;align-items:center;gap:8px;margin-top:4px", row);
    if (active) {
      el("span", "flex:1", bar).textContent = t("ui.quest.progress", { have: questProgress(s, gameData, q), count: q.count });
      const turn = el("button", BTN_CSS, bar) as HTMLButtonElement;
      turn.textContent = t("ui.quest.turn_in"); setEnabled(turn, questComplete(s, gameData, q));
      turn.addEventListener("click", () => { turnInQuest(this.state(), gameData, q.uid); this.key = ""; });
      const ab = el("button", BTN_CSS, bar) as HTMLButtonElement;
      ab.textContent = t("ui.quest.abandon");
      ab.addEventListener("click", () => { abandonQuest(this.state(), q.uid); this.key = ""; });
    } else {
      el("span", "flex:1", bar);
      const full = activeQuests(s).length >= boardLevel(s, gameData).max_active;
      const ac = el("button", BTN_CSS, bar) as HTMLButtonElement;
      ac.textContent = full ? t("ui.quest.full") : t("ui.quest.accept"); setEnabled(ac, !full);
      ac.addEventListener("click", () => { acceptQuest(this.state(), gameData, q.uid); this.key = ""; });
    }
  }

  /** Lista curta das missoes aceitas, sempre visivel. */
  private updateTracker(s: GameState): void {
    const active = activeQuests(s);
    const key = JSON.stringify([active, s.inventory, s.buildings.length]);
    if (key === this.trackKey) return;
    this.trackKey = key; this.tracker.replaceChildren();
    this.tracker.style.display = active.length ? "block" : "none";
    for (const q of active) {
      const done = questComplete(s, gameData, q);
      const line = el("div", `margin:2px 0;${done ? "color:#8fe39a" : ""}`, this.tracker);
      line.textContent = t(done ? "ui.quest.tracker_done" : "ui.quest.tracker", { title: this.title(q), have: questProgress(s, gameData, q), count: q.count });
    }
  }
}
