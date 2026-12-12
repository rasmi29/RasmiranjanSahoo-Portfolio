// The site checks: real Chrome against the static build in out/, the way a
// visitor gets it. Each suite opens pages, scrolls, clicks and reads back what
// happened (layout, scrolling, the project stack, text effects, menus, the
// quick menu, reduced motion), printing PASS or FAIL per check and saving
// screenshots to test-results/.
//
//   npm run build && npm run test:site            every suite
//   npm run test:site -- stack features           just these
//
// Needs Google Chrome installed (or CHROME_PATH pointing at a Chromium). The
// same run happens on GitHub for every pull request and push to main
// (.github/workflows/checks.yml).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SUITES = ["text", "scroll", "stack", "about", "sections", "reveal", "features"];

const args = process.argv.slice(2);
const siteDir = process.env.SITE_DIR || "out";
const picked = args.length ? args : SUITES;
const unknown = picked.filter((s) => !SUITES.includes(s));
if (unknown.length) {
  console.error(`Unknown suite(s): ${unknown.join(", ")}. Suites: ${SUITES.join(", ")}`);
  process.exit(2);
}

const results = [];
for (const suite of picked) {
  console.log(`\n===== ${suite}`);
  const started = Date.now();
  const run = spawnSync(process.execPath, [path.join(here, `${suite}.mjs`), siteDir, path.join("test-results", suite)], {
    stdio: "inherit",
  });
  results.push({ suite, ok: run.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
}

console.log("\n===== Summary");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.suite} (${r.seconds}s)`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} of ${results.length} suites failed` : `\nAll ${results.length} suites passed`);
process.exit(failed ? 1 : 0);
