#!/usr/bin/env node
// The skill index: docs/skills.md, what each of a project's own skills is for, what sets it
// off, and whether anyone uses it. Run by checkpoint (--write) and by skill-audit; the fleet's
// copies are counted in one line and never judged.
//
//   node skill-index.mjs <projectDir>            prints the flags; writes nothing
//   node skill-index.mjs <projectDir> --write    folds .claude/usage.log into docs/skills.md,
//                                                and trims the log to its newest lines
//   node skill-index.mjs <projectDir> --shape [<name> …]   only whether a skill loads and has
//                                                trigger words; exit 1 if one does not
//   --file <path>   the index's place, where the project's document map names another
//   --json          the same facts for a script to read
//
// Every cell is written from the skill files, git and the log, but two: "What it is for" keeps
// what the file already says once it is there, and "Last audit" is skill-audit's. The line "Also
// look in" is kept as typed. Days are the machine's own, times in the log UTC. Counting is
// one-way: "Counted to" is the time of the last line folded in, so nothing is counted twice.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { localDay, readLog, usageLog, usageLogWanted } from "./hook-lib.mjs";
import { frontmatter, shapeProblems, triggers } from "./skill-shape.mjs";

const QUIET_DAYS = 60; // no use for this long: "gone quiet"
const NEVER_DAYS = 30; // never used since it was added, this long ago: "never used"
const BIG = 20 * 1024;
const KEEP_LINES = 200;
const DAY = 24 * 60 * 60 * 1000;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const fileArg = args.includes("--file") ? args[args.indexOf("--file") + 1] : null;
const plain = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--file");
const project = plain[0] ? resolve(plain[0]) : null;
if (!project || !existsSync(project)) {
  console.error("usage: skill-index.mjs <projectDir> [--write | --shape [<name> …]] [--file <path>] [--json]");
  process.exit(2);
}
const read = (p) => {
  try {
    return readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  } catch {
    return null;
  }
};
const now = process.env.FLEET_NOW ? new Date(process.env.FLEET_NOW) : new Date(); // the tests set it
const today = localDay(now);
const daysSince = (date) => (now.getTime() - Date.parse(date)) / DAY;

// --- which skills are the project's own --------------------------------------------------------
const skillsDir = join(project, ".claude", "skills");
const folders = existsSync(skillsDir) ? readdirSync(skillsDir).filter((n) => statSync(join(skillsDir, n)).isDirectory()).sort() : [];
let copied = { files: [], hashes: {} };
try {
  copied = { ...copied, ...JSON.parse(read(join(project, ".claude", "fleet", "copied.json")) ?? "{}") };
} catch {}
const isFleetCopy = (name) => (copied.files ?? []).some((f) => typeof f === "string" && f.startsWith(`.claude/skills/${name}/`));
const FLEET_NAMES = new Set(["checkpoint", "relay", "new-project", "design-motif", "ai-setup", "sync-standards", "propose-standard", "machine-inventory", "session-family", "client-review", "checklist", "layout-pass", "skill-audit"]);
const own = folders.filter((n) => !isFleetCopy(n));
const fleetCopies = folders.filter(isFleetCopy);

if (flag("--shape")) {
  const wanted = plain.slice(1);
  let bad = 0;
  for (const name of wanted.length ? wanted : own) {
    const source = read(join(skillsDir, name, "SKILL.md"));
    const problems = source === null ? [["does not load", "no SKILL.md"]] : shapeProblems(name, source);
    bad += problems.length;
    for (const [what, why] of problems) console.log(`! ${name}: ${what} (${why})`);
    if (!problems.length) console.log(`ok ${name}: loads, and ${triggers(frontmatter(source).description).length} trigger phrase(s)`);
  }
  process.exit(bad ? 1 : 0);
}

