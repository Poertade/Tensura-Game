export const el = (tag: string, css = "", parent?: HTMLElement) => {
  const e = document.createElement(tag); e.style.cssText = css; parent?.appendChild(e); return e;
};
export const PANEL_CSS = "background:#17121fee;border:1px solid #6b5a8a;border-radius:10px;padding:12px;pointer-events:auto;font-size:13px";
export const BTN_CSS = "padding:4px 10px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer;font:inherit";
export const hud = () => document.getElementById("hud")!;
export function setEnabled(b: HTMLButtonElement, on: boolean): void { b.disabled = !on; b.style.opacity = on ? "1" : "0.45"; b.style.cursor = on ? "pointer" : "default"; }
