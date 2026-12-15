import type { GameData } from "../data/types.ts";
import type { InputState } from "../sim/types.ts";

/** Teclado e mouse -> InputState, com teclas lidas de data/input.json (remapeaveis). */
export class Input {
  private held = new Set<string>();
  private pressed = new Set<string>();
  mouseX = 0; mouseY = 0;

  constructor(private data: GameData, target: HTMLElement) {
    addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; // digitando (ex.: nome)
      if (e.repeat) return;
      this.held.add(e.code); this.pressed.add(e.code);
      if (e.code === "Space") e.preventDefault();
    });
    addEventListener("keyup", (e) => this.held.delete(e.code));
    addEventListener("blur", () => this.held.clear());
    target.addEventListener("mousedown", (e) => { const c = `Mouse${e.button}`; this.held.add(c); this.pressed.add(c); });
    addEventListener("mouseup", (e) => this.held.delete(`Mouse${e.button}`));
    target.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("mousemove", (e) => { this.mouseX = e.clientX; this.mouseY = e.clientY; });
  }

  private isHeld(action: string) { return (this.data.input.bindings[action] ?? []).some((c) => this.held.has(c)); }
  private wasPressed(action: string) { return (this.data.input.bindings[action] ?? []).some((c) => this.pressed.has(c)); }

  /** Le o estado do quadro; aim em coordenadas de mundo vem de quem conhece a camera. */
  /** Acao pressionada neste quadro (para UI, ex.: abrir painel). */
  peek(action: string) { return this.wasPressed(action); }

  read(aim: { x: number; y: number }): InputState {
    const s: InputState = {
      moveX: Number(this.isHeld("move_right")) - Number(this.isHeld("move_left")),
      moveY: Number(this.isHeld("move_down")) - Number(this.isHeld("move_up")),
      aimX: aim.x, aimY: aim.y,
      run: this.isHeld("run"), sneak: this.isHeld("sneak"),
      light: this.isHeld("attack_light"), heavy: this.isHeld("attack_heavy"),
      dodgePressed: this.wasPressed("dodge"), buyUpgrade: this.data.upgrades.find((u) => this.wasPressed(`buy_${u.id}`))?.id ?? null,
      slotPressed: Array.from({ length: this.data.balance.hotbar_slots }, (_, i) => i + 1).find((n) => this.wasPressed(`slot_${n}`)) ?? 0,
    };
    this.pressed.clear();
    return s;
  }
}