// --- what the index already says ---------------------------------------------------------------
const indexPath = fileArg ? resolve(project, fileArg) : join(project, "docs", "skills.md");
const before = read(indexPath);
const cells = (row) => row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const known = {};
let fleetUses = {};
for (const row of (before ?? "").split("\n").filter((l) => /^\| `/.test(l))) {
  const [name, what, , added, lastUsed, uses, , audit] = cells(row);
  const count = /^(\d+)(?: \(\+(\d+) read\))?$/.exec(uses ?? "");
  known[name.replace(/`/g, "")] = { what, added, lastUsed: /^\d{4}-/.test(lastUsed ?? "") ? lastUsed : "", uses: Number(count?.[1] ?? 0), reads: Number(count?.[2] ?? 0), audit };
}
for (const [, name, n] of (/^\*\*Fleet skills[^\n]*$/m.exec(before ?? "")?.[0] ?? "").matchAll(/`([^`]+)` (\d+)/g)) fleetUses[name] = Number(n);
const countedTo = /^\*\*Counted to:\*\* (\d{4}-\S+)/m.exec(before ?? "")?.[1] ?? "";
const countingSince = /^\*\*Counting since:\*\* (\d{4}-\d{2}-\d{2})/m.exec(before ?? "")?.[1] ?? (usageLogWanted(project) ? today : "");
const retired = /^## Retired\n([\s\S]*)$/m.exec(before ?? "")?.[1]?.trim() ?? "";
// Other repositories this project's skills name files in (a family, a game and its art): typed in
// the index, as paths from this project's root. One that is not on this machine is passed over.
const alsoIn = /^\*\*Also look in:\*\* (.+)$/m.exec(before ?? "")?.[1]?.trim() ?? "none";
// Flags the owner has settled, typed as `skill: flag`, with a comma between: a project that keeps
// its own checkpoint by decision is not told so at every checkpoint.
const acceptedLine = /^\*\*Accepted:\*\* (.+)$/m.exec(before ?? "")?.[1]?.trim() ?? "none";
const settled = acceptedLine.replace(/`/g, "").split(",").map((p) => p.split(":").map((x) => x.trim().toLowerCase())).filter((p) => p.length === 2 && p[1]);
const otherRoots = alsoIn.replace(/`/g, "").split(",").map((p) => p.trim()).filter((p) => p && p !== "none").map((p) => resolve(project, p));

// --- fold the log ------------------------------------------------------------------------------
const logPath = usageLog(project);
const logText = read(logPath) ?? "";
const entries = readLog(logText);
const fresh = entries.filter((e) => !countedTo || e.at > countedTo);
const uses = {};
for (const e of fresh.filter((x) => x.kind === "skill")) {
  const fleet = e.name.startsWith("fleet:") || fleetCopies.includes(e.name);
  const name = e.name.replace(/^fleet:/, "");
  if (fleet && !(own.includes(name) && !e.name.startsWith("fleet:"))) {
    if (e.how !== "read") fleetUses[name] = (fleetUses[name] ?? 0) + 1;
    continue;
  }
  if (!own.includes(name)) continue;
  uses[name] ??= { uses: 0, reads: 0, last: "" };
  // Reading a SKILL.md is how an agent without the Skill tool uses one, and also how a skill is
  // edited: counted apart, so it never passes for a run.
  uses[name][e.how === "read" ? "reads" : "uses"]++;
  if (e.how !== "read" && e.at > uses[name].last) uses[name].last = e.at;
}
const topCalls = fresh.filter((e) => e.kind === "subagent" && e.how === "top");

// --- the facts of each skill -------------------------------------------------------------------
const git = (...a) => {
  try {
    return execFileSync("git", ["-C", project, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
};
const claude = read(join(project, "CLAUDE.md")) ?? "";
// What a skill does, from its description: the first sentence that is not about when to use it
// ("Use when …"), else that one without its opening.
const summary = (description) => {
  const sentences = (description ?? "").replace(/\be\.g\./gi, "e.g").split(/(?<=[.!?])\s+(?=[A-Z])/);
  const does = sentences.find((s) => !/^(use|trigger|never|only|not|do not|don't|also)\b/i.test(s)) ?? sentences[0] ?? "";
  const start = does
    .split(/,? (?:— |- )?e\.g\b|: |["“]/)[0]
    .replace(/^Use (?:this skill )?(?:only )?(?:when|whenever|to)\s+/i, "")
    .replace(/[\s,;:.—–-]+$/, "")
    .trim();
  const short = start.length > 110 ? `${start.slice(0, 107).replace(/\s+\S*$/, "")}…` : start;
  return short ? short[0].toUpperCase() + short.slice(1) : "";
};
const say = {};
const rows = own.map((name) => {
  const source = read(join(skillsDir, name, "SKILL.md"));
  const { description } = frontmatter(source ?? "");
  const rel = `.claude/skills/${name}`;
  const dates = git("log", "--format=%as", "--", rel).split("\n").filter(Boolean);
  const old = known[name];
  const add = uses[name] ?? { uses: 0, reads: 0, last: "" };
  const words = triggers(description);
  say[name] = words.map((w) => w.toLowerCase());
  return {
    name,
    source,
    what: old?.what || summary(description),
    words,
    added: dates.at(-1) ?? old?.added ?? "not committed",
    improved: dates[0] ?? "not committed",
    lastUsed: add.last ? localDay(add.last) : (old?.lastUsed ?? ""),
    uses: (old?.uses ?? 0) + add.uses,
    reads: (old?.reads ?? 0) + add.reads,
    audit: old?.audit ?? "",
  };
});

// --- the flags: worked out, never judged -------------------------------------------------------
let flags = []; // [skill, flag, detail]
const counted = countingSince ? daysSince(countingSince) : 0;
const indexName = relative(project, indexPath).replace(/\\/g, "/");
// The index is the list, once CLAUDE.md points at it: naming one skill there lists nothing then.
const listsSkills = !claude.includes(indexName) && own.some((n) => claude.includes(n));
// A file git ignores comes and goes (a log, a build): its absence says nothing. Nor do the
// index's own two files, which the checkpoint of a project that keeps its own names.
const comesAndGoes = (path) => path === indexName || path === ".claude/usage.log" || git("check-ignore", path) !== "";
for (const r of rows) {
  if (r.source === null) {
    flags.push([r.name, "does not load", "no SKILL.md in the folder"]);
    continue;
  }
  for (const [what, why] of shapeProblems(r.name, r.source)) flags.push([r.name, what, why]);
  const age = /^\d{4}-/.test(r.added) ? daysSince(r.added) : 0;
  // No flag about use before the log is as old as the flag's own window.
  if (!r.uses && !r.reads && age > NEVER_DAYS && counted > NEVER_DAYS) flags.push([r.name, "never used", `no use recorded since ${countingSince}`]);
  else if (counted > QUIET_DAYS && (r.lastUsed ? daysSince(r.lastUsed) > QUIET_DAYS : true) && (r.uses || r.reads)) flags.push([r.name, "gone quiet", `last used ${r.lastUsed || "before the log"}`]);
  const size = Buffer.byteLength(r.source);
  if (size > BIG) flags.push([r.name, "too big", `SKILL.md is ${Math.round(size / 1024)} KB: detail belongs in files beside it`]);
  // A path in backticks, with a folder and an extension, whose first folder the project has.
  const gone = new Set();
  for (const [, path] of r.source.matchAll(/`((?:\.{0,2}\/)?[\w.@-]+(?:\/[\w.@-]+)+\.[a-z0-9]{1,5})`/gi)) {
    const clean = path.replace(/^\.\//, "");
    if (/YYYY|<|>|\*|\.\.\./.test(clean) || clean.startsWith("../")) continue;
    if ([project, join(skillsDir, r.name), ...otherRoots].some((root) => existsSync(join(root, clean)))) continue;
    const top = clean.split("/")[0];
    if ((existsSync(join(project, top)) || existsSync(join(skillsDir, r.name, top))) && !comesAndGoes(clean)) gone.add(clean);
  }
  if (gone.size) flags.push([r.name, "points at nothing", `not in this repository${otherRoots.length ? " or the ones it also looks in" : ""}: ` + [...gone].slice(0, 4).join(", ") + (gone.size > 4 ? ` and ${gone.size - 4} more` : "")]);
  for (const other of rows) {
    if (other.name <= r.name) continue;
    const shared = say[r.name].filter((w) => say[other.name].includes(w));
    if (shared.length) flags.push([r.name, "overlaps", `${other.name} is set off by the same words: "${shared[0]}"`]);
  }
  if (listsSkills && !claude.includes(r.name)) flags.push([r.name, "unlisted", "CLAUDE.md lists skills but not this one"]);
  if (FLEET_NAMES.has(r.name)) flags.push([r.name, "shadows a fleet skill", "the project's own, under a fleet skill's name"]);
  if (existsSync(join(homedir(), ".claude", "skills", r.name))) flags.push([r.name, "twin on the machine", "the same name is in ~/.claude/skills/"]);
}
for (const [, name] of claude.matchAll(/\.claude\/skills\/([\w-]+)/g)) {
  if (!folders.includes(name) && !flags.some((f) => f[0] === name)) flags.push([name, "listed and missing", "CLAUDE.md names it, the folder is gone"]);
}
for (const [f, h] of Object.entries(copied.hashes ?? {})) {
  const text = f.startsWith(".claude/skills/") ? read(join(project, f)) : null;
  if (text !== null && createHash("sha256").update(text).digest("hex") !== h) flags.push([f.split("/")[2], "fleet copy edited here", f]);
}
const isSettled = ([name, what]) => settled.some(([n, w]) => n === name.toLowerCase() && what.toLowerCase().startsWith(w));
const accepted = flags.filter(isSettled);
flags = flags.filter((f) => !isSettled(f));

// --- report, and write -------------------------------------------------------------------------
if (flag("--json")) {
  console.log(JSON.stringify({ own: rows.map(({ source, ...r }) => ({ ...r, bytes: source ? Buffer.byteLength(source) : 0 })), fleetCopies, fleetUses, flags, accepted, topCalls, countingSince }, null, 2));
} else {
  const flagged = new Set(flags.map((f) => f[0]));
  if (!own.length) console.log("No skills of the project's own.");
  else console.log(`Skills: ${own.length} of the project's own, ${flagged.size} flagged${accepted.length ? `, ${accepted.length} flag(s) accepted` : ""}${countingSince ? `, uses counted since ${countingSince}` : ", uses not counted (.gitignore does not list .claude/usage.log)"}.`);
  for (const [name, what, why] of flags) console.log(`! ${name}: ${what} (${why})`);
  for (const c of topCalls) console.log(`~ top-model subagent, ${c.at.slice(0, 16).replace("T", " ")} UTC: ${c.name}: ${c.note || "no reason given"}`);
}

