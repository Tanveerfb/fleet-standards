// The subagent guard, the default model it leans on, and the use log.
// Alone: node tests/parts/subagent-and-use-log.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { S, check, finish, project, run, scratch, section, silent } from "../lib.mjs";

const LINE = "Subagent models: small haiku · default opus · top fable";
const guard = join(S, "scripts", "subagent-model.mjs");
const log = join(S, "scripts", "use-log.mjs");
const copier = join(S, "scripts", "copy-skills-to-project.mjs");
const lib = await import(pathToFileURL(join(S, "scripts", "hook-lib.mjs")).href);

section("The Subagent models line (standards/scripts/hook-lib.mjs)");
{
  const same = (text, want) => JSON.stringify(lib.subagentModels(text)) === JSON.stringify(want);
  const want = { small: "haiku", default: "opus", top: "fable" };
  check("read plain, bold and as a list item", same(`x\n${LINE}\n`, want) && same("- **Subagent models:** small `haiku` · default opus · top Fable.\n", want) && same("**Subagent models**: small haiku · default opus · top fable\n", want));
  check("no line: null", lib.subagentModels("# Conventions\n") === null);
  check("a line missing a tier is malformed, not guessed", lib.subagentModels("Subagent models: small haiku · default opus\n")?.malformed === true);
  check("a full id names its tier", lib.isModel("claude-fable-5-2", "fable") && !lib.isModel("claude-opus-5-6", "fable"));
}

