#!/usr/bin/env node
// Copies the fleet skills into a project, so they load where the plugin does not: cloud
// sessions (Claude Code on the web) install no plugins, but they do load a repository's own
// `.claude/skills/`. Run by sync-standards (Step 5); not meant to be run by hand.
//
//   skills (all but SKIP_SKILLS, and NEEDS by the Rules line) -> <project>/.claude/skills/<name>/
//   files the skills read        -> <project>/.claude/fleet/
//   the hooks (HOOKS below)      -> <project>/.claude/fleet/scripts/, registered in
//                                   <project>/.claude/settings.json (merged: nothing else in
//                                   that file changes but the default subagent model, where
//                                   conventions.md names one)
//
// Inside the copies, `${CLAUDE_PLUGIN_ROOT}/` becomes `.claude/fleet/`, a path relative to the
// project root, because only plugin skills get that variable substituted. A bare
// `${CLAUDE_PLUGIN_ROOT}` with no slash after it is left alone on purpose: the skills use it
// to tell a plugin session from a project copy.
//
// Usage: node copy-skills-to-project.mjs <projectDir> [--check | --remove-stale] [--hooks-only]
//   --check         writes nothing; lists what would change and exits 1 if anything would,
//                   a stale copy included.
//   --remove-stale  also deletes the stale copies. sync-standards runs it on the owner's yes.
//   --hooks-only    the hooks, their registration, and the scripts a checkpoint of the project's
//                   own runs (the skill index, the checklists), for a project that declined the
//                   skill copies. Nothing but a refused hook's script is listed as stale.
//   --without <hook>  leaves one hook out (`--without after-compact`), for one the owner
//                   refused. Remembered in copied.json, so no later sync brings it back;
//                   `--with <hook>` takes it again. May be given more than once.
//   --subagent-default  only the default subagent model in .claude/settings.json, from
//                   conventions.md. With --check: reports.
//   --credential-hook  only templates/pre-commit -> <project>/.githooks/pre-commit, with LF
//                   line endings whatever the master checkout holds. With --check: reports.
//
// A stale copy is one the standard no longer has: a file under .claude/fleet/ (the folder is
// wholly the sync's), or a file .claude/fleet/copied.json says an earlier sync wrote. That
// manifest is how a removed skill is told from the project's own skills beside it.
//
// A skill folder of the same name that no sync wrote is the project's own: it is skipped and
// listed as `= own`, never overwritten.
//
// The manifest also keeps a hash of each file as written. A copy that no longer matches its
// hash was edited in this project since the last sync, and is listed as `! edited` rather
// than `~ changed`, so a local edit is never mistaken for an update from the master.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { projectSubagentModels } from "./hook-lib.mjs";
import { parseRulesLine } from "./rules-line.mjs";
import { REFERENCE, versionIn } from "./standard.mjs";

const standards = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const check = args.includes("--check");
const hooksOnly = args.includes("--hooks-only");
const removeStale = args.includes("--remove-stale") && !check;
const VALUED = ["--without", "--with"];
const hookFile = (name) => (/\.mjs$/.test(name) ? name : `${name}.mjs`);
const listed = (option) => args.flatMap((a, i) => (a === option && args[i + 1] ? [hookFile(args[i + 1])] : []));
const projectArg = args.find((a, i) => !a.startsWith("--") && !VALUED.includes(args[i - 1]));
if (!projectArg) {
  console.error("usage: copy-skills-to-project.mjs <projectDir> [--check | --remove-stale] [--hooks-only] [--without <hook>] [--with <hook>]");
  process.exit(2);
}
const project = resolve(projectArg);
if (!existsSync(join(project, "project-rules.md"))) {
  console.error(`${project} has no project-rules.md: adopt the standard first.`);
  process.exit(2);
}

// new-project: a project that exists is past setup. machine-inventory: the copies are for
// cloud sessions, which have no machine of the owner's to inventory. session-family: a
// family is local sessions only, and never messages a cloud one.
const SKIP_SKILLS = new Set(["new-project", "machine-inventory", "session-family"]);
// Copied only where the project's *Rules* line declares the file each one works from, with the
// script it runs. One left from a set the project has since dropped is listed as stale.
const NEEDS = {
  "client-review": { file: "rules/options/client.md", scripts: ["page-words.js"] },
  "layout-pass": { file: "rules/web.md", scripts: ["layout-pass.js"] },
};
const claudeMd = join(project, "CLAUDE.md");
const declared = parseRulesLine(existsSync(claudeMd) ? readFileSync(claudeMd, "utf8") : "")?.files ?? [];
const wanted = (skill) => !NEEDS[skill] || declared.includes(NEEDS[skill].file);
const rewrite = (text) => text.replaceAll("${CLAUDE_PLUGIN_ROOT}/", ".claude/fleet/");
// Line endings: a Windows checkout with core.autocrlf holds CRLF, in the master and in the
// project alike. Every copy is written with LF and compared with LF, so a file that differs
// only in its line endings is not a change, and a copy git re-checked-out with CRLF is not
// taken for one edited in the project.
const lf = (text) => text.replace(/\r\n/g, "\n");
const master = (...parts) => lf(readFileSync(join(standards, ...parts), "utf8"));

