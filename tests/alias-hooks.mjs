import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    let target = path.resolve(process.cwd(), "src", specifier.slice(2));
    if (!fs.existsSync(target) && fs.existsSync(`${target}.js`)) {
      target = `${target}.js`;
    }
    return nextResolve(pathToFileURL(target).href, context);
  }
  return nextResolve(specifier, context);
}
