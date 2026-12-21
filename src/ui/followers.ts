import { gameData, t } from "../data/loader.ts";
import {
  command, cycleStance, evolveFollower, evolveInfo, followerName, followerNear, housingCapacity, housingUsed,
  interactTarget, setStance, unitDef,
} from "../sim/followers.ts";
import { setJob, setJobRecipe } from "../sim/jobs.ts";
import type { GameState, Stance } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud, setEnabled } from "./dom.ts";

/** Painel de subordinados (P), selecao, ordens estilo RTS e a dica de interacao (F). */
export class FollowersUi {
  private panel = el("div", `${PANEL_CSS};left:16px;top:260px;width:320px;max-height:55%;overflow:auto;display:none`, hud());
  private prompt = el("div", "left:50%;bottom:130px;transform:translateX(-50%);padding:5px 12px;background:#17121fdd;border:1px solid #6b5a8a;border-radius:8px;font-size:14px;display:none;z-index:1", hud());
  private toastEl = el("div", "left:50%;top:70px;transform:translateX(-50%);padding:5px 14px;background:#17121fee;border:1px solid #9be7ff;border-radius:8px;display:none", hud());
  private toastTimer = 0;
  private key = "";
  selected = new Set<number>();

  constructor(private state: () => GameState, private open: { busy: () => boolean; dialogue: (uid: number) => void; naming: (ref: { kind: "enemy" | "npc"; uid: number }) => void }) {}

  toggle(): void { this.panel.style.display = this.panel.style.display === "block" ? "none" : "block"; this.key = ""; }

