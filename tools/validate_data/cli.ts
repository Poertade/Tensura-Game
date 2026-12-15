import { resolve } from "node:path";
import { validateData } from "./validate.ts";

const errors = validateData(resolve(process.argv[2] ?? "."));
if (errors.length) {
  console.error(errors.map((e) => `x ${e}`).join("\n"));
  console.error(`\n${errors.length} erro(s) nos dados.`);
  process.exit(1);
}
console.log("Dados ok.");
