import { gameData, t } from "../data/loader.ts";
import type { StatId } from "../data/types.ts";

const STATS: StatId[] = ["hp", "mp", "ap"];
const num = (n: number) => String(Math.round(n * 100) / 100);

/** Tela de escolha de raca; resolve com o id. `?race=<id>` na URL pula a tela (desenvolvimento). */
export function pickRace(): Promise<string> {
  const forced = new URLSearchParams(location.search).get("race");
  if (forced && gameData.races[forced]) return Promise.resolve(forced);
  return new Promise((resolve) => {
    const root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;background:#0d0b10f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:10";
    const title = document.createElement("div");
    title.style.cssText = "font-size:28px;font-weight:700";
    title.textContent = t("ui.race.title");
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:16px;flex-wrap:wrap;justify-content:center";
    root.append(title, row);
    for (const r of Object.values(gameData.races)) {
      const card = document.createElement("div");
      card.style.cssText = "width:280px;background:#17121f;border:1px solid #6b5a8a;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px;font-size:13px";
      const line = (txt: string, css = "") => { const d = document.createElement("div"); d.style.cssText = css; d.textContent = txt; card.appendChild(d); };
      line(t(r.name_key), "font-size:20px;font-weight:700");
      line(t(r.description_key), "opacity:.9");
      line(t("ui.race.stats", Object.fromEntries(STATS.map((k) => [k, num(r.base_multipliers[k])]))), "color:#9be7ff");
      line(t("ui.race.buy", Object.fromEntries(STATS.flatMap((k) => [[`${k}_cost`, num(r.purchase[k].cost)], [`${k}_gain`, num(r.purchase[k].gain)]]))), "opacity:.8");
      const skills = r.starting_skills.map((id) => t(gameData.skills[id].name_key)).join(", ") || t("ui.race.none");
      line(t("ui.race.skills", { skills }), "opacity:.8");
      const res = Object.entries(r.resistance_points ?? {}).map(([k, v]) => `${t(`ui.damage_type.${k}`)} +${v}`).join(", ") || t("ui.race.none");
      line(t("ui.race.resist", { list: res }), "opacity:.8");
      const btn = document.createElement("button");
      btn.style.cssText = "margin-top:auto;padding:8px;background:#2a2238;color:#e8e2f0;border:1px solid #6b5a8a;border-radius:6px;cursor:pointer";
      btn.textContent = t("ui.race.pick", { name: t(r.name_key) });
      btn.addEventListener("click", () => { root.remove(); resolve(r.id); });
      card.appendChild(btn);
      row.appendChild(card);
    }
    document.body.appendChild(root);
  });
}