// --credential-hook: the one file that must be LF to run (sh reads it), copied here rather
// than with cp so a CRLF master cannot break it. Alone: nothing else is written.
if (args.includes("--credential-hook")) {
  const target = join(project, ".githooks", "pre-commit");
  const content = master("templates", "pre-commit");
  const before = existsSync(target) ? readFileSync(target, "utf8") : null;
  if (before === content) {
    console.log("The credential hook is current.");
    process.exit(0);
  }
  const why = before === null ? "+ new    " : lf(before) === content ? "~ line endings" : "~ changed";
  console.log(`${why} .githooks/pre-commit`);
  if (!check) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  process.exit(check ? 1 : 0);
}

// The project's default subagent model (§AGENTS): the `Subagent models:` line in
// conventions.md is the answer, and the setting is written from it, so the two never disagree.
const SUBAGENT_ENV = "CLAUDE_CODE_SUBAGENT_MODEL";
function setSubagentDefault(settings) {
  const models = projectSubagentModels(project);
  if (!models) return false;
  if (models.malformed) {
    console.log(`! conventions.md's \`Subagent models:\` line cannot be read, ${models.why}: no default is set from it, and the subagent guard says nothing.`);
    return false;
  }
  if (settings.env !== undefined && (settings.env === null || typeof settings.env !== "object" || Array.isArray(settings.env))) {
    console.log(`! .claude/settings.json has an unexpected env: set ${SUBAGENT_ENV} to ${models.default} by hand.`);
    return false;
  }
  if (settings.env?.[SUBAGENT_ENV] === models.default) return false;
  settings.env = { ...settings.env, [SUBAGENT_ENV]: models.default };
  console.log(`~ default subagent model: ${models.default} (conventions.md)`);
  return true;
}

// --subagent-default: that one setting alone, for a project that takes no copies (local only).
if (args.includes("--subagent-default")) {
  const path = join(project, ".claude", "settings.json");
  let own = {};
  if (existsSync(path)) {
    try {
      own = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      own = null;
    }
    if (!own || typeof own !== "object" || Array.isArray(own)) {
      console.log("! .claude/settings.json is not a JSON object: left alone.");
      process.exit(1);
    }
  }
  if (!setSubagentDefault(own)) {
    console.log("No default subagent model to set.");
    process.exit(0);
  }
  if (!check) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(own, null, 2) + "\n");
  }
  process.exit(check ? 1 : 0);
}
const version = versionIn(readFileSync(join(standards, "project-rules.md"), "utf8")) ?? "unknown";
// A pilot copies a release whose version line has not moved yet: say which it is, by the
// changelog's top entry and the master's commit, or the copy claims to be the last release.
const pending = /^## (\d+\.\d+\.\d+)[^\n]*/m.exec(master("CHANGELOG.md"));
const unreleased = pending && /— unreleased\s*$/.test(pending[0]);
const commit = unreleased ? spawnSync("git", ["-C", standards, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).stdout?.trim() : "";
const label = unreleased ? `v${pending[1]}, unreleased${commit ? `, ${commit}` : ""}` : `v${version}`;

/** Every file under `dir`, as paths relative to it. */
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full).map((f) => join(name, f)) : [name];
  });
}

// What the last sync wrote (.claude/fleet/copied.json), read first: it tells a fleet copy from
// a skill the project wrote itself under the same name.
const manifestPath = join(project, ".claude", "fleet", "copied.json");
let previous = [];
let previousHashes = {};
let refused = new Set(); // hooks the owner refused, by script name
try {
  const parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (Array.isArray(parsed?.without)) refused = new Set(parsed.without.filter((f) => typeof f === "string"));
  if (Array.isArray(parsed?.files)) previous = parsed.files.filter((f) => typeof f === "string");
  if (parsed?.hashes && typeof parsed.hashes === "object" && !Array.isArray(parsed.hashes)) previousHashes = parsed.hashes;
} catch {}

