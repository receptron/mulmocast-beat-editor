import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import packageJson from "../package.json" with { type: "json" };

/**
 * Type-check lib_consumer.ts against the built library in a staged consumer project. The stage
 * holds only what the package publishes and links to its declared dependencies and peers, so a
 * declaration that needs anything else fails here instead of at a consumer.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const ancestorsOf = (path: string): string[] => (dirname(path) === path ? [] : [dirname(path), ...ancestorsOf(dirname(path))]);

const assertIsolated = (stage: string): void => {
  const leak = ancestorsOf(stage)
    .map((ancestor) => join(ancestor, "node_modules"))
    .find((modules) => existsSync(modules));
  if (leak) throw new Error(`${leak} is visible from the staged consumer; point TMPDIR outside it`);
};

const stageConsumer = (stage: string): string => {
  const modules = join(stage, "node_modules");
  const library = join(modules, packageJson.name);
  ["package.json", ...packageJson.files].forEach((file) => cpSync(join(root, file), join(library, file), { recursive: true }));
  Object.keys({ ...packageJson.dependencies, ...packageJson.peerDependencies }).forEach((name) => {
    mkdirSync(dirname(join(modules, name)), { recursive: true });
    symlinkSync(join(root, "node_modules", name), join(modules, name), "junction");
  });
  const consumer = join(stage, "lib_consumer.ts");
  cpSync(join(root, "scripts/lib_consumer.ts"), consumer);
  return consumer;
};

const options: ts.CompilerOptions = {
  strict: true,
  skipLibCheck: false,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  types: [],
};

const stage = realpathSync(mkdtempSync(join(tmpdir(), "beat-editor-consumer-")));
// TypeScript also looks up type references from the current directory, which is this repository.
const host: ts.CompilerHost = { ...ts.createCompilerHost(options), getCurrentDirectory: () => stage };
try {
  assertIsolated(stage);
  const program = ts.createProgram([stageConsumer(stage)], options, host);
  const problems = ts.getPreEmitDiagnostics(program);
  if (problems.length > 0) {
    console.error(ts.formatDiagnosticsWithColorAndContext(problems, host));
    console.error("A consumer of the built library gets the type errors above.");
    process.exitCode = 1;
  } else {
    console.log("The built library type-checks for a strict consumer (bundler resolution).");
  }
} finally {
  rmSync(stage, { recursive: true, force: true });
}
