import { gameData, t } from "../data/loader.ts";
import { urlOf } from "../render/assetUrls.ts";
import { applyEffects, optionAvailable, startNode } from "../sim/dialogue.ts";
import type { GameState } from "../sim/types.ts";
import { BTN_CSS, PANEL_CSS, el, hud, setEnabled } from "./dom.ts";

/** Janela de dialogo em arvore (data/dialogues). O jogo pausa enquanto ela esta aberta. */
export class DialogueUi {
  private box = el("div", `${PANEL_CSS};left:50%;bottom:90px;transform:translateX(-50%);width:560px;display:none;font-size:14px`, hud());
  private variant = 0; private npcUid = 0; private npcId = ""; private node = "";
  isOpen = false;

  /** onAgreed: chamado ao fechar quando o NPC sem nome aceitou servir (abre a nomeacao). */
  constructor(private state: () => GameState, private onAgreed: (npcUid: number) => void) {
    addEventListener("keydown", (e) => { if (e.code === "Escape" && this.isOpen) this.close(); });
  }

  start(npcUid: number): void {
    const n = this.state().npcs.find((x) => x.uid === npcUid);
    if (!n) return;
    this.npcUid = npcUid; this.npcId = n.npcId; this.variant = n.variant;
    this.node = startNode(this.state(), gameData, gameData.dialogues[gameData.npcs[n.npcId].dialogue_id]);
    this.isOpen = true; this.box.style.display = "block"; this.render();
  }

  close(): void {
    this.isOpen = false; this.box.style.display = "none";
    const n = this.state().npcs.find((x) => x.uid === this.npcUid);
    if (n?.agreed && !gameData.npcs[n.npcId].named) this.onAgreed(n.uid);
  }

  private render(): void {
    const npc = gameData.npcs[this.npcId], dlg = gameData.dialogues[npc.dialogue_id], node = dlg.nodes[this.node];
    this.box.replaceChildren();
    const head = el("div", "display:flex;gap:12px;align-items:flex-start", this.box);
    const pid = npc.variants?.[this.variant]?.portrait_asset_id ?? npc.portrait_asset_id;
    const asset = pid ? gameData.assets[pid] : undefined;
    const url = asset?.file ? urlOf(asset.file) : undefined;
    if (url) { const img = el("img", "width:72px;height:72px;flex:none;box-sizing:border-box;border-radius:8px;background:#1d3626;border:2px solid #4a3a28;object-fit:cover;object-position:top", head) as HTMLImageElement; img.src = url; }
    else el("div", `width:72px;height:72px;flex:none;border-radius:8px;background:${asset?.placeholder_color ?? "#555"}`, head);
    const body = el("div", "flex:1", head);
    el("div", "font-weight:700;font-size:16px;margin-bottom:6px", body).textContent = t(npc.name_key);
    el("div", "line-height:1.45", body).textContent = t(node.text_key);
    const opts = el("div", "display:flex;flex-direction:column;gap:6px;margin-top:12px", this.box);
    for (const o of node.options) {
      const ok = optionAvailable(this.state(), gameData, o);
      const b = el("button", `${BTN_CSS};text-align:left;padding:6px 10px`, opts) as HTMLButtonElement;
      b.textContent = t(o.text_key); setEnabled(b, ok);
      if (!ok && o.hint_key) el("span", "margin-left:8px;color:#ffb347;font-size:12px", b).textContent = t(o.hint_key);
      b.addEventListener("click", () => {
        if (!optionAvailable(this.state(), gameData, o)) return;
        applyEffects(this.state(), gameData, this.npcUid, o.effects);
        if (o.next) { this.node = o.next; this.render(); } else this.close();
      });
    }
    el("div", "margin-top:8px;opacity:.55;font-size:11px", this.box).textContent = t("ui.dialogue.close");
  }
}
