import { gameData } from "../data/loader.ts";
import { urlOf } from "../render/assetUrls.ts";
export const el = (tag: string, css = "", parent?: HTMLElement) => {
  const e = document.createElement(tag); e.style.cssText = css; parent?.appendChild(e); return e;
};
export const PANEL_CSS = "background:#17121fee;border:1px solid #6b5a8a;border-radius:10px;padding:12px;pointer-events:auto;font-size:13px;z-index:2";
export const BTN_CSS = "padding:4px 10px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer;font:inherit";
export const hud = () => document.getElementById("hud")!;
export function setEnabled(b: HTMLButtonElement, on: boolean): void { b.disabled = !on; b.style.opacity = on ? "1" : "0.45"; b.style.cursor = on ? "pointer" : "default"; }
/** Ícone de item/recurso (arte aprovada via data/assets.json; sem arte, um quadrado com a cor do placeholder). */
export function itemIcon(assetId: string, size = 24): HTMLElement {
  const a = gameData.assets[assetId];
  const url = a?.file ? urlOf(a.file) : undefined;
  if (url) {
    const img = document.createElement("img");
    img.src = url; img.width = size; img.height = size; img.style.cssText = `width:${size}px;height:${size}px;image-rendering:pixelated;flex:none`;
    return img;
  }
  const box = document.createElement("span");
  box.style.cssText = `display:inline-block;width:${size - 6}px;height:${size - 6}px;margin:3px;border-radius:4px;background:${a?.placeholder_color ?? "#555"};flex:none`;
  return box;
}
