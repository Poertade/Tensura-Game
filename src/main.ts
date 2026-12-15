import { gameData, t } from "./data/loader.ts";
import { Input } from "./input/input.ts";
import { Renderer } from "./render/renderer.ts";
import { createState, step } from "./sim/step.ts";
import { formatNumber } from "./sim/numbers.ts";
import { Hud } from "./ui/hud.ts";
import { VillageUi } from "./ui/village.ts";
import { DialogueUi } from "./ui/dialogue.ts";
import { NamingUi } from "./ui/naming.ts";
import { FollowersUi } from "./ui/followers.ts";
import { followerName } from "./sim/followers.ts";
import { regionAt } from "./sim/worldgen.ts";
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
  const village = new VillageUi(() => state);
  const naming = new NamingUi(() => state, (r) => {
    const lost = r.lost ? ` ${t("ui.name.lost", { pct: Math.round(r.lost.fraction * 100), stat: t(`ui.name.stat.${r.lost.stat}`) })}` : "";
    followers.toast(t("ui.name.done", { name: followerName(r.follower, t, gameData) }) + lost);
  });
  const dialogue = new DialogueUi(() => state, (uid) => naming.start({ kind: "npc", uid }));
  const followers = new FollowersUi(() => state, { busy: () => dialogue.isOpen || naming.isOpen, dialogue: (uid) => dialogue.start(uid), naming: (ref) => naming.start(ref) });
  if (import.meta.env.DEV) (window as any).__tensura = { state }; // ganchos para testes no navegador
  let acc = 0, lastRegion = "";

  renderer.app.ticker.add((tk) => {
    const frame = Math.min(0.1, tk.deltaMS / 1000);
    acc += frame;
    while (acc >= STEP) {
      if (dialogue.isOpen || naming.isOpen) { input.read(renderer.screenToWorld(input.mouseX, input.mouseY)); acc = 0; break; } // jogo pausado
      if (input.peek("toggle_skills")) hud.toggleSkills();
      if (input.peek("followers_menu")) followers.toggle();
      if (input.peek("interact")) followers.interact();
      if (input.peek("cycle_stance")) followers.cycle();
      if (input.peek("clear_selection")) followers.clearSelection();
      if (input.peek("inventory")) village.toggleInventory();
      if (input.peek("crafting_menu")) village.toggleCrafting();
      if (input.peek("build_menu")) village.toggleBuild();
      const aim = renderer.screenToWorld(input.mouseX, input.mouseY);
      if (input.peek("command")) followers.order(aim.x, aim.y);
      if (input.peek("select_follower")) followers.selectNear(aim.x, aim.y);
      const building = village.selected !== null;
      if (building && (input.peek("cancel_build") || input.peek("attack_heavy"))) village.cancelBuild();
      else if (building && input.peek("attack_light")) village.tryPlace(village.ghostAt(aim.x, aim.y));
      const inp = input.read(aim);
      if (building) { inp.light = false; inp.heavy = false; }
      step(state, inp, STEP, gameData);
      acc -= STEP;
    }
    const aimNow = renderer.screenToWorld(input.mouseX, input.mouseY);
    renderer.render(state, frame, (e) => t("ui.hud.kill", { ep: formatNumber(e.ep) }), (e) => {
      if (e.type === "gather") return t("ui.gather.got", { count: e.count, item: t(gameData.items[e.itemId].name_key) });
      if (e.type === "need_tool") return t(e.tool === "axe" ? "ui.gather.need_axe" : "ui.gather.need_pickaxe");
      if (e.type === "follower_down") return t("ui.follow.down_float");
      if (e.type === "follower_back") return t("ui.follow.back_float");
      if (e.type === "tool_broke") return t("ui.tool.broke", { item: t(gameData.items[e.itemId].name_key) });
      return null;
    }, village.ghostAt(aimNow.x, aimNow.y), { selected: followers.selected });
    const region = regionAt(gameData.maps[gameData.balance.start_map], state.player.x, state.player.y);
    if (region && region.id !== lastRegion) { if (lastRegion) followers.toast(t("ui.region.enter", { name: t(region.name_key) })); lastRegion = region.id; }
    hud.update();
    village.update();
    followers.update();
  });
}

main();