// A skill folder of the same name that no sync recorded, and whose SKILL.md carries none of
// the paths a copy has (`.claude/fleet/`), is the project's own (a project that keeps its own
// relay or checkpoint). It is never overwritten: the owner decides what to do with it.
const ownSkills = [];
function isOwnSkill(name) {
  const dir = join(project, ".claude", "skills", name);
  if (!existsSync(dir)) return false;
  if (previous.some((f) => f.startsWith(`.claude/skills/${name}/`))) return false;
  const skillFile = join(dir, "SKILL.md");
  return !existsSync(skillFile) || !readFileSync(skillFile, "utf8").includes(".claude/fleet/");
}

const planned = []; // [target, content]
for (const name of readdirSync(join(standards, "skills"))) {
  // Folders only: a stray file in skills/ is not a skill.
  if (SKIP_SKILLS.has(name) || !wanted(name) || !statSync(join(standards, "skills", name)).isDirectory()) continue;
  // Named with --hooks-only too: the sync tells its owner what the fleet's skill has gained.
  if (isOwnSkill(name)) {
    ownSkills.push(name);
    continue;
  }
  if (hooksOnly) continue;
  const from = join(standards, "skills", name);
  for (const f of files(from)) {
    const text = master("skills", name, f);
    planned.push([join(project, ".claude", "skills", name, f), f.endsWith(".md") ? rewrite(text) : text]);
  }
}
for (const item of hooksOnly ? [] : REFERENCE) {
  const from = join(standards, item);
  const list = statSync(from).isDirectory() ? files(from).map((f) => join(item, f)) : [item];
  for (const f of list) planned.push([join(project, ".claude", "fleet", f), master(f)]);
}
if (!hooksOnly) planned.push([
  join(project, ".claude", "fleet", "README.md"),
  `# Fleet standard — project copy\n\nCopied from the fleet standard ${label} by \`sync-standards\`, together with the\nskills in \`.claude/skills/\`, so they load in cloud sessions, which install no plugins.\nThe hooks in \`scripts/\`, registered in \`.claude/settings.json\`:\n\n- \`block-shell-writes.mjs\`: files change through the editor tools (§AGENTS)\n- \`after-compact.mjs\`: relay first after a compact or a resume\n- \`subagent-model.mjs\`: a top-model subagent says why (§AGENTS)\n- \`use-log.mjs\`: counts skill uses in \`.claude/usage.log\`, which git ignores\n\n**Do not edit these files.** The next sync overwrites them. A fix goes back to\n\`Tanveerfb/fleet-standards\` through \`propose-standard\`.\n\nThis folder is what the last sync copied, **not the master**: never compare the project's\nrules against \`.claude/fleet/project-rules.md\` to decide whether it is current.\n`,
]);