section("Subagent guard (standards/scripts/subagent-model.mjs)");
{
  const on = project("subagents", { "conventions.md": `# Conventions\n\n${LINE}\n` });
  const call = (tool_input, dir = on) => run("node", [guard], { input: JSON.stringify({ tool_name: "Agent", tool_input }), env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  const base = { prompt: "x", description: "look for x" };
  const refused = {
    "the top model with no reason": { ...base, model: "fable" },
    "the top model by its full id": { ...base, model: "claude-fable-5-2" },
    "a fork": { ...base, subagent_type: "fork" },
    "a fork that names a cheap model": { ...base, subagent_type: "fork", model: "haiku" },
    "the Plan helper with no model": { ...base, subagent_type: "Plan" },
    "an empty reason": { ...base, model: "fable", description: "TOP-OK: " },
    "the reason not at the start": { ...base, model: "fable", description: "audit TOP-OK: hard" },
    "a model the line does not name, which may be a dearer one": { ...base, model: "sonnet" },
  };
  for (const [label, input] of Object.entries(refused)) {
    const r = call(input);
    check(`refuses: ${label}`, r.status === 2 && r.stderr.includes("§AGENTS") && r.stderr.includes("TOP-OK"), `exit ${r.status}`);
  }
  const allowed = {
    "no model: the project's default takes it": base,
    "the default, named": { ...base, model: "opus", subagent_type: "general-purpose" },
    "the small model": { ...base, model: "haiku" },
    "a model that is none of the three, with a reason": { ...base, model: "sonnet", description: "TOP-OK: comparing the two" },
    "a helper whose definition names its model": { ...base, subagent_type: "claude-code-guide" },
    "the top model with a reason": { ...base, model: "fable", description: "TOP-OK: the audit needs it" },
    "a fork with a reason": { ...base, subagent_type: "fork", description: "TOP-OK: needs this whole conversation" },
    "the Plan helper with a model": { ...base, subagent_type: "Plan", model: "opus" },
  };
  for (const [label, input] of Object.entries(allowed)) {
    const r = call(input);
    check(`allows: ${label}`, silent(r) && r.stderr === "", `exit ${r.status}: ${r.stderr}`);
  }
  check("no line in conventions.md: lets everything through", call({ ...base, model: "fable" }, project("subagents-no-line", { "conventions.md": "# x\n" })).status === 0);
  check("no conventions.md at all: the same", call({ ...base, model: "fable" }, project("subagents-none")).status === 0);
  check("a malformed line: the same", call({ ...base, model: "fable" }, project("subagents-bad", { "conventions.md": "Subagent models: opus\n" })).status === 0);
  check("top and default the same model: nothing to gate but a fork", call({ ...base, model: "opus" }, project("subagents-same", { "conventions.md": "Subagent models: small haiku · default opus · top opus\n" })).status === 0);
  check("unreadable input: fails open", run("node", [guard], { input: "{not json", env: { ...process.env, CLAUDE_PROJECT_DIR: on } }).status === 0);
}

section("The default model setting (copy-skills-to-project.mjs)");
{
  const version = "**Version:** 1.0.0\n";
  const settings = (dir) => JSON.parse(readFileSync(join(dir, ".claude", "settings.json"), "utf8"));
  const on = project("default-on", { "project-rules.md": version, "conventions.md": `${LINE}\n`, ".claude/settings.json": JSON.stringify({ env: { MINE: "1" } }) });
  const first = run("node", [copier, on, "--hooks-only"]);
  check("written from conventions.md, the project's own env kept", first.status === 0 && settings(on).env.CLAUDE_CODE_SUBAGENT_MODEL === "opus" && settings(on).env.MINE === "1", first.stdout);
  check("--check afterwards is clean", run("node", [copier, on, "--hooks-only", "--check"]).status === 0);
  writeFileSync(join(on, "conventions.md"), "Subagent models: small haiku · default sonnet · top fable\n");
  check("the line changed: --check says so", run("node", [copier, on, "--hooks-only", "--check"]).status === 1);
  const off = project("default-off", { "project-rules.md": version });
  run("node", [copier, off, "--hooks-only"]);
  check("no line: no setting", settings(off).env === undefined);
  const local = project("default-local", { "project-rules.md": version, "conventions.md": `${LINE}\n` });
  check("--subagent-default --check: reports, writes nothing", run("node", [copier, local, "--subagent-default", "--check"]).status === 1 && !existsSync(join(local, ".claude")));
  run("node", [copier, local, "--subagent-default"]);
  check("--subagent-default: the setting and nothing else", JSON.stringify(settings(local)) === JSON.stringify({ env: { CLAUDE_CODE_SUBAGENT_MODEL: "opus" } }) && !existsSync(join(local, ".claude", "fleet")));

  // Every hook registered once, however often the copier runs.
  run("node", [copier, off, "--hooks-only"]);
  const hooks = settings(off).hooks;
  const uses = Object.entries(hooks).flatMap(([event, list]) => list.filter((e) => e.hooks.some((h) => h.command.includes("use-log.mjs"))).map((e) => `${event}:${e.matcher ?? "-"}:${e.hooks[0].if ?? "-"}`));
  check("the use log is registered four times, once per event and matcher", uses.sort().join(" ") === "PostToolUse:Agent|Task:- PreToolUse:Read:Read(**/SKILL.md) PreToolUse:Skill:- UserPromptExpansion:-:-", uses.join(" "));
  check("and the subagent guard once", hooks.PreToolUse.filter((e) => e.hooks.some((h) => h.command.includes("subagent-model.mjs"))).length === 1);
  check("the shared module is copied beside them", existsSync(join(off, ".claude", "fleet", "scripts", "hook-lib.mjs")));
  // The copies stand alone: run one from the project, not from the master.
  const copied = run("node", [join(on, ".claude", "fleet", "scripts", "subagent-model.mjs")], { input: JSON.stringify({ tool_input: { subagent_type: "fork" } }), env: { ...process.env, CLAUDE_PROJECT_DIR: on } });
  check("a project's own copy of the guard runs", copied.status === 2, copied.stderr);
}

section("Use log (standards/scripts/use-log.mjs)");
{
  const IGNORE = ".env*\n.claude/usage.log\n";
  const on = project("log-on", { ".gitignore": IGNORE, "conventions.md": `${LINE}\n`, ".claude/x": "" });
  const send = (input, dir = on, args = []) => run("node", [log, ...args], { input: JSON.stringify(input), env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  const entries = (dir = on) => (existsSync(join(dir, ".claude", "usage.log")) ? lib.readLog(readFileSync(join(dir, ".claude", "usage.log"), "utf8")) : []);
  const last = () => entries().at(-1);
  const skill = { hook_event_name: "PreToolUse", tool_name: "Skill", tool_input: { skill: "render-audit" } };

  check("a skill Claude calls", silent(send(skill)) && last()?.name === "render-audit" && last().how === "called");
  send({ hook_event_name: "UserPromptExpansion", expansion_type: "slash_command", command_name: "fleet:relay", prompt: "/fleet:relay secret words" });
  check("a skill the owner types, with nothing they typed after it", last()?.name === "fleet:relay" && last().how === "typed" && !JSON.stringify(last()).includes("secret"));
  send({ hook_event_name: "PreToolUse", tool_name: "Read", tool_input: { file_path: "C:\\p\\.claude\\skills\\kitcheck\\SKILL.md" } });
  check("a SKILL.md read as a file", last()?.name === "kitcheck" && last().how === "read");
  const before = entries().length;
  send({ hook_event_name: "PreToolUse", tool_name: "Read", tool_input: { file_path: "C:\\p\\standards\\skills\\kitcheck\\SKILL.md" } });
  send({ hook_event_name: "UserPromptExpansion", expansion_type: "mcp_prompt", command_name: "x" });
  check("a SKILL.md that is not a project's skill, and an MCP prompt: not a use", entries().length === before);
  const agent = (resolvedModel, description) => ({ hook_event_name: "PostToolUse", tool_name: "Agent", tool_input: { description, prompt: "secret prompt" }, tool_response: { status: "async_launched", resolvedModel } });
  send(agent("claude-fable-5-2", "TOP-OK: the\taudit"));
  check("a helper on the top model: marked, with its reason on one line", last()?.kind === "subagent" && last().how === "top" && last().note === "TOP-OK: the audit");
  send(agent("claude-sonnet-5-6", "TOP-OK: comparing the two"));
  check("a model the project does not name, let through for its reason: told too", last()?.how === "top" && last().note.includes("comparing"));
  send(agent("claude-opus-5-6", "a private subject"));
  check("a helper on another model: no description kept", last()?.how === "ok" && last().note === "");
  check("no prompt text ever reaches the log", !readFileSync(join(on, ".claude", "usage.log"), "utf8").includes("secret"));

  const noIgnore = project("log-not-ignored", { ".gitignore": "node_modules\n", ".claude/x": "" });
  check("a project that does not ignore the log: nothing written", silent(send(skill, noIgnore)) && !existsSync(join(noIgnore, ".claude", "usage.log")));
  check("no .claude folder: no crash", silent(send(skill, project("log-no-folder", { ".gitignore": IGNORE }))));
  check("unreadable input: silent, exit 0", silent(run("node", [log], { input: "{not json", env: { ...process.env, CLAUDE_PROJECT_DIR: on } })));

  // The plugin's hook and the project's copy both run: one use is one line.
  const both = project("log-both", { ".gitignore": IGNORE, ".claude/settings.json": JSON.stringify({ hooks: { PreToolUse: [{ matcher: "Skill", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/.claude/fleet/scripts/use-log.mjs" --project-copy' }] }] } }) });
  send(skill, both);
  send(skill, both, ["--project-copy"]);
  check("plugin and project copy both registered: counted once", entries(both).length === 1);

  // A worktree goes, with every ignored file in it: the log is kept in the main checkout.
  const main = project("log-main", { ".gitignore": IGNORE, ".claude/keep": "x" });
  const git = (...a) => run("git", ["-C", main, "-c", "user.name=t", "-c", "user.email=t@example.com", ...a]);
  run("git", ["init", "-q", main]);
  git("add", "-A");
  git("commit", "-q", "-m", "x");
  const tree = join(scratch, "log-tree");
  git("worktree", "add", "-q", tree);
  mkdirSync(join(tree, ".claude"), { recursive: true });
  send(skill, tree);
  check("in a worktree: logged in the main checkout", entries(main).length === 1 && !existsSync(join(tree, ".claude", "usage.log")));
}

finish();
