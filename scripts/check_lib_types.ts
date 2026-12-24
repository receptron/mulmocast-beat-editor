import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import packageJson from "../package.json" with { type: "json" };

/**
 * Type-check lib_consumer.ts against the built library the way a strict consumer does: packages
 * that are only devDependencies here are hidden, because installing the library does not bring them.
 */
const here = dirname(fileURLToPath(import.meta.url));
const nodeModules = ts.sys.resolvePath(join(here, "../node_modules")).replaceAll("\\", "/");

const installed = new Set([...Object.keys(packageJson.dependencies), ...Object.keys(packageJson.peerDependencies)]);
const hiddenDirs = Object.keys(packageJson.devDependencies)
  .filter((name) => !installed.has(name) && name !== "typescript")
  .map((name) => `${nodeModules}/${name}`);
const isHidden = (path: string): boolean => {
  const normalized = path.replaceAll("\\", "/");
  return hiddenDirs.some((dir) => normalized === dir || normalized.startsWith(`${dir}/`));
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
const host = ts.createCompilerHost(options);
const { fileExists, readFile, directoryExists } = host;
host.fileExists = (path) => !isHidden(path) && fileExists(path);
host.readFile = (path) => (isHidden(path) ? undefined : readFile(path));
host.directoryExists = (path) => !isHidden(path) && (directoryExists?.(path) ?? true);

const program = ts.createProgram([join(here, "lib_consumer.ts")], options, host);
const problems = ts.getPreEmitDiagnostics(program);
if (problems.length > 0) {
  console.error(ts.formatDiagnosticsWithColorAndContext(problems, host));
  console.error("A consumer of the built library gets the type errors above.");
  process.exit(1);
}
console.log("The built library type-checks for a strict consumer.");
