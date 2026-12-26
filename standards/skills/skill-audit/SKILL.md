---
name: skill-audit
description: Use to audit a project's own skills — e.g. "skill audit", "audit our skills", "clean up the skills", "which skills do we use", "are our skills any good", "merge these skills", "remove the skills we don't use". Reads the skill index (docs/skills.md) and every skill the project wrote itself, reports a verdict for each with the evidence in docs/audits/<date>-skill-audit.md, and changes only what the owner picks - fix, tighten, merge or retire, one commit each. Never touches a fleet copy or a machine-wide skill, never runs by itself, and never calls a skill unused without saying since when it was counted.
---

# Skill audit

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

Finds which of a project's own skills earn their place, and makes the ones that stay worth
running. **It reports, the owner picks, then it changes.** Nothing is edited, merged or deleted
before a pick.

**Out of scope, always:** the fleet's copies (`.claude/fleet/copied.json` lists them; a fix goes
to the master through `propose-standard`) and `~/.claude/skills/`, whose names are read only to
spot a twin.

## Step 1 — The facts

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/skill-index.mjs" "<project root>" --json
```

It gives each own skill's uses, dates, trigger phrases and size, and the flags. No
`docs/skills.md` yet: say so, offer it as `sync-standards` check (r) does, and go on without the
counts.

**How far the counts go back decides what they prove.** `countingSince` is the day the log
started. Before it is 60 days old, use rests on git history and on what the owner says; the
report opens by saying so. `/skill-doctor`, in the terminal on the owner's PC, counts further
back for that one machine: ask for it only where a verdict hangs on it. It does not answer over
Remote Control.

No skills of the project's own: say so, and stop. That is a whole answer.

## Step 2 — Read each skill

All of `SKILL.md`, and the names of the files beside it. For each:

- **What it names**: every path, script, command and skill, checked. A flag that says a path is
  *not in this repository* may be a path in another one: look at the sentence around it.
- **Where it is named**: `CLAUDE.md`, the checklists, other skills, the last weeks of
  `docs/log.md`.
- **Does it fit how the project works now?** Against `conventions.md`, the checklists, the newer
  skills and the log. This is the one judgement here: say what each one rests on.
- **A shadow** (a fleet skill's name on the project's own): compare it with the master, and list
  what it does that the master does not, and the other way round.

Reading many at once is a subagent's job where there is one, its model named (§AGENTS).

## Step 3 — The report

`docs/audits/<date>-skill-audit.md`: a line on what the counts cover, then a table, the ones to
act on first.

| Id | Skill | Verdict | Evidence, in a line | What would change |
| --- | --- | --- | --- | --- |

| Verdict | Means |
| --- | --- |
| **Keep** | Used, loads, fits |
| **Fix triggers or shape** | It would work if it were set off, or loaded whole |
| **Tighten or split** | Too long to load for what it does: detail goes in files beside it |
| **Merge into `<name>`** | Two skills, one job |
| **Retire** | No use recorded, or its workflow is gone |
| **Send to the fleet** | Every project could use it: `propose-standard` |
| **Return to the fleet copy** | A shadow with no reason left to differ. What it does better is proposed first |

- **Never "unused"**: "no use recorded since `<date>`". A quiet skill is not a dead one: a
  release skill runs once a month.
- **A flag is where to look, not a verdict.** A flagged skill can be a *Keep*.
- Say what each change saves or fixes. "Tidier" is not a reason to touch a skill that works.

## Step 4 — The owner picks

By id, through the question tool, the ones to act on only: *Keep* rows need no answer. Retiring
is asked for each skill by name. **With nobody to answer, stop here** (§ASK).

## Step 5 — Do what was picked

One commit per pick where the project commits, each with every place that named the skill put
right (`CLAUDE.md`, the checklists, other skills):

- **Fix, tighten, split:** the skill's rules and the owner's words in it stay; what moves to a
  file beside it is named in the skill, with when to read it.
- **Merge:** the leaving skill's content goes in word for word first, then is tightened. Then
  check, read-only, that every line of it is in the survivor or was cut on purpose, and name
  those. The survivor keeps both sets of trigger phrases.
- **Retire:** the folder is deleted on that skill's own pick. The report and the index's
  *Retired* list name the date, why, and the commit that still holds it. One line in
  `decisions.md`, so the checkpoint does not propose it again.
- **Send, return:** through `propose-standard`, and `sync-standards` for the copy. Not here.

Each skill touched passes the shape test: `skill-index.mjs … --shape <name>`.

## Step 6 — Close

Write the verdict and date in the index's *Last audit* column, and any flag the owner settled on
its *Accepted* line (`relay: shadows a fleet skill`), then run the script with `--write`. The report's first line says which picks were applied. Tell the owner in a few lines:
how many skills, how many kept, what changed, what is waiting. Git follows §GIT.

## Traps

- **Tidying a fleet copy.** The next sync undoes it, and it flags as tampering.
- **Cutting the warnings.** A skill's traps are what it learned the hard way: they are the last
  thing to go, not the first.
- **Merging because two names look alike.** They merge if they do one job.
