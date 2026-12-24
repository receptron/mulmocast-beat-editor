import { existsSync, readFileSync } from "node:fs";
import packageJson from "../package.json" with { type: "json" };
import { importedPackages } from "./declaration_imports";

const read = (path: string): string | undefined => (existsSync(path) ? readFileSync(path, "utf8") : undefined);

const installed = new Set([...Object.keys(packageJson.dependencies), ...Object.keys(packageJson.peerDependencies)]);
const undeclared = importedPackages(packageJson.types.replace(/^\.\//, ""), read).filter((name) => !installed.has(name));

if (undeclared.length > 0) {
  console.error(`${packageJson.types} imports packages a consumer does not install: ${undeclared.join(", ")}`);
  process.exit(1);
}
console.log(`${packageJson.types}: every imported package is a dependency or a peer`);
