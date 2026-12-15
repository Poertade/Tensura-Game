import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import Ajv from "ajv";

type Manifest = {
  shared: string[];
  singles: { file: string; schema: string; registers?: Record<string, string> }[];
  collections: { name: string; glob: string; schema: string; also_registers?: string[] }[];
  text: { dir: string };
};

const readJson = (p: string): any => JSON.parse(readFileSync(p, "utf8"));

/** Lista arquivos de um glob simples "dir/*.json". */
function listGlob(root: string, glob: string): string[] {
  const idx = glob.lastIndexOf("/");
  const dir = join(root, glob.slice(0, idx));
  const ext = glob.slice(idx + 2); // "*.json" -> ".json"
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(ext)).sort().map((f) => join(dir, f));
}

/**
 * Valida todos os dados do jogo: schema, ids unicos, referencias (x-ref)
 * e chaves de texto (x-text-key). Retorna a lista de erros (vazia = ok).
 */
export function validateData(root: string): string[] {
  const errors: string[] = [];
  const manifest: Manifest = readJson(join(root, "schemas/manifest.json"));

  const ajv = new Ajv({ allErrors: true, strict: true });
  const textRefs: { file: string; path: string; key: string }[] = [];
  const idRefs: { file: string; path: string; target: string; id: string }[] = [];
  let currentFile = "";
  ajv.addKeyword({
    keyword: "x-text-key",
    validate: (_s: unknown, data: unknown, _ps: unknown, ctx?: { instancePath: string }) => {
      textRefs.push({ file: currentFile, path: ctx?.instancePath ?? "", key: String(data) });
      return true;
    },
  });
  ajv.addKeyword({
    keyword: "x-ref",
    validate: (target: string, data: unknown, _ps: unknown, ctx?: { instancePath: string }) => {
      idRefs.push({ file: currentFile, path: ctx?.instancePath ?? "", target, id: String(data) });
      return true;
    },
  });

  for (const f of manifest.shared) ajv.addSchema(readJson(join(root, "schemas", f)));
  const compile = (schemaFile: string) => ajv.compile(readJson(join(root, "schemas", schemaFile)));
  const check = (validate: ReturnType<typeof compile>, file: string, data: unknown) => {
    currentFile = file;
    if (!validate(data)) {
      for (const e of validate.errors ?? []) errors.push(`${file}${e.instancePath}: ${e.message}`);
    }
  };

  // ids existentes por alvo de referencia
  const ids = new Map<string, Set<string>>();

  for (const s of manifest.singles) {
    const p = join(root, s.file);
    if (!existsSync(p)) { errors.push(`${s.file}: arquivo ausente`); continue; }
    const data = readJson(p);
    check(compile(s.schema), s.file, data);
    for (const [target, key] of Object.entries(s.registers ?? {})) {
      if (Array.isArray(data[key])) ids.set(target, new Set(data[key].map((a: { id: string }) => a.id)));
    }
    if (s.file === "data/assets.json" && Array.isArray(data.assets)) {
      for (const a of data.assets) {
        for (const f of [a.file, ...Object.values(a.directions ?? {})] as (string | undefined)[]) {
          if (f && !existsSync(join(root, "assets/approved", f))) errors.push(`${s.file}: asset "${a.id}" aponta para arquivo inexistente assets/approved/${f}`);
        }
      }
    }
  }

  for (const c of manifest.collections) {
    const validate = compile(c.schema);
    const set = new Set<string>();
    for (const p of listGlob(root, c.glob)) {
      const rel = p.slice(root.length + 1);
      const data = readJson(p);
      check(validate, rel, data);
      if (data && typeof data.id === "string") {
        if (set.has(data.id)) errors.push(`${rel}: id duplicado "${data.id}"`);
        set.add(data.id);
        if (basename(p, ".json") !== data.id) errors.push(`${rel}: nome do arquivo deve ser igual ao id "${data.id}"`);
      }
    }
    ids.set(c.name, set);
    for (const extra of c.also_registers ?? []) ids.set(extra, new Set([...(ids.get(extra) ?? []), ...set]));
  }

  // textos: objetos planos chave -> string, sem chave repetida entre arquivos
  const textKeys = new Map<string, string>();
  for (const p of listGlob(root, `${manifest.text.dir}/*.json`)) {
    const rel = p.slice(root.length + 1);
    const data = readJson(p);
    if (typeof data !== "object" || data === null || Array.isArray(data)) { errors.push(`${rel}: deve ser um objeto chave -> texto`); continue; }
    for (const [k, v] of Object.entries(data)) {
      if (typeof v !== "string") errors.push(`${rel}: valor da chave "${k}" deve ser texto`);
      if (textKeys.has(k)) errors.push(`${rel}: chave de texto duplicada "${k}" (ja em ${textKeys.get(k)})`);
      textKeys.set(k, rel);
    }
  }

  for (const r of textRefs) {
    if (!textKeys.has(r.key)) errors.push(`${r.file}${r.path}: chave de texto ausente "${r.key}"`);
  }
  for (const r of idRefs) {
    const set = ids.get(r.target);
    if (!set) errors.push(`${r.file}${r.path}: referencia a "${r.target}" mas nao ha dados desse tipo (id "${r.id}")`);
    else if (!set.has(r.id)) errors.push(`${r.file}${r.path}: referencia quebrada para ${r.target} "${r.id}"`);
  }
  return errors;
}
