// The skill shape test and the skill index.
// Alone: node tests/parts/skill-index.mjs

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { S, check, finish, project, read, run, scratch, section } from "../lib.mjs";

const { frontmatter, shapeProblems, triggers } = await import(pathToFileURL(join(S, "scripts", "skill-shape.mjs")).href);
const script = join(S, "scripts", "skill-index.mjs");
const skill = (name, description, body = "Do it.\n") => `---\nname: ${name}\ndescription: ${description}\n---\n\n${body}`;
const what = (folder, text, opts) => shapeProblems(folder, text, opts).map((p) => p[0]);

section("Skill shape (standards/scripts/skill-shape.mjs)");
{
  check("a good skill has no fault", what("a", skill("a", 'Use when asked, e.g. "do the thing".')).length === 0);
  check("CRLF and a BOM change nothing", what("a", "\uFEFF" + skill("a", 'Say "do it".').replace(/\n/g, "\r\n")).length === 0);
  check("no frontmatter", what("a", "# A\n").includes("does not load whole"));
  check("a name that is not the folder's", what("b", skill("a", 'Say "do it".')).includes("does not load"));
  check("no description, and one that quotes no phrase", what("a", "---\nname: a\n---\n").includes("no trigger words") && what("a", skill("a", "Audits a render.")).includes("no trigger words"));
  const cut = frontmatter(skill("a", 'Posts to #general when "post it" is said.'));
  check('an unquoted " #" cuts the description, and is said', cut.description === "Posts to" && what("a", skill("a", 'Posts to #general when "post it" is said.')).includes("does not load whole"));
  check('": " passes for a project, and is refused for the fleet\'s own', what("a", skill("a", 'Checks: "do it".')).length === 0 && what("a", skill("a", 'Checks: "do it".'), { strict: true }).includes("does not load everywhere"));
  check("a quoted value and a block value are read", triggers(frontmatter(skill("a", '"Posts to #general: \\"post it\\"."')).description)[0] === "post it" && frontmatter("---\nname: a\ndescription: >\n  Use when\n  \"told to\".\n---\n").description === 'Use when "told to".');
  check("over the budget", what("a", skill("a", `"go" ${"x".repeat(900)}`)).includes("does not load"));
}