if (flag("--write") && own.length) {
  const esc = (t) => String(t ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
  const phrase = (w) => (w.length ? w.slice(0, 3).map((x) => `"${x}"`).join(", ") + (w.length > 3 ? ` +${w.length - 3}` : "") : "none");
  const newest = entries.at(-1)?.at ?? "";
  const table = rows.map(
    (r) =>
      `| \`${r.name}\` | ${esc(r.what)} | ${esc(phrase(r.words))} | ${r.added} | ${r.lastUsed || "no use recorded"} | ${r.uses}${r.reads ? ` (+${r.reads} read)` : ""} | ${r.improved} | ${esc(r.audit)} |`,
  );
  const fleetLine = Object.keys(fleetUses).length ? Object.entries(fleetUses).sort().map(([n, c]) => `\`${n}\` ${c}`).join(" · ") : "none recorded";
  const text = `# Skill index

*This project's own skills (\`project-rules.md\` §DOCS). Written by \`checkpoint\` through
\`skill-index.mjs\`; type only in "What it is for", "Also look in" (the other repositories these
skills name files in: \`../other-repo\`) and "Accepted" (a flag the owner has settled:
\`checkpoint: shadows a fleet skill\`). "Last audit" is \`skill-audit\`'s. A use is a
run: a \`SKILL.md\` read as a file is counted apart. Not seen: an agent with no hooks, and a cloud
session that ended without a checkpoint.*

**Counting since:** ${countingSince || "not counting: .gitignore does not list .claude/usage.log"}
**Counted to:** ${newest > countedTo ? newest : countedTo || "nothing yet"}
**Also look in:** ${alsoIn}
**Accepted:** ${acceptedLine}

| Skill | What it is for | Trigger words | Added | Last used | Uses | Last changed | Last audit |
| --- | --- | --- | --- | --- | --- | --- | --- |
${table.join("\n")}

**Fleet skills** (counted, not judged): ${fleetLine}

## Retired

${retired || "None."}
`;
  if (text !== before) {
    mkdirSync(dirname(indexPath), { recursive: true });
    writeFileSync(indexPath, text);
    console.log(`written: ${indexPath}`);
  }
}
if (flag("--write") && logText) {
  // The log is an inbox: once folded, only its newest lines stay. With no index to hold
  // "Counted to", none do, or the same subagent calls would be reported at every checkpoint.
  const lines = logText.split("\n").filter(Boolean);
  const keep = own.length ? lines.slice(-KEEP_LINES) : [];
  const since = (read(logPath) ?? "").slice(logText.length); // another session's, written meanwhile
  if (keep.length !== lines.length) writeFileSync(logPath, (keep.length ? keep.join("\n") + "\n" : "") + since);
}
process.exit(0);
