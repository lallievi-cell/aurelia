import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// Load actual TS simulation modules without starting React, Vite or a database.
const root = fileURLToPath(new URL("../", import.meta.url));
const cache = new Map();
export function load(path) {
  const filename = resolve(root, path);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const nativeRequire = createRequire(filename);
  const localRequire = (id) => id.startsWith("@/")
    ? load("src/" + id.slice(2) + ".ts")
    : nativeRequire(id);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function("require", "module", "exports", "__filename", "__dirname", compiled)(
    localRequire, mod, mod.exports, filename, dirname(filename)
  );
  return mod.exports;
}
