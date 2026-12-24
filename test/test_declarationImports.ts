import test from "node:test";
import assert from "node:assert";
import { importedPackages, packageOf, specifiersOf } from "../scripts/declaration_imports";

const reader = (files: Record<string, string>) => (path: string) => files[path];

test("specifiersOf: from, side-effect and inline imports", () => {
  const source = `import { A } from './a';\nexport * from "b";\nimport 'c';\nexport declare const d: import("d/sub").D;`;
  assert.deepStrictEqual(specifiersOf(source), ["./a", "b", "c", "d/sub"]);
});

test("specifiersOf: a declaration without imports has none", () => {
  assert.deepStrictEqual(specifiersOf('export type T = "from" | "import";'), []);
  assert.deepStrictEqual(specifiersOf(""), []);
});

test("packageOf: drops the subpath and keeps a scope", () => {
  assert.strictEqual(packageOf("mulmocast/browser"), "mulmocast");
  assert.strictEqual(packageOf("@mulmocast/deck/sub"), "@mulmocast/deck");
  assert.strictEqual(packageOf("vue"), "vue");
});

test("importedPackages: follows relative files, index files and .vue declarations, and survives a cycle", () => {
  const files = {
    "lib/index.d.ts": "export * from './a.js';\nexport { default as V } from './ui/V.vue';\nexport * from './dir';",
    "lib/a.d.ts": "import { B } from './index';\nimport { x } from 'mulmocast/browser';",
    "lib/ui/V.vue.d.ts": "import { D } from 'vue';\nimport { A } from '../a';",
    "lib/dir/index.d.ts": "export type { S } from '@mulmocast/deck';",
  };
  assert.deepStrictEqual(importedPackages("lib/index.d.ts", reader(files)), ["@mulmocast/deck", "mulmocast", "vue"]);
});

test("importedPackages: ignores files the entry does not reach", () => {
  const files = { "index.d.ts": "export {};", "demo.d.ts": "import 'mulmocast';" };
  assert.deepStrictEqual(importedPackages("index.d.ts", reader(files)), []);
});

test("importedPackages: a missing declaration is an error, not an empty answer", () => {
  assert.throws(() => importedPackages("index.d.ts", reader({})), /declaration not found: index\.d\.ts/);
  assert.throws(() => importedPackages("index.d.ts", reader({ "index.d.ts": "export * from './gone';" })), /declaration not found: gone\/index\.d\.ts/);
});