  toast(text: string): void {
    this.toastEl.textContent = text; this.toastEl.style.display = "block";
    clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => (this.toastEl.style.display = "none"), 1800);
  }

  /** Ids selecionados que ainda existem; null = todos (nenhuma selecao). */
  private ids(): number[] | null {
    const alive = this.state().followers.map((f) => f.uid);
    const sel = [...this.selected].filter((id) => alive.includes(id));
    this.selected = new Set(sel);
    return sel.length ? sel : null;
  }

  /** true se havia alguem para falar/nomear. */
  interact(): boolean {
    const tg = interactTarget(this.state(), gameData);
    if (!tg) return false;
    if (tg.action === "talk") this.open.dialogue(tg.uid); else this.open.naming({ kind: tg.kind, uid: tg.uid });
    return true;
  }

  cycle(): void {
    const s = this.state(), next = cycleStance(s, gameData, this.ids());
    if (next) this.toast(t("ui.follow.stance_set", { stance: t(`ui.follow.stance.${next}`) }));
  }
  order(x: number, y: number): void {
    const r = command(this.state(), gameData, this.ids(), x, y);
    if (r) this.toast(t(r === "focus" ? "ui.follow.order_focus" : "ui.follow.order_move"));
  }
  selectNear(x: number, y: number): void {
    const f = followerNear(this.state(), gameData, x, y);
    if (!f) return;
    if (!this.selected.delete(f.uid)) this.selected.add(f.uid);
  }
  clearSelection(): void { this.selected.clear(); }

  update(): void {
    const s = this.state(), tg = this.open.busy() ? null : interactTarget(s, gameData);
    if (tg) {
      const name = tg.kind === "npc" ? t(gameData.npcs[s.npcs.find((n) => n.uid === tg.uid)!.npcId].name_key) : t(gameData.enemies[s.enemies.find((e) => e.uid === tg.uid)!.defId].name_key);
      this.prompt.textContent = t(tg.action === "talk" ? "ui.interact.talk" : "ui.interact.name", { name });
      this.prompt.style.display = "block";
    } else this.prompt.style.display = "none";

    if (this.panel.style.display !== "block") return;
    const key = JSON.stringify([s.followers.map((f) => [f.uid, Math.ceil(f.hp), f.stance, f.state, f.defId, f.job, f.jobRecipe, f.homeUid, f.work?.status]), [...this.selected], s.ep.toString(), housingUsed(s), housingCapacity(s, gameData)]);
    if (key === this.key) return;
    this.key = key; this.panel.replaceChildren();
    el("div", "font-weight:700;font-size:16px;margin-bottom:4px", this.panel).textContent = t("ui.follow.title");
    el("div", "opacity:.8;margin-bottom:6px", this.panel).textContent = t("ui.follow.housing", { used: housingUsed(s), cap: housingCapacity(s, gameData) });
    el("div", "opacity:.65;font-size:12px;margin-bottom:6px", this.panel).textContent = t("ui.follow.help");
    if (this.selected.size) el("div", "color:#9be7ff;margin-bottom:6px", this.panel).textContent = t("ui.follow.selection", { count: this.selected.size });
    if (!s.followers.length) el("div", "opacity:.6", this.panel).textContent = t("ui.follow.empty");
    for (const f of s.followers) {
      const def = unitDef(gameData, f.defId), sel = this.selected.has(f.uid);
      const row = el("div", `border-top:1px solid #3a3050;padding:6px 4px;${sel ? "background:#2a2238" : ""}`, this.panel);
      const head = el("div", "display:flex;justify-content:space-between;gap:8px", row);
      const nm = followerName(f, t, gameData), kind = t(def.name_key);
      el("b", "", head).textContent = nm === kind ? nm : `${nm} · ${kind}`;
      const pick = el("button", BTN_CSS, head) as HTMLButtonElement;
      pick.textContent = t(sel ? "ui.follow.selected" : "ui.follow.select");
      pick.addEventListener("click", () => { if (!this.selected.delete(f.uid)) this.selected.add(f.uid); this.key = ""; });
      el("div", "opacity:.85", row).textContent = f.state === "down" ? t("ui.follow.down") : t("ui.follow.hp", { hp: Math.ceil(f.hp), max: def.stats.hp });
      const bar = el("div", "display:flex;gap:6px;margin-top:4px;flex-wrap:wrap", row);
      for (const st of ["follow", "hold", "home"] as Stance[]) {
        const b = el("button", `${BTN_CSS};${f.stance === st ? "border-color:#9be7ff" : ""}`, bar) as HTMLButtonElement;
        b.textContent = t(`ui.follow.stance.${st}`);
        b.addEventListener("click", () => { setStance(this.state(), gameData, [f.uid], st); this.key = ""; });
      }
      this.jobControls(row, f);
      const ev = evolveInfo(s, gameData, f);
      if (ev) {
        const b = el("button", BTN_CSS, bar) as HTMLButtonElement;
        b.textContent = t("ui.follow.evolve", { cost: ev.cost }); setEnabled(b, ev.ok);
        b.title = t("ui.follow.evolve_to", { name: t(unitDef(gameData, ev.to).name_key) });
        b.addEventListener("click", () => { evolveFollower(this.state(), gameData, f.uid); this.key = ""; });
      }
    }
  }

  /** Escolha de trabalho (e receita do artesao) com a situacao atual. */
  private jobControls(row: HTMLElement, f: GameState["followers"][number]): void {
    const jobs = Object.values(gameData.jobs);
    if (!jobs.length) return;
    const line = el("div", "display:flex;gap:6px;margin-top:4px;align-items:center;flex-wrap:wrap", row);
    el("span", "opacity:.8", line).textContent = t("ui.job.label");
    const mk = (parent: HTMLElement, opts: { value: string; label: string }[], value: string, on: (v: string) => void, enabled = true) => {
      const sel = el("select", "background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;padding:3px;font:inherit", parent) as HTMLSelectElement;
      for (const o of opts) { const op = document.createElement("option"); op.value = o.value; op.textContent = o.label; sel.appendChild(op); }
      sel.value = value; sel.disabled = !enabled; sel.style.opacity = enabled ? "1" : "0.5";
      sel.addEventListener("change", () => { on(sel.value); this.key = ""; });
    };
    const noHome = f.homeUid === null;
    mk(line, [{ value: "", label: t("ui.job.none") }, ...jobs.map((j) => ({ value: j.id, label: t(j.name_key) }))], f.job ?? "", (v) => {
      setJob(this.state(), gameData, f.uid, v || null);
      this.toast(v ? t("ui.job.assigned", { name: followerName(f, t, gameData), job: t(gameData.jobs[v].name_key) }) : t("ui.job.cleared", { name: followerName(f, t, gameData) }));
    }, !noHome || !!f.job);
    const jd = f.job ? gameData.jobs[f.job] : null;
    if (jd?.kind === "craft") {
      el("span", "opacity:.8", line).textContent = t("ui.job.recipe");
      mk(line, jd.recipe_ids!.map((id) => ({ value: id, label: t(gameData.items[gameData.recipes[id].output.item_id].name_key) })), f.jobRecipe ?? jd.recipe_ids![0], (v) => setJobRecipe(this.state(), gameData, f.uid, v));
    }
    const status = noHome ? "ui.job.needs_home" : !jd ? null
      : jd.kind === "heal" ? null
      : f.work?.status === "night" ? "ui.job.night" : f.work?.status === "danger" ? "ui.job.danger" : f.work?.status === "no_chest" ? "ui.job.no_chest"
      : f.work?.status === "no_materials" ? "ui.job.no_materials" : f.work?.status === "no_station" ? "ui.job.no_station" : "ui.job.working";
    if (status) el("div", "width:100%;font-size:12px;opacity:.75", row).textContent = t(status, { job: jd ? t(jd.name_key) : "" });
  }
}
