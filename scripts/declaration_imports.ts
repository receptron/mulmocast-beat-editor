import { posix } from "node:path";
import ts from "typescript";

export const specifiersOf = (source: string): string[] => ts.preProcessFile(source).importedFiles.map(({ fileName }) => fileName);

/** `@scope/name/sub` -> `@scope/name`, `name/sub` -> `name`. */
export const packageOf = (specifier: string): string =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

/** Every package imported by the declarations reachable from `entry`. `read` gives undefined for a missing file. */
export const importedPackages = (entry: string, read: (path: string) => string | undefined): string[] => {
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (path: string): void => {
    if (seen.has(path)) return;
    seen.add(path);
    const source = read(path);
    if (source === undefined) throw new Error(`declaration not found: ${path}`);
    specifiersOf(source).forEach((specifier) => {
      if (!specifier.startsWith(".")) {
        packages.add(packageOf(specifier));
        return;
      }
      const base = posix.join(posix.dirname(path), specifier.replace(/\.js$/, ""));
      const file = `${base}.d.ts`;
      visit(read(file) === undefined ? `${base}/index.d.ts` : file);
    });
  };
  visit(entry);
  return [...packages].sort();
};
