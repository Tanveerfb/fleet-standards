#!/usr/bin/env node
// Records each use of a skill, and what each subagent really ran on, in .claude/usage.log.
// checkpoint folds the skills into docs/skills.md (skill-index.mjs) and lists the top-model
// subagent calls to the owner.
//
// One script, four registrations, told apart by the event (inputs captured 2026-12-26):
//   PreToolUse, "Skill"               Claude calls a skill: tool_input.skill
//   UserPromptExpansion               the owner types /name: command_name. This path never
//                                     reaches PreToolUse
//   PreToolUse, "Read", with `if`     a session reads a SKILL.md itself. The `if` keeps a
//                                     process from starting on every other file read
//   PostToolUse, "Agent|Task"         a helper started: tool_response.resolvedModel
//
// It never blocks, prints nothing, and exits 0 on anything it cannot read. It writes only
// where the project's .gitignore lists `.claude/usage.log` (sync-standards adds it on the
// owner's yes), so it never makes a tree dirty. The plugin's copy stays silent where the
// project registers its own, so a use is counted once.

import { appendFileSync } from "node:fs";
import { hookInput, isModel, logLine, projectCopySpeaks, projectDir, projectSubagentModels, usageLog, usageLogWanted } from "./hook-lib.mjs";

try {
  const input = hookInput();
  const dir = projectDir(input);
  if (input && usageLogWanted(dir) && !projectCopySpeaks(dir, "use-log.mjs")) {
    let entry = null;
    if (input.hook_event_name === "UserPromptExpansion") {
      if (input.expansion_type === "slash_command" && input.command_name) entry = ["skill", input.command_name, "typed"];
    } else if (input.tool_name === "Skill") {
      if (input.tool_input?.skill) entry = ["skill", input.tool_input.skill, "called"];
    } else if (input.tool_name === "Read") {
      const name = /[\\/]\.claude[\\/]skills[\\/]([^\\/]+)[\\/]SKILL\.md$/i.exec(input.tool_input?.file_path ?? "")?.[1];
      if (name) entry = ["skill", name, "read"];
    } else if (input.hook_event_name === "PostToolUse" && (input.tool_name === "Agent" || input.tool_name === "Task")) {
      const ran = input.tool_response?.resolvedModel;
      const models = projectSubagentModels(dir);
      if (ran) {
        const said = input.tool_input?.description ?? "";
        // The top model, or a call the guard let through for its stated reason (a fork, or a
        // model the project does not name): the owner is told of both.
        const top = models && !models.malformed && ((models.top !== models.default && isModel(ran, models.top)) || /^\s*TOP-OK:/i.test(said));
        // The description is kept for such a call alone: it holds the reason.
        entry = ["subagent", ran, top ? "top" : "ok", top ? said : ""];
      }
    }
    if (entry) appendFileSync(usageLog(dir), logLine([new Date().toISOString(), ...entry]));
  }
} catch {
  // A missed count is better than a stopped session.
}
process.exit(0);
