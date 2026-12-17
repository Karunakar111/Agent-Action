// Lets `node --test` load the app's TypeScript modules without a build step
// or a new dependency: extensionless relative imports resolve to `.ts`.
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (/^\\.{1,2}\\//.test(specifier) && !/\\.[cm]?[jt]s$|\\.json$/.test(specifier)) {
    try { return await next(specifier + ".ts", context); } catch {}
  }
  return next(specifier, context);
}`),
  import.meta.url,
);