// The hooks a project carries for itself, because cloud sessions install no plugins:
//   block-shell-writes.mjs  the §AGENTS shell-write guard. Locally the plugin registers it
//                           too; both run, and a refusal from either is the same refusal.
//   after-compact.mjs       relay first after a compact or a resume. The plugin's copy stays
//                           silent when the project registers this one.
//   subagent-model.mjs      §AGENTS' subagent guard. Says nothing until conventions.md has the
//                           `Subagent models:` line; both copies give the same answer.
//   use-log.mjs             counts skill uses. Writes nothing until .gitignore lists the log;
//                           the plugin's copy stays silent as after-compact's does.
// A script registered more than once is told apart by its matcher (`perMatcher`).
const HOOKS = [
  { file: "block-shell-writes.mjs", event: "PreToolUse", matcher: "Bash|PowerShell" },
  // --project-copy: the script cannot always tell from paths that it is the project's copy.
  { file: "after-compact.mjs", event: "SessionStart", matcher: "compact|resume", args: " --project-copy" },
  { file: "subagent-model.mjs", event: "PreToolUse", matcher: "Agent|Task" },
  { file: "use-log.mjs", event: "PreToolUse", matcher: "Skill", args: " --project-copy", perMatcher: true },
  { file: "use-log.mjs", event: "PreToolUse", matcher: "Read", if: "Read(**/SKILL.md)", args: " --project-copy", perMatcher: true },
  { file: "use-log.mjs", event: "UserPromptExpansion", args: " --project-copy" },
  { file: "use-log.mjs", event: "PostToolUse", matcher: "Agent|Task", args: " --project-copy" },
];
// What the copied skills run in the project itself, where a cloud session has no plugin.
const PROJECT_SCRIPTS = [
  "checklists.mjs",
  "skill-index.mjs",
  "skill-shape.mjs",
  ...Object.keys(NEEDS).filter(wanted).flatMap((skill) => NEEDS[skill].scripts),
];
const commandOf = (file, args = "") => `node "$CLAUDE_PROJECT_DIR/.claude/fleet/scripts/${file}"${args}`;
const hookFiles = new Set(HOOKS.map((h) => h.file));
for (const [option, apply] of [["--without", (f) => refused.add(f)], ["--with", (f) => refused.delete(f)]]) {
  for (const f of listed(option)) {
    if (!hookFiles.has(f)) {
      console.error(`${option} ${f}: not one of the fleet's hooks (${[...hookFiles].join(", ")})`);
      process.exit(2);
    }
    apply(f);
  }
}
for (const file of new Set([...hookFiles, "hook-lib.mjs", ...PROJECT_SCRIPTS])) {
  if (!refused.has(file)) planned.push([join(project, ".claude", "fleet", "scripts", file), master("scripts", file)]);
}
// What this run does to .claude/settings.json, a line each: the registrations are what switch
// the hooks on, so they are said, not left to a diff.
const registrations = [];
const settingsPath = join(project, ".claude", "settings.json");
let settings = {};
let settingsReadable = true;
if (existsSync(settingsPath)) {
  try {
    settings = JSON.parse(readFileSync(settingsPath, "utf8"));
  } catch {
    settingsReadable = false;
  }
  // Valid JSON that is not an object (`null`, a list) is as unusable as invalid JSON.
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) settingsReadable = false;
  if (!settingsReadable) {
    settings = {};
    console.log(`! .claude/settings.json is not a JSON object: register the hooks by hand — ${HOOKS.map((h) => `${h.event} (${h.matcher ?? "no matcher"}${h.if ? `, if ${h.if}` : ""}): ${commandOf(h.file, h.args)}`).join("; ")}`);
  }
}
if (settingsReadable) {
  let added = false;
  for (const { file, event, matcher, args, if: only, perMatcher } of HOOKS) {
    const command = commandOf(file, args);
    const script = `.claude/fleet/scripts/${file}`;
    const list = Array.isArray(settings?.hooks?.[event]) ? settings.hooks[event] : null;
    const isOurs = (h) => typeof h?.command === "string" && h.command.includes(script);
    const when = `${event}${matcher ? ` on ${matcher}` : ""}${only ? `, if ${only}` : ""}`;
    let registered = list?.find((entry) => Array.isArray(entry?.hooks) && entry.hooks.some(isOurs) && (!perMatcher || entry.matcher === matcher));
    const takeOut = () => {
      registered.hooks = registered.hooks.filter((h) => !isOurs(h));
      if (!registered.hooks.length) list.splice(list.indexOf(registered), 1);
      registered = undefined;
      added = true;
    };
    if (refused.has(file)) {
      if (registered) {
        takeOut();
        registrations.push(`- ${file}: no longer registered (${when}); the owner refused it`);
      }
      continue;
    }
    // An older sync registered the guard for Bash alone. In a group of its own it is widened in
    // place. In a group it shares with a hook of the project's own, widening would make that hook
    // run on more tools too, so the fleet's moves to a group of its own.
    if (registered && registered.matcher !== matcher) {
      const from = registered.matcher ?? "every tool";
      if (registered.hooks.every(isOurs)) {
        registered.matcher = matcher;
        added = true;
        registrations.push(`~ ${file}: ${event} on ${from} becomes ${matcher}`);
      } else {
        takeOut();
        registrations.push(`~ ${file}: moved out of the ${event} group on ${from} that it shared with a hook of this project's own, which stays as it was`);
      }
    }
    if (registered) {
      for (const h of registered.hooks.filter(isOurs)) {
        if (h.command !== command || (only && h.if !== only)) {
          h.command = command;
          if (only) h.if = only;
          added = true;
          registrations.push(`~ ${file}: its ${event} command is brought up to date`);
        }
      }
      continue;
    }
    settings.hooks ??= {};
    const hooksOk = typeof settings.hooks === "object" && settings.hooks !== null && !Array.isArray(settings.hooks);
    if (hooksOk) settings.hooks[event] ??= [];
    if (!hooksOk || !Array.isArray(settings.hooks[event])) {
      console.log(`! .claude/settings.json has an unexpected hooks.${event}: register it by hand — ${matcher ?? "no matcher"}: ${command}`);
      continue;
    }
    settings.hooks[event].push({ ...(matcher ? { matcher } : {}), hooks: [{ type: "command", ...(only ? { if: only } : {}), command, timeout: 10 }] });
    added = true;
    registrations.push(`+ ${file}: runs at ${when}`);
  }
  if (setSubagentDefault(settings)) added = true;
  if (added) planned.push([settingsPath, JSON.stringify(settings, null, 2) + "\n"]);
}

