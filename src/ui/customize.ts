import { gameData, t } from "../data/loader.ts";
import type { Appearance } from "../data/types.ts";
import { urlOf } from "../render/assetUrls.ts";
import { characterLayers } from "../render/character.ts";
import { defaultAppearance } from "../sim/step.ts";

const DIRS = ["s", "e", "n", "w"] as const;
const images = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(file: string): Promise<HTMLImageElement | null> {
  let p = images.get(file);
  if (!p) {
    const url = urlOf(file);
    p = url ? new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; }) : Promise.resolve(null);
    images.set(file, p);
  }
  return p;
}

/** Desenha o personagem em camadas num canvas (multiplicacao de cor, como o Pixi sprite.tint). */
async function drawCharacter(canvas: HTMLCanvasElement, raceId: string, a: Appearance, dir: (typeof DIRS)[number]): Promise<void> {
  const ctx = canvas.getContext("2d")!;
  const tmp = document.createElement("canvas"); tmp.width = canvas.width; tmp.height = canvas.height;
  const tctx = tmp.getContext("2d")!;
  const off: { img: HTMLImageElement; tint: string | null; alpha: number }[] = [];
  for (const l of characterLayers(gameData, raceId, a)) {
    const asset = gameData.assets[l.assetId];
    const file = asset.directions?.[dir] ?? asset.file;
    const img = file ? await loadImage(file) : null;
    if (img) off.push({ img, tint: l.tint, alpha: l.alpha });
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const l of off) {
    tctx.globalCompositeOperation = "source-over";
    tctx.clearRect(0, 0, tmp.width, tmp.height);
    tctx.drawImage(l.img, 0, 0, tmp.width, tmp.height);
    if (l.tint) {
      tctx.globalCompositeOperation = "multiply"; tctx.fillStyle = l.tint; tctx.fillRect(0, 0, tmp.width, tmp.height);
      tctx.globalCompositeOperation = "destination-in"; tctx.drawImage(l.img, 0, 0, tmp.width, tmp.height);
    }
    ctx.globalAlpha = l.alpha; ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1;
  }
}

/** Editor de aparencia (cabelo e tom de pele); resolve com as escolhas. `?race=` na URL pula a tela. */
export function customize(raceId: string): Promise<Appearance> {
  const a = defaultAppearance(gameData, raceId);
  if (new URLSearchParams(location.search).get("race")) return Promise.resolve(a);
  const race = gameData.races[raceId], ap = gameData.appearance;
  return new Promise((resolve) => {
    const root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;background:#0d0b10f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:10";
    const mk = (parent: HTMLElement, css: string, text?: string) => { const d = document.createElement("div"); d.style.cssText = css; if (text) d.textContent = text; parent.appendChild(d); return d; };
    mk(root, "font-size:26px;font-weight:700", t("ui.custom.title", { race: t(race.name_key) }));

    const previews = mk(root, "display:flex;gap:10px");
    const canvases = DIRS.map(() => {
      const c = document.createElement("canvas"); c.width = 154; c.height = 230;
      c.style.cssText = "width:154px;height:230px;background:#1b1626;border:1px solid #4a3d66;border-radius:8px";
      previews.appendChild(c); return c;
    });
    const redraw = () => canvases.forEach((c, i) => void drawCharacter(c, raceId, a, DIRS[i]));

    const group = (label: string, items: { id: string; text: string; color?: string }[], get: () => string, set: (id: string) => void) => {
      const row = mk(root, "display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:760px");
      mk(row, "width:110px;opacity:.8;text-align:right", label);
      const btns: { id: string; el: HTMLElement }[] = [];
      for (const it of items) {
        const b = document.createElement("button");
        b.title = it.text;
        b.style.cssText = it.color
          ? `width:30px;height:30px;border-radius:50%;background:${it.color};border:2px solid #4a3d66;cursor:pointer`
          : "padding:5px 10px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer";
        if (!it.color) b.textContent = it.text;
        b.addEventListener("click", () => { set(it.id); refresh(); redraw(); });
        row.appendChild(b); btns.push({ id: it.id, el: b });
      }
      const refresh = () => btns.forEach((x) => { x.el.style.outline = x.id === get() ? "2px solid #9be7ff" : "none"; });
      refresh();
    };
    group(t("ui.custom.hair_style"), ap.hair_styles.map((h) => ({ id: h.id, text: t(h.name_key) })), () => a.hair_style, (id) => (a.hair_style = id));
    group(t("ui.custom.hair_color"), ap.hair_colors.map((c) => ({ id: c.id, text: t(c.name_key), color: c.color })), () => a.hair_color, (id) => (a.hair_color = id));
    const tones = race.appearance.skin_tones.map((id) => ap.skin_tones.find((s) => s.id === id)!);
    group(t("ui.custom.skin_tone"), tones.map((c) => ({ id: c.id, text: t(c.name_key), color: c.color })), () => a.skin_tone, (id) => (a.skin_tone = id));

    const go = document.createElement("button");
    go.style.cssText = "margin-top:8px;padding:10px 22px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer;font-size:15px";
    go.textContent = t("ui.custom.start");
    go.addEventListener("click", () => { root.remove(); resolve({ ...a }); });
    root.appendChild(go);
    document.body.appendChild(root);
    redraw();
  });
}
