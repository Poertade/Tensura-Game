import { describe, it, expect } from "vitest";
import { mkdtempSync, cpSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateData } from "../tools/validate_data/validate.ts";
import { sendMsg } from "../tools/agent_msg/send.ts";

const repo = join(import.meta.dirname, "..");
function copyRepoData() {
  const d = mkdtempSync(join(tmpdir(), "tensura-"));
  for (const f of ["schemas", "data"]) cpSync(join(repo, f), join(d, f), { recursive: true });
  return d;
}

describe("validate_data", () => {
  it("os dados do repositorio sao validos", () => {
    expect(validateData(repo)).toEqual([]);
  });
  it("detecta chave de texto ausente, referencia quebrada e campo invalido", () => {
    const d = copyRepoData();
    writeFileSync(join(d, "data/enemies/bad.json"), JSON.stringify({
      id: "bad", name_key: "enemy.bad.name", stats: { hp: 0, speed: 1 },
      attacks: [{ id: "x", damage: 1, type: "physical" }], ep_value: 1, asset_id: "nope",
    }));
    const errs = validateData(d).join("\n");
    rmSync(d, { recursive: true });
    expect(errs).toContain('chave de texto ausente "enemy.bad.name"');
    expect(errs).toContain('referencia quebrada para assets "nope"');
    expect(errs).toContain("/stats/hp");
  });
  it("detecta id diferente do nome do arquivo", () => {
    const d = copyRepoData();
    writeFileSync(join(d, "data/enemies/other.json"), JSON.stringify({
      id: "goblin_scout", name_key: "enemy.goblin_scout.name", stats: { hp: 1, speed: 1 },
      attacks: [{ id: "x", damage: 1, type: "physical" }], ep_value: 1,
    }));
    const errs = validateData(d).join("\n");
    rmSync(d, { recursive: true });
    expect(errs).toContain("id duplicado");
    expect(errs).toContain("nome do arquivo");
  });
});

describe("agent_msg", () => {
  it("cria a tarefa e recusa duplicata", () => {
    const d = mkdtempSync(join(tmpdir(), "tensura-"));
    const f = sendMsg(d, { to: "programador", id: "T-1", task: "x" });
    expect(f).toContain("tasks/programador/T-1.md");
    expect(() => sendMsg(d, { to: "programador", id: "T-1", task: "x" })).toThrow();
    rmSync(d, { recursive: true });
  });
});