// What this sync writes, recorded so the next one can tell what the standard has since dropped.
const slash = (p) => p.replace(/\\/g, "/");
const plannedRel = new Set(planned.map(([target]) => slash(relative(project, target))));
plannedRel.add(slash(relative(project, manifestPath)));
const hash = (text) => createHash("sha256").update(text).digest("hex");
const fleetDir = join(project, ".claude", "fleet");
const onDisk = existsSync(fleetDir) ? files(fleetDir).map((f) => slash(join(".claude", "fleet", f))) : [];
const stale = (hooksOnly ? [...refused].map((f) => `.claude/fleet/scripts/${f}`) : [...new Set([...onDisk, ...previous])])
  // Only inside .claude/: the manifest is a file in the repository, so never trust a path in it.
  .filter((rel) => rel.startsWith(".claude/") && !rel.split("/").includes("..") && !plannedRel.has(rel) && existsSync(join(project, rel)))
  .sort();
const settingsRel = slash(relative(project, settingsPath));
// A stale copy left in place stays on the list, so the next run still finds it.
// --hooks-only adds to what earlier syncs recorded instead of replacing it.
const recorded = [...(hooksOnly ? previous : []), ...plannedRel, ...(removeStale ? [] : stale)].filter((f) => f !== settingsRel);
// Hashes of the copies as this run writes them; settings.json is merged, so it has none.
const hashes = hooksOnly ? { ...previousHashes } : {};
for (const [target, content] of planned) {
  const rel = slash(relative(project, target));
  if (rel !== settingsRel) hashes[rel] = hash(content);
}
planned.push([manifestPath, JSON.stringify({ version, ...(unreleased ? { pilot: label } : {}), ...(refused.size ? { without: [...refused].sort() } : {}), files: [...new Set(recorded)].sort(), hashes }, null, 2) + "\n"]);
const manifestRel = slash(relative(project, manifestPath));

for (const name of ownSkills) {
  console.log(`= own     .claude/skills/${name} (the project's own skill of that name: not overwritten)`);
}
let changed = 0;
for (const [target, content] of planned) {
  const rel = relative(project, target);
  const before = existsSync(target) ? lf(readFileSync(target, "utf8")) : null;
  if (before === content) continue;
  // The pilot's label carries the master's commit: a commit to some other file is no change here.
  const unlabelled = (text) => text.replace(/^\s*"pilot": .*\n/m, "").replace(/^(Copied from the fleet standard ).*?( by )/m, "$1$2");
  if (unreleased && before !== null && /(copied\.json|README\.md)$/.test(rel) && unlabelled(before) === unlabelled(content)) continue;
  changed++;
  const known = previousHashes[slash(rel)];
  const edited = before !== null && typeof known === "string" && hash(before) !== known && slash(rel) !== manifestRel;
  console.log(`${before === null ? "+ new    " : edited ? "! edited " : "~ changed"} ${rel}${edited ? " (edited in this project since the last sync)" : ""}`);
  if (target === settingsPath) for (const line of registrations) console.log(`            ${line}`);
  if (!check) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}
for (const rel of stale) {
  console.log(`- stale   ${rel}${removeStale ? " (removed)" : ""}`);
  if (removeStale) {
    rmSync(join(project, rel), { force: true });
    // Drop the folders the removal emptied, up to .claude/.
    for (let dir = dirname(join(project, rel)); relative(join(project, ".claude"), dir) && !relative(join(project, ".claude"), dir).startsWith(".."); dir = dirname(dir)) {
      if (readdirSync(dir).length) break;
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
if (stale.length && !removeStale) {
  console.log(`${stale.length} stale cop${stale.length === 1 ? "y" : "ies"}: the standard no longer has ${stale.length === 1 ? "it" : "them"}, or this project does not take ${stale.length === 1 ? "it" : "them"}. Ask the owner, then run again with --remove-stale.`);
}
if (refused.size) console.log(`Left out, refused by the owner: ${[...refused].sort().join(", ")} (--with <hook> takes one again).`);
console.log(changed ? `${changed} file(s) ${check ? "would change" : "written"} (fleet ${label}).` : `All copies current (fleet ${label}).`);
process.exit(check && (changed || stale.length) ? 1 : 0);
