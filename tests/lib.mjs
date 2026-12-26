// What every test file shares: tests/run.mjs and the files in tests/parts/, which run.mjs
// starts side by side, each in a process and a scratch folder of its own.

import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const S = join(repo, "standards");
// LF, whatever the checkout holds: a fresh one on Windows has CRLF.
export const read = (p) => readFileSync(join(repo, p), "utf8").replace(/\r\n/g, "\n");
export const scratch = mkdtempSync(join(tmpdir(), "fleet-checks-"));
export const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", ...opts });
// A hook that says nothing on purpose exits 0; one that crashed also says nothing, so a
// silence check that ignores the exit status passes on a crash (audit B9).
export const silent = (result) => result.stdout === "" && result.status === 0;

/** Writes `files` ({ path: text }) under a new scratch folder and returns the folder. */
export function project(name, files = {}) {
  const dir = join(scratch, name);
  mkdirSync(dir, { recursive: true });
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), text);
  }
  return dir;
}

let failed = 0;
export function check(name, pass, why = "") {
  if (pass) console.log(`ok   ${name}`);
  else {
    failed++;
    console.log(`FAIL ${name}${why ? ` — ${why}` : ""}`);
  }
}
export function section(title) {
  console.log(`\n# ${title}`);
}
/** The last line of every test file: cleans up and exits 1 if anything failed. */
export function finish() {
  rmSync(scratch, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
}
