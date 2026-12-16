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
import { followerName, interactTarget } from "./sim/followers.ts";
import { regionAt } from "./sim/worldgen.ts";
import { customize } from "./ui/customize.ts";
import { pickRace } from "./ui/raceSelect.ts";
import { showTitle } from "./ui/title.ts";
import { PauseMenu } from "./ui/menu.ts";
import { MapUi } from "./ui/map.ts";
import { StorageUi } from "./ui/storage.ts";
import { ReputationUi } from "./ui/reputation.ts";
import { BossUi } from "./ui/boss.ts";
import { QuestUi } from "./ui/quests.ts";
import { tierOf } from "./sim/reputation.ts";
import { loadSlot, writeSlot } from "./ui/saves.ts";
import type { GameState } from "./sim/types.ts";

const PENDING_LOAD = "tensura.load";
const repText = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n * 10) / 10}`;

const STEP = 1 / 60;

async function main(): Promise<void> {
  document.title = t("ui.game.title");
  const renderer = new Renderer();
  await renderer.init();
  const input = new Input(gameData, renderer.app.canvas);
  // Carregar durante o jogo recarrega a pagina com o slot pendente (o renderer nao precisa trocar de estado).
  const pending = sessionStorage.getItem(PENDING_LOAD);
  sessionStorage.removeItem(PENDING_LOAD);
  let loaded: GameState | null = null;
  if (pending) { try { loaded = loadSlot(pending); } catch { /* cai na tela inicial */ } }
  if (!loaded && !new URLSearchParams(location.search).get("race")) loaded = await showTitle();
  let state: GameState;
  if (loaded) state = loaded;
  else { const raceId = await pickRace(); state = createState(gameData, raceId, await customize(raceId)); }
  const hud = new Hud(() => state);
  const village = new VillageUi(() => state);
  const naming = new NamingUi(() => state, (r) => {
    const lost = r.lost ? ` ${t("ui.name.lost", { pct: Math.round(r.lost.fraction * 100), stat: t(`ui.name.stat.${r.lost.stat}`) })}` : "";
    followers.toast(t("ui.name.done", { name: followerName(r.follower, t, gameData) }) + lost);
  });
  const dialogue = new DialogueUi(() => state, (uid) => naming.start({ kind: "npc", uid }));
  const followers = new FollowersUi(() => state, { busy: () => dialogue.isOpen || naming.isOpen, dialogue: (uid) => dialogue.start(uid), naming: (ref) => naming.start(ref) });
  const menu = new PauseMenu(() => state, {
    load: (slot) => { sessionStorage.setItem(PENDING_LOAD, slot); location.reload(); },
    toTitle: () => { writeSlot("auto", state); location.reload(); },
  });
  const mapUi = new MapUi(() => state);
  const storage = new StorageUi(() => state);
  const reputation = new ReputationUi(() => state);
  const bossUi = new BossUi(() => state);
  const quests = new QuestUi(() => state);
  if (import.meta.env.DEV) (window as any).__tensura = { get state() { return state; } }; // ganchos para testes no navegador
  let acc = 0, lastRegion = "", saveTimer = 0, escModal = false;
  const autosave = () => { saveTimer = 0; if (!writeSlot("auto", state)) followers.toast(t("ui.menu.save_failed")); };
  addEventListener("pagehide", () => writeSlot("auto", state));
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") writeSlot("auto", state); });
  // Esc que fechou um dialogo/nomeacao nao deve abrir o menu no mesmo quadro.
  addEventListener("keydown", (e) => { if (e.code === "Escape") escModal = dialogue.isOpen || naming.isOpen; }, true);

  renderer.app.ticker.add((tk) => {
    const frame = Math.min(0.1, tk.deltaMS / 1000);
    acc += frame;
    while (acc >= STEP) {
      if (input.peek("menu")) {
        if (mapUi.fullOpen) mapUi.closeFull();
        else if (menu.isOpen) menu.close();
        else if (!escModal && !dialogue.isOpen && !naming.isOpen && village.selected === null) menu.open();
        escModal = false;
      }
      if (input.peek("world_map") && !menu.isOpen && !dialogue.isOpen && !naming.isOpen) mapUi.toggleFull();
      if (dialogue.isOpen || naming.isOpen || menu.isOpen || mapUi.fullOpen) { input.read(renderer.screenToWorld(input.mouseX, input.mouseY)); acc = 0; break; } // jogo pausado
      if (input.peek("toggle_skills")) hud.toggleSkills();
      if (input.peek("followers_menu")) followers.toggle();
      if (input.peek("interact") && !followers.interact() && !quests.toggleNear()) storage.toggleNear();
      if (input.peek("cycle_stance")) followers.cycle();
      if (input.peek("clear_selection")) followers.clearSelection();
      if (input.peek("reputation")) reputation.toggle();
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
      for (const ev of state.events) {
        if (ev.type === "event_started") followers.toast(t(gameData.events[ev.eventId].announce_key));
        else if (ev.type === "boss_phase") { const k = gameData.enemies[ev.bossId].boss!.phases[ev.phase].announce_key; if (k) followers.toast(t(k)); }
        else if (ev.type === "quest_board_upgraded") followers.toast(t("ui.quest.upgraded", { name: t(gameData.balance.quests.levels[ev.level].name_key) }));
        else if (ev.type === "quest_done") followers.toast(t("ui.quest.done", { marks: ev.marks }));
        else if (ev.type === "boss_down") followers.toast(t("ui.boss.down", { name: t(gameData.enemies[ev.bossId].name_key) }));
        else if (ev.type === "reputation") followers.toast(t("ui.rep.changed", { name: t(gameData.factions[ev.factionId].name_key), amount: repText(ev.amount), tier: t(`ui.rep.tier.${tierOf(gameData, ev.value)}`) }));
      }
      acc -= STEP;
    }
    const aimNow = renderer.screenToWorld(input.mouseX, input.mouseY);
    renderer.render(state, frame, (e) => t("ui.hud.kill", { ep: formatNumber(e.ep) }), (e) => {
      if (e.type === "gather") return t("ui.gather.got", { count: e.count, item: t(gameData.items[e.itemId].name_key) });
      if (e.type === "need_tool") return t(e.stronger ? "ui.gather.need_stronger" : e.tool === "axe" ? "ui.gather.need_axe" : "ui.gather.need_pickaxe");
      if (e.type === "follower_down") return t("ui.follow.down_float");
      if (e.type === "follower_back") return t("ui.follow.back_float");
      if (e.type === "reputation") return t("ui.rep.float", { name: t(gameData.factions[e.factionId].name_key), amount: repText(e.amount) });
      if (e.type === "tool_broke") return t("ui.tool.broke", { item: t(gameData.items[e.itemId].name_key) });
      return null;
    }, village.ghostAt(aimNow.x, aimNow.y), { selected: followers.selected });
    const region = regionAt(gameData.maps[gameData.balance.start_map], state.player.x, state.player.y);
    if (region && region.id !== lastRegion) { if (lastRegion) followers.toast(t("ui.region.enter", { name: t(region.name_key) })); lastRegion = region.id; }
    if (!menu.isOpen && (saveTimer += frame) >= gameData.balance.save.autosave_seconds) autosave();
    hud.update();
    reputation.update();
    bossUi.update();
    mapUi.update();
    village.update();
    followers.update();
    quests.update(dialogue.isOpen || naming.isOpen || interactTarget(state, gameData) !== null);
    storage.update(dialogue.isOpen || naming.isOpen || interactTarget(state, gameData) !== null);
  });
}

main();
