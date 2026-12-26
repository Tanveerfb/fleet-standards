#!/usr/bin/env node
// PreToolUse hook for the Agent tool (matcher "Agent|Task"). Enforces the part of §AGENTS'
// *Every subagent names its model* that a setting cannot.
//
// A call with no `model` runs on the project's default subagent model, set from the
// `Subagent models:` line in conventions.md as CLAUDE_CODE_SUBAGENT_MODEL in
// .claude/settings.json. Three calls get round that, so this refuses them (exit 2, the reason
// on stderr for the agent) unless `description` starts `TOP-OK: <why this job needs it>`:
//
//   1. the project's top model, named, or a model the line does not name at all (it may be a
//      dearer one: nothing here knows prices);
//   2. a fork, which always runs on the session's own model;
//   3. the built-in Plan helper with no `model`: it ignores the default (seen 2026-12-26).
//
// Everything else passes, a helper whose own definition names a model included. No line in
// conventions.md, a line it cannot read, or input it cannot read: it lets the call through.
// The reason is the agent's own word, so it is not the only gate: use-log.mjs records what
// each helper really ran on, and checkpoint lists the top-model calls to the owner.
//
// No model is named here: the line in conventions.md is the only place that changes when a
// new one appears.

import { hookInput, isModel, projectDir, projectSubagentModels } from "./hook-lib.mjs";

try {
  const input = hookInput();
  const call = input?.tool_input;
  const models = call && projectSubagentModels(projectDir(input));
  if (models && !models.malformed) {
    const text = (v) => (typeof v === "string" ? v.trim() : "");
    const model = text(call.model).toLowerCase();
    const type = text(call.subagent_type).toLowerCase();
    const reasoned = /^TOP-OK:\s*\S/i.test(text(call.description));
    const gated = models.top !== models.default;

    let why = "";
    if (type === "fork") why = "a fork runs on this session's own model, whatever `model` says";
    else if (gated && isModel(model, models.top)) why = `this call asks for the top model (${models.top})`;
    // A model the line does not name may be dearer than the one it calls top: nothing here knows
    // prices, so it needs a reason too.
    else if (model && ![models.small, models.default, models.top].some((name) => isModel(model, name))) why = `"${model}" is none of this project's three models`;
    else if (!model && type === "plan") why = "the Plan helper ignores the project's default and would run on this session's own model: name one";

    if (why && !reasoned) {
      process.stderr.write(
        `Blocked (§AGENTS, every subagent names its model): ${why}. This project uses ${models.small} for ` +
          `searches, reading and small jobs, and ${models.default} for coding, audits and anything complex or that ` +
          "reads images. Where the job really needs another, start `description` with " +
          '"TOP-OK: <why this job needs it>"; the owner sees every such call.\n',
      );
      process.exit(2);
    }
  }
} catch {
  // A broken guard must never stop a session.
}
process.exit(0);
