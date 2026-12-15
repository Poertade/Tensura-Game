import { gameData, t } from "./data/loader.ts";
import { Input } from "./input/input.ts";
import { Renderer } from "./render/renderer.ts";
import { createState, step } from "./sim/step.ts";
import { formatNumber } from "./sim/numbers.ts";
import { Hud } from "./ui/hud.ts";
import { customize } from "./ui/customize.ts";
import { pickRace } from "./ui/raceSelect.ts";

const STEP = 1 / 60;

async function main(): Promise<void> {
  document.title = t("ui.game.title");
  const renderer = new Renderer();
  await renderer.init();
  const input = new Input(gameData, renderer.app.canvas);
  const raceId = await pickRace();
  const state = createState(gameData, raceId, await customize(raceId));
  const hud = new Hud(() => state);
  if (import.meta.env.DEV) (window as any).__tensura = { state }; // ganchos para testes no navegador
  let acc = 0;

  renderer.app.ticker.add((tk) => {
    const frame = Math.min(0.1, tk.deltaMS / 1000);
    acc += frame;
    while (acc >= STEP) {
      if (input.peek("toggle_skills")) hud.toggleSkills();
      const aim = renderer.screenToWorld(input.mouseX, input.mouseY);
      step(state, input.read(aim), STEP, gameData);
      acc -= STEP;
    }
    renderer.render(state, frame, (e) => t("ui.hud.kill", { ep: formatNumber(e.ep) }));
    hud.update();
  });
}

main();
