import { Container, Graphics, RenderTexture, Sprite, Texture, TilingSprite, type Renderer as PixiRenderer } from "pixi.js";
import { gameData } from "../data/loader.ts";
import { TILE_W } from "./iso.ts";

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
const pack = (c: [number, number, number]) => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255);
/** Meia largura em px de um circulo de 1 tile no chao isometrico (diagonal 2:1). */
const HALF_W_PER_TILE = (TILE_W / 2) * Math.SQRT2;
/** O mapa de luz e desenhado em resolucao reduzida (so gradientes suaves). */
const SCALE = 0.5;

export interface LightSpec { x: number; y: number; radius: number; color: string; alpha: number }

/** Textura de gradiente radial branco (centro 1 -> borda 0). */
function radialTexture(): Texture {
  const n = 128, cv = document.createElement("canvas"); cv.width = cv.height = n;
  const ctx = cv.getContext("2d")!, g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,0.65)"); g.addColorStop(0.7, "rgba(255,255,255,0.2)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
  return Texture.from(cv);
}

/** Nevoa ladrilhavel: ruido de valor periodico em 3 oitavas, alfa em branco. */
function fogTexture(): Texture {
  const n = 256, cv = document.createElement("canvas"); cv.width = cv.height = n;
  const ctx = cv.getContext("2d")!, img = ctx.createImageData(n, n);
  const hash = (x: number, y: number, o: number) => { let h = (x * 374761393 + y * 668265263 + o * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number, cells: number, o: number) => {
    const fx = (x / n) * cells, fy = (y / n) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0);
    const v = (ix: number, iy: number) => hash(((ix % cells) + cells) % cells, ((iy % cells) + cells) % cells, o);
    return (v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = noise(x, y, 4, 1) * 0.55 + noise(x, y, 8, 2) * 0.3 + noise(x, y, 16, 3) * 0.15;
    const a = Math.min(1, Math.max(0, (v - 0.32) * 2.2));
    const i = (y * n + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  const tex = Texture.from(cv); tex.source.style.addressMode = "repeat";
  return tex;
}

/** Iluminacao: mapa de luz (ambiente x ciclo do dia + fontes aditivas) que multiplica a tela, e neblina por regiao. */
export class Lighting {
  /** Camada de neblina (sobre o mundo, sob a luz). */
  readonly fog = new Container();
  /** Camada de luz (multiplica a tela). */
  readonly overlay: Sprite;
  private rt = RenderTexture.create({ width: 2, height: 2 });
  private scene = new Container();
  private base = new Graphics();
  private pool: Sprite[] = [];
  private glow = radialTexture();
  private layers: TilingSprite[];
  private ambient: [number, number, number] = [1, 1, 1];
  private fogColor: [number, number, number] = [1, 1, 1];
  private fogAlpha = 0;
  private fogSpeed = 0;
  private clock = 0;
  /** Luminancia final do ambiente (0 escuro, 1 claro), usada para decidir se a luz do jogador aparece. */
  luminance = 1;

  constructor(private renderer: PixiRenderer) {
    this.overlay = new Sprite(this.rt);
    this.overlay.blendMode = "multiply";
    this.overlay.scale.set(1 / SCALE);
    this.scene.addChild(this.base);
    const ft = fogTexture();
    this.layers = [0, 1].map(() => { const l = new TilingSprite({ texture: ft, width: 2, height: 2 }); this.fog.addChild(l); return l; });
    this.layers[1].tileScale.set(1.7);
  }

  update(w: number, h: number, dt: number, wx: number, wy: number, tint: number, regionId: string | null, isNight: boolean, lights: LightSpec[]): void {
    const L = gameData.lighting;
    this.clock += dt;
    const rw = Math.ceil(w * SCALE), rh = Math.ceil(h * SCALE);
    if (this.rt.width !== rw || this.rt.height !== rh) {
      const old = this.rt;
      this.rt = RenderTexture.create({ width: rw, height: rh });
      this.overlay.texture = this.rt;
      old.destroy(true);
    }

    const reg = L.regions.find((r) => r.region_id === regionId);
    const k = 1 - Math.exp(-dt * 3 / L.blend_seconds);
    const tgtAmb = rgb(reg?.ambient ?? "#ffffff"), fog = reg?.fog;
    const tgtFog = rgb(fog?.color ?? "#ffffff"), tgtA = (fog?.alpha ?? 0) * (isNight ? L.fog_night_mult : 1);
    for (let i = 0; i < 3; i++) { this.ambient[i] += (tgtAmb[i] - this.ambient[i]) * k; this.fogColor[i] += (tgtFog[i] - this.fogColor[i]) * k; }
    this.fogAlpha += (tgtA - this.fogAlpha) * k;
    this.fogSpeed += ((fog?.speed ?? 0) - this.fogSpeed) * k;

    // ambiente final = ciclo do dia x ambiente da regiao
    const t = rgb("#" + tint.toString(16).padStart(6, "0"));
    const amb: [number, number, number] = [t[0] * this.ambient[0], t[1] * this.ambient[1], t[2] * this.ambient[2]];
    this.luminance = 0.3 * amb[0] + 0.59 * amb[1] + 0.11 * amb[2];
    this.base.clear().rect(0, 0, this.rt.width, this.rt.height).fill(pack(amb));

    // fontes de luz (somam sobre o ambiente)
    lights.forEach((l, i) => {
      let s = this.pool[i];
      if (!s) { s = new Sprite(this.glow); s.anchor.set(0.5); s.blendMode = "add"; this.pool[i] = s; this.scene.addChild(s); }
      const hw = l.radius * HALF_W_PER_TILE * SCALE;
      s.visible = true; s.tint = parseInt(l.color.slice(1), 16); s.alpha = Math.min(1, l.alpha);
      s.width = hw * 2; s.height = hw; // elipse 2:1 (circulo no chao)
      s.position.set((l.x + wx) * SCALE, (l.y + wy) * SCALE);
    });
    for (let i = lights.length; i < this.pool.length; i++) this.pool[i].visible = false;
    this.renderer.render({ container: this.scene, target: this.rt, clear: true });

    // neblina: duas camadas ancoradas ao mundo, derivando em direcoes opostas
    this.fog.visible = this.fogAlpha > 0.004;
    const col = pack(this.fogColor);
    this.layers.forEach((l, i) => {
      l.width = w; l.height = h; l.tint = col;
      l.alpha = this.fogAlpha * (i === 0 ? 0.75 : 0.55) * (0.85 + 0.15 * Math.sin(this.clock * 0.25 + i * 2));
      const par = i === 0 ? 1 : 0.7, sp = this.fogSpeed * (i === 0 ? 1 : -0.6);
      l.tilePosition.set(wx * par + this.clock * sp, wy * par + this.clock * sp * 0.4);
    });
  }
}
