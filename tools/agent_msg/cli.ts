import { parseArgs } from "node:util";
import { sendMsg } from "./send.ts";

const { values } = parseArgs({ options: { to: { type: "string" }, id: { type: "string" }, task: { type: "string" }, input: { type: "string" }, output: { type: "string" } } });
if (!values.to || !values.id || !values.task) {
  console.error("uso: npm run agent-msg -- --to <agente> --id <id> --task <texto> [--input ..] [--output ..]");
  process.exit(1);
}
console.log(sendMsg(".", { to: values.to, id: values.id, task: values.task, input: values.input, output: values.output }));
