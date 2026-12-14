import { createRequire } from "node:module";
import { homedir } from "node:os";
const require = createRequire(import.meta.url);
const paths = [
  process.cwd(),
  homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node",
];
export const { chromium } = require(
  require.resolve("playwright-core", { paths }),
);
