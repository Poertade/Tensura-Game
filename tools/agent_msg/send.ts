import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export type Msg = { to: string; id: string; task: string; input?: string; output?: string };

/** Grava uma tarefa curta e estruturada em tasks/<agente>/<id>.md. */
export function sendMsg(root: string, m: Msg): string {
  if (!/^[a-z][a-z0-9_-]*$/.test(m.to)) throw new Error(`agente invalido: ${m.to}`);
  if (!/^[A-Za-z0-9_-]+$/.test(m.id)) throw new Error(`id invalido: ${m.id}`);
  const dir = join(root, "tasks", m.to);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${m.id}.md`);
  if (existsSync(file)) throw new Error(`ja existe: ${file}`);
  writeFileSync(file, `id: ${m.id}\ntarefa: ${m.task}\nentrada: ${m.input ?? "-"}\nsaida_esperada: ${m.output ?? "-"}\nstatus: aberta\n`);
  return file;
}
