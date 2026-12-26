// What the first real sync of 4.2.0 found (docs/audits/2026-12-26-pilot-4.2.md), so it stays
// fixed. Alone: node tests/parts/pilot-4.2.mjs

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { S, check, finish, project, read, run, section, silent } from "../lib.mjs";

const at = (f) => join(S, "scripts", f);
const VERSION = "**Version:** 1.0.0\n";
const settings = (dir) => JSON.parse(readFileSync(join(dir, ".claude", "settings.json"), "utf8"));
const lib = await import(pathToFileURL(at("hook-lib.mjs")).href);

section("The copier and a project's own hooks (P1, P2, P3)");
{
  const guard = { type: "command", command: 'node "$CLAUDE_PROJECT_DIR/.claude/fleet/scripts/block-shell-writes.mjs"' };
  const mine = { type: "command", command: "node .claude/hooks/block-heredoc.mjs" };
  const dir = project("shared-group", {
    "project-rules.md": VERSION,
    ".claude/settings.json": JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Bash", hooks: [mine, guard] }] } }),
  });
  const said = run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--check"]).stdout;
  check("--check says what it would do to the registrations, a line each", said.includes("~ block-shell-writes.mjs: moved out of the PreToolUse group on Bash") && said.includes("+ after-compact.mjs: runs at SessionStart on compact|resume") && said.includes("+ use-log.mjs: runs at PreToolUse on Read, if Read(**/SKILL.md)"), said);
  run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only"]);
  const groups = settings(dir).hooks.PreToolUse;
  const own = groups.find((g) => g.hooks.some((h) => h.command === mine.command));
  const fleet = groups.filter((g) => g.hooks.some((h) => h.command.includes("block-shell-writes.mjs")));
  check("the project's own hook keeps its matcher, alone in its group", own.matcher === "Bash" && own.hooks.length === 1);
  check("the fleet's guard has a group of its own, on both shells, once", fleet.length === 1 && fleet[0].matcher === "Bash|PowerShell" && fleet[0].hooks.length === 1);
  check("and a second run changes nothing", run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--check"]).status === 0);

  const no = run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--without", "after-compact"]);
  check("--without takes a registered hook out, and says so", !settings(dir).hooks.SessionStart?.length && no.stdout.includes("- after-compact.mjs: no longer registered") && no.stdout.includes("Left out, refused by the owner: after-compact.mjs"), no.stdout);
  const later = run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only"]);
  check("a later sync does not bring it back", !settings(dir).hooks.SessionStart?.length && !later.stdout.includes("+ after-compact.mjs"), later.stdout);
  check("its script is listed as stale, and removed only when asked", later.stdout.replaceAll("\\", "/").includes("- stale   .claude/fleet/scripts/after-compact.mjs") && existsSync(join(dir, ".claude/fleet/scripts/after-compact.mjs")));
  run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--remove-stale"]);
  check("then --check is clean", !existsSync(join(dir, ".claude/fleet/scripts/after-compact.mjs")) && run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--check"]).status === 0);
  const compact = (d) => run("node", [at("after-compact.mjs")], { input: JSON.stringify({ source: "compact" }), env: { ...process.env, CLAUDE_PROJECT_DIR: d } });
  check("the plugin's copy stays silent too, where the project refused it", silent(compact(dir)));
  run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", "--with", "after-compact"]);
  check("--with takes it again", settings(dir).hooks.SessionStart?.length === 1);
  check("a name that is no hook: exit 2, nothing written", run("node", [at("copy-skills-to-project.mjs"), dir, "--without", "relay"]).status === 2);
}

section("What a project that declined the skill copies still needs (P4, P8)");
{
  const dir = project("scripts-too", { "project-rules.md": VERSION });
  const out = run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only"]).stdout;
  check("--hooks-only brings the scripts its own checkpoint runs, and no skill", ["skill-index.mjs", "skill-shape.mjs", "checklists.mjs", "hook-lib.mjs"].every((f) => existsSync(join(dir, ".claude/fleet/scripts", f))) && !existsSync(join(dir, ".claude/skills")));
  const runs = run("node", [join(dir, ".claude/fleet/scripts/skill-index.mjs"), dir]);
  check("and they run from there", runs.status === 0 && run("node", [join(dir, ".claude/fleet/scripts/checklists.mjs"), dir, "--check"]).status === 0, runs.stderr);
  const top = /^## (\d+\.\d+\.\d+)[^\n]*/m.exec(read("standards/CHANGELOG.md"));
  check("the version it says it copies is the one it copies", out.includes(/unreleased$/.test(top[0]) ? `fleet v${top[1]}, unreleased` : `fleet v${top[1]})`), out.split("\n").at(-2));
  const kept = JSON.parse(readFileSync(join(dir, ".claude/fleet/copied.json"), "utf8"));
  check("and copied.json tells a trial copy from a release", Boolean(kept.pilot) === /unreleased$/.test(top[0]), kept.pilot);
}

section("Small faults (P6, P7, P9, P12)");
{
  const run1 = "# U\n\n**Open** since 1 Jan · closes when x · next: none\n\n## Left to do\n";
  const lists = project("zeros", { "docs/checklists/u/1.1.md": `${run1}- [ ] A · 1.1-01\n- [ ] B · 1.1-07\n`, "docs/checklists/u/1.2.md": `${run1}- [ ] A · 1.2-9\n` });
  check("--next keeps a leading zero, and adds none", run("node", [at("checklists.mjs"), lists, "--next", "1.1"]).stdout.trim() === "1.1-08" && run("node", [at("checklists.mjs"), lists, "--next", "1.2"]).stdout.trim() === "1.2-10");

  check("two models for one tier: the line is refused, and says why", lib.subagentModels("Subagent models: small haiku or sonnet · default opus · top fable\n")?.why?.includes("small haiku or sonnet"));
  const half = project("half-line", { "project-rules.md": VERSION, "conventions.md": "Subagent models: small haiku or sonnet · default opus · top fable\n" });
  const said = run("node", [at("copy-skills-to-project.mjs"), half, "--hooks-only"]).stdout;
  check("the copier says so, and sets nothing", said.includes("cannot be read") && settings(half).env === undefined, said);

  const skill = '---\nname: art\ndescription: Say "do the art".\n---\nRead `notes/story.md` and `notes/gone.md`.\n';
  const sister = project("family/story", { "notes/story.md": "x" });
  const game = project("family/game", { ".gitignore": ".claude/usage.log\n", "notes/mine.md": "x", ".claude/skills/art/SKILL.md": skill });
  const index = (...a) => run("node", [at("skill-index.mjs"), game, ...a]);
  check("a file in a sister repository is flagged until it is named", index().stdout.includes("notes/story.md, notes/gone.md") && existsSync(sister));
  index("--write");
  const file = join(game, "docs", "skills.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("**Also look in:** none", "**Also look in:** `../story`, ../not-here"));
  const after = index("--write").stdout;
  check("`Also look in` clears the ones that are there, and only those", after.includes("notes/gone.md") && !after.includes("notes/story.md"), after);
  check("and is kept as it was typed", readFileSync(file, "utf8").includes("**Also look in:** `../story`, ../not-here"));

  // An index first written with an empty log said "nothing yet", and then counted nothing at all.
  writeFileSync(join(game, ".claude", "usage.log"), `${new Date().toISOString()}\tskill\tart\tcalled\t\n`);
  index("--write");
  check("uses are counted after an index that started empty", /\| `art` \|.*\| 1 \|/.test(readFileSync(file, "utf8")));

  // What a skill is for, from its description (the studio site's pilot, S9).
  const say = (description) => {
    const dir = project(`say-${description.length}`, { ".claude/skills/a/SKILL.md": `---\nname: a\ndescription: ${description}\n---\n` });
    return JSON.parse(run("node", [at("skill-index.mjs"), dir, "--json"]).stdout).own[0].what;
  };
  check("what it does, not when to use it", say('Use when a post is due — e.g. "write a post". Takes a post from topic to scheduled. Never publishes.') === "Takes a post from topic to scheduled");
  check("with only a trigger, that, and no dangling dash", say('Use when the site goes to production — e.g. "ship it".') === "The site goes to production");

  const early = "2026-12-26T21:30:00.000Z"; // 27 December, 08:30, in Melbourne
  const day = run("node", ["--input-type=module"], { input: `import { localDay } from ${JSON.stringify(pathToFileURL(at("hook-lib.mjs")).href)}; console.log(localDay(${JSON.stringify(early)}))`, env: { ...process.env, TZ: "Australia/Melbourne" } }).stdout.trim();
  check("a morning in Melbourne is that day, not the day before", day === "2026-12-27", day);
}

section("What a game that reads its rules without importing them found (G2, G5 to G9)");
{
  const dir = project("game", {
    "project-rules.md": VERSION,
    ".gitignore": ".claude/usage.log\nbuild/\n",
    "CLAUDE.md": "Skills: ship. The list is docs/skills.md\n",
    "build/keep.txt": "x",
    ".claude/skills/relay/SKILL.md": '---\nname: relay\ndescription: Our own, e.g. "relay". "MAX" means every claim.\n---\nRead `.claude/usage.log`, `docs/skills.md`, `build/out.json` and `.claude/gone.json`.\n',
    ".claude/skills/ship/SKILL.md": '---\nname: ship\ndescription: Ships, e.g. "ship it"; "MAX" alone does not ship. "git" = a commit.\n---\n',
    ".claude/skills/other/SKILL.md": '---\nname: other\ndescription: Other, e.g. "the other".\n---\n',
  });
  run("git", ["init", "-q", dir]);
  const copy = (...a) => run("node", [at("copy-skills-to-project.mjs"), dir, "--hooks-only", ...a]);
  check("--hooks-only names the project's own skills too", copy("--check").stdout.includes("= own     .claude/skills/relay"));
  copy();
  const manifest = join(dir, ".claude/fleet/copied.json");
  const text = readFileSync(manifest, "utf8");
  if (text.includes('"pilot"')) {
    writeFileSync(manifest, text.replace(/"pilot": "[^"]*"/, '"pilot": "v9.9.9, unreleased, 0000000"'));
    check("a master that moved with no file of this project's changed: still current", copy("--check").status === 0, copy("--check").stdout);
  }

  const index = (...a) => run("node", [at("skill-index.mjs"), dir, ...a]).stdout;
  const said = index();
  check("the index's own files and what git ignores are not missing files; a real one is", said.includes("points at nothing (not in this repository: .claude/gone.json)"), said);
  check("a quoted word that is explained or ruled out sets nothing off", !said.includes("overlaps"), said);
  check("CLAUDE.md points at the index: no skill is unlisted", !said.includes("unlisted"), said);
  index("--write");
  const file = join(dir, "docs", "skills.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("**Accepted:** none", "**Accepted:** `relay`: shadows a fleet skill"));
  const after = index("--write");
  check("a flag on the Accepted line is not told again, and is counted apart", !after.includes("shadows") && after.includes("1 flag(s) accepted") && after.includes("! relay: points at nothing"), after);
  check("and the line is kept as it was typed", readFileSync(file, "utf8").includes("**Accepted:** `relay`: shadows a fleet skill"));
}

finish();
