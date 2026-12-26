// What the fleet's subagent and use-log hooks share, and the scripts that read what they
// write. Copied into projects beside them (copy-skills-to-project.mjs), so it imports nothing
// but Node.

import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

/** The hook's JSON from stdin, or null. */
export function hookInput() {
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    return input && typeof input === "object" ? input : null;
  } catch {
    return null;
  }
}

/** The project a hook runs for. */
export const projectDir = (input) => resolve(process.env.CLAUDE_PROJECT_DIR || input?.cwd || process.cwd());

/**
 * The main checkout of `dir`: itself, or, where `dir` is a git worktree, the checkout it was
 * made from. A worktree is deleted with everything git does not track in it, so the use log
 * is kept in the checkout that stays.
 */
export function mainCheckout(dir) {
  try {
    const dotGit = join(dir, ".git");
    if (statSync(dotGit).isDirectory()) return dir;
    const gitdir = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotGit, "utf8"))?.[1];
    const at = resolve(dir, gitdir);
    // <main>/.git/worktrees/<name>; a submodule's is <super>/.git/modules/<name>, left alone.
    const worktrees = dirname(at);
    if (!worktrees.endsWith(`${sep}.git${sep}worktrees`)) return dir;
    const main = dirname(dirname(worktrees));
    return existsSync(main) ? main : dir;
  } catch {
    return dir;
  }
}

/**
 * Is this the plugin's copy of `script`, in a project that registers a copy of its own? Then it
 * stays silent, so one event is not handled twice. The project's registration passes
 * --project-copy (as after-compact.mjs explains).
 */
export function projectCopySpeaks(dir, script) {
  if (process.argv.includes("--project-copy")) return false;
  try {
    return readFileSync(join(dir, ".claude", "settings.json"), "utf8").includes(`.claude/fleet/scripts/${script}`);
  } catch {
    return false;
  }
}

const SUBAGENT_LINE = /^[-*\s]*\**Subagent models\**:\**\s*(.+)$/im;

/**
 * The project's subagent models (§AGENTS), from the line in conventions.md:
 *   Subagent models: small <name> · default <name> · top <name>
 * Returns { small, default, top }, lower-cased, or null when there is no line. A line that
 * does not name all three, or names more than one model for a tier ("small haiku or sonnet"),
 * returns { malformed, why }: a tier half read is worse than one not read.
 */
export function subagentModels(text) {
  const line = SUBAGENT_LINE.exec(text ?? "")?.[1];
  if (!line) return null;
  const found = {};
  for (const part of line.replace(/[`*]/g, "").split("·")) {
    const said = part.trim().replace(/[.]+$/, "");
    const tier = /^(small|default|top)\b\s*(.*)$/i.exec(said);
    if (!tier) continue;
    if (!/^[a-z0-9][a-z0-9.-]*$/i.test(tier[2])) return { malformed: true, why: `"${said}" does not name one model` };
    found[tier[1].toLowerCase()] = tier[2].toLowerCase();
  }
  const missing = ["small", "default", "top"].filter((t) => !found[t]);
  return missing.length ? { malformed: true, why: `it does not name ${missing.join(" or ")}` } : found;
}

/** The same, read from a project's conventions.md; null where there is none. */
export function projectSubagentModels(dir) {
  try {
    return subagentModels(readFileSync(join(dir, "conventions.md"), "utf8"));
  } catch {
    return null;
  }
}

/** Does `model` (an alias or a full id) name this tier? `claude-fable-5-2` is `fable`. */
export const isModel = (model, name) => Boolean(name) && typeof model === "string" && model.toLowerCase().includes(name);

/** The day it is where the script runs, not in UTC: a morning in Melbourne is still today. */
export function localDay(when = new Date()) {
  const d = new Date(when);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

/** The use log, .claude/usage.log in the main checkout. Kept only where git ignores it. */
export function usageLog(dir) {
  const main = mainCheckout(dir);
  return join(main, ".claude", "usage.log");
}
export function usageLogWanted(dir) {
  try {
    return /^\/?\.claude\/usage\.log\s*$/m.test(readFileSync(join(mainCheckout(dir), ".gitignore"), "utf8"));
  } catch {
    return false;
  }
}

/**
 * One line of the log, tab-separated: when (ISO, UTC), kind (skill or subagent), what it was,
 * how, and a note. No text from the conversation but a top-model call's stated reason.
 */
export const logLine = (fields) => `${fields.map((f) => String(f ?? "").replace(/[\t\r\n]+/g, " ").trim()).join("\t")}\n`;
export function readLog(text) {
  return (text ?? "")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [at, kind, name, how, note] = line.split("\t");
      return { at, kind, name, how, note: note ?? "" };
    })
    .filter((e) => !Number.isNaN(Date.parse(e.at)) && e.name);
}