section("Skill index (standards/scripts/skill-index.mjs)");
{
  const day = (n) => new Date(Date.parse("2027-03-01T12:00:00Z") + n * 864e5).toISOString();
  const env = (at) => ({ ...process.env, FLEET_NOW: at, HOME: scratch, USERPROFILE: scratch });
  const dir = project("index", {
    ".gitignore": ".claude/usage.log\n",
    "CLAUDE.md": "Skills: audit, ship. See .claude/skills/gone-skill/SKILL.md\n",
    "docs/real.md": "x",
    ".claude/skills/audit/SKILL.md": skill("audit", 'Audits a | render, e.g. "audit this", "check it".', "Read `docs/real.md` and `docs/missing.md`, never `other/x.md`.\n"),
    ".claude/skills/ship/SKILL.md": skill("ship", 'Ships, e.g. "ship it", "check it".'),
    ".claude/skills/relay/SKILL.md": skill("relay", 'Our own relay, e.g. "relay ours".', "x".repeat(21 * 1024)),
    ".claude/skills/checkpoint/SKILL.md": skill("checkpoint", 'The fleet copy, e.g. "checkpoint".'),
    ".claude/skills/dull/SKILL.md": skill("dull", "Has no phrase."),
  });
  const copy = readFileSync(join(dir, ".claude/skills/checkpoint/SKILL.md"), "utf8");
  project("index", { ".claude/fleet/copied.json": JSON.stringify({ files: [".claude/skills/checkpoint/SKILL.md"], hashes: { ".claude/skills/checkpoint/SKILL.md": createHash("sha256").update(copy).digest("hex") } }) });
  const git = (when, ...a) => run("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } });
  run("git", ["init", "-q", dir]);
  git(day(-100), "add", "-A");
  git(day(-100), "commit", "-q", "-m", "x");
  const log = join(dir, ".claude", "usage.log");
  const line = (at, name, how, kind = "skill", note = "") => [at, kind, name, how, note].join("\t") + "\n";
  const index = (at, ...a) => run("node", [script, dir, ...a], { env: env(at) });
  const file = () => readFileSync(join(dir, "docs", "skills.md"), "utf8");
  const row = (name) => file().split("\n").find((l) => l.startsWith(`| \`${name}\``)) ?? "";

  const first = index(day(0));
  check("printing the flags writes nothing", first.status === 0 && !existsSync(join(dir, "docs", "skills.md")), first.stderr);
  const said = first.stdout;
  check("the fleet's copy is not judged", !said.includes("! checkpoint"));
  check("flags: no trigger words, overlap, too big, shadow, a missing file, unlisted, listed and missing", ["! dull: no trigger words", '! audit: overlaps (ship is set off by the same words: "check it")', "! relay: too big", "! relay: shadows a fleet skill", "! audit: points at nothing (not in this repository: docs/missing.md)", "! dull: unlisted", "! gone-skill: listed and missing"].every((f) => said.includes(f)), said);
  check("no flag about use on the day counting starts", !/never used|gone quiet/.test(said));

  writeFileSync(log, line(day(1), "audit", "called") + line(day(2), "audit", "typed") + line(day(3), "ship", "read") + line(day(3), "fleet:checkpoint", "typed") + line(day(3), "checkpoint", "called") + line(day(4), "claude-fable-5-2", "top", "subagent", "TOP-OK: a hard audit") + line(day(4), "claude-opus-5-6", "ok", "subagent"));
  index(day(0), "--write"); // counting starts here: the file says so
  const wrote = file();
  check("written: a run counted, a read counted apart, the fleet's in one line", row("audit").includes("| 2 |") && row("ship").includes("0 (+1 read)") && wrote.includes("`checkpoint` 2"), wrote);
  check("a pipe in a description does not break the table", row("audit").includes("Audits a \\| render"));
  const again = index(day(5), "--write");
  check("a second run counts nothing twice", file() === wrote && !again.stdout.includes("top-model"));
  writeFileSync(join(dir, "docs", "skills.md"), wrote.replace("Audits a \\| render", "Looks hard at renders").replace(/\n\nNone\.\n$/, "\n\n- old-one, 2027-01-01\n"));
  writeFileSync(log, readFileSync(log, "utf8") + line(day(6), "audit", "called"));
  index(day(6), "--write");
  check("what the owner typed is kept, and Retired with it", row("audit").includes("Looks hard at renders") && row("audit").includes("| 3 |") && file().includes("- old-one, 2027-01-01"), row("audit"));
  check("the top-model call is told once, with its reason", index(day(0)).stdout.includes("top-model") === false);

  const late = index(day(70)).stdout;
  check("after the windows: never used, and gone quiet", late.includes("! relay: never used") && late.includes("! audit: gone quiet") && !late.includes("! ship: never used"), late);

  writeFileSync(log, Array.from({ length: 300 }, (_, i) => line(day(7 + i / 1000), "audit", "called")).join(""));
  index(day(8), "--write");
  check("the log is trimmed once folded", readFileSync(log, "utf8").split("\n").filter(Boolean).length === 200 && row("audit").includes("| 303 |"), row("audit"));

  check("--shape on one skill: exit 0 when good, 1 when not", index(day(0), "--shape", "audit").status === 0 && index(day(0), "--shape", "dull").status === 1);
  writeFileSync(join(dir, ".claude/skills/checkpoint/SKILL.md"), copy + "edited\n");
  check("an edited fleet copy is flagged", index(day(0)).stdout.includes("! checkpoint: fleet copy edited here"));

  const none = project("index-none", { ".gitignore": ".claude/usage.log\n", ".claude/usage.log": line(day(1), "claude-fable-5-2", "top", "subagent", "TOP-OK: x") });
  const told = run("node", [script, none, "--write"], { env: env(day(2)) });
  check("a project with no skills of its own: no index, the top-model call still told", told.stdout.includes("No skills of the project's own") && told.stdout.includes("TOP-OK: x") && !existsSync(join(none, "docs", "skills.md")), told.stdout);
  check("and told once", !run("node", [script, none, "--write"], { env: env(day(3)) }).stdout.includes("TOP-OK"));

  const listed = /const FLEET_NAMES = new Set\(\[([^\]]*)\]\)/.exec(read("standards/scripts/skill-index.mjs"))[1].match(/"([\w-]+)"/g).map((s) => s.slice(1, -1));
  const missing = readdirSync(join(S, "skills")).filter((n) => !listed.includes(n));
  check("the script knows every fleet skill's name", missing.length === 0, missing.join(", "));
}

finish();
