---
name: checklist
description: Use to track a process that repeats — e.g. "make a checklist", "start the 1.1 checklist", "new checklist for this release", "add this to the checklist", "move that to the next update", "what's left on the checklist", "close the checklist", "turn this list into a checklist", "make a template from this run". One template per process and one file per run under docs/checklists (project-rules §CHECKLISTS). Starts a run from its template, adds and moves rows, closes a run with nothing left open and nothing lost, and brings a hand-kept list into shape between runs. A tick only ever means seen working. Never reshapes a run in use, and never deletes a row.
---

# Checklist

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

A process that repeats is tracked in a file the owner keeps open while they work, so it stays
**short, plain and true** (§CHECKLISTS). `relay` reads the open rows, `checkpoint` moves the
rows a session touched; this skill does the rest.

The script, for all of it (`--dir <path>` where `conventions.md`'s document map keeps the
checklists somewhere other than `docs/checklists/`):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/checklists.mjs" "<project root>" --check
```

## The shape

```
# Update 1.0.0

**Open** since 25 Dec 2026 · closes when 1.0.0 is released · next: 1.1.0.md
**Kept by:** kits · **Template:** _template.md · **Detail:** 1.0.0-notes.md
<!-- summary: written by the script -->
Left 2 · yours 1 · built, not seen 1 · held 1 · done 1
<!-- /summary -->

## Left to do
- [ ] Boss gimmicks shown on screen · game · 1.0-14
- [ ] Pick Iron's look · YOU · 1.0-15

## Built, you haven't seen it
- [ ] A stun ends a stance in every fight · 1.0-09

## Held
- [ ] Event shop · waits on the events page · 1.0-21

## Done
- [x] Taunt with a running light · 25 Dec · 1.0-03

## Moved or dropped
- Aura drawn live · moved 26 Dec to 1.1.0 · 1.0-07
- A second bench · dropped 26 Dec: nobody used the first · 1.0-08
```

- **The heading is the state.** A row changes state by moving under another heading, whole.
- **The tick means seen working** (§TESTING), by the owner or by the agent on the real thing.
  Built, drafted, approved and "tests pass" are *Built, you haven't seen it*.
- **One line, about 160 characters, in words the owner would use.** Their quotes, numbers,
  findings and commits go in `<run>-notes.md` under the row's id.
- **The id is last and never changes**, not even when the row moves to another run.
  `--next <run>` gives the next free one.
- **`(quiet)`** on a row keeps it out of the release notes. **`tries 2/3: <method>`** is an
  open three-strikes count (§AGENTS).
- **The keeper writes.** Only the session named in *Kept by* edits the file; another session
  sends it the row. The owner may tick or type in it at any time, so read the file and its
  diff before writing to it, and never undo their edit.

## Start a run

1. **Is it due a checklist?** The process is on its second run, or this run will outlive the
   session or pass between sessions, or the owner asked. A one-off with three steps is not, and
   neither is a run that starts and ends in one session (a small site's release, three times a
   day): its skill is enough.
2. **No template yet:** build it with the owner from how the last run really went (the log,
   the skill, the list they kept by hand): the steps in order, the check that makes each done,
   the points where their word is needed marked **STOP**. Show it, then write
   `docs/checklists/<process>/_template.md` from
   `${CLAUDE_PLUGIN_ROOT}/templates/checklists/_template.template.md`, and the board,
   `docs/checklists/README.md`, from `README.template.md`, if there is none.
3. **Write the run file** from `run.template.md`: the template's rows with this run's ids, in
   its order, then the rows moved in from the last run (their own ids kept), then what the
   owner has placed in it. A template row that cannot apply goes straight to *Moved or
   dropped* as `dropped <date>: n/a, <why>`.
4. `--summary`, then `--check`. Show the owner what is theirs first.

A batch inside a bigger run (a new character in an update) copies that process's template rows
into the run under one `###` heading, with the run's own ids.

## Add, move, drop

- **Added the turn the owner places it**, under *Left to do*, in their words cut short. A step
  the process turned out to need is added now, and offered for the template at the checkpoint.
- **Moved** when it will not make this run: its line goes to *Moved or dropped* with the date
  and the target, and the row itself, id and all, to the target's file. That file may be
  started early.
- **Dropped** only on the owner's word, with the date and why.
- **Never deleted.** A row that vanished is a decision nobody can find.

## Close a run

Its goal has shipped. In this order:

1. `--close <run>` lists what is not done. Each one is **seen** (with what showed it),
   **moved** or **dropped**, the owner's answer where it is theirs, asked together (§ASK).
   Never tick a row to empty the list.
2. **Release notes:** `--compare <run> <notes file>`. Where the notes carry the ids (in a
   hidden comment beside each line, `<!-- 1.0-03 -->`) it is exact; where they do not, it
   prints the list to read beside them. Every done row that is not quiet is in the notes, and
   nothing in the notes is not done.
3. **Rows this run added that every run needs** are offered for the template.
4. The first line becomes `**Closed** <date> · <what shipped>`. The file stays where it is:
   moving it would break every link into it.
5. `--summary`, `--check`.

## Bring a hand-kept list into shape

**Only between runs.** A run in use keeps its shape until it closes: say so, and offer to start
the next one in this shape. When the owner says yes:

1. Read the whole list. Every line becomes a row or a note; nothing is thrown away.
2. Sort by what is true now, checked and not copied: a line ticked for "built" is *Built, you
   haven't seen it*.
3. The words cut from a row go to the notes file, word for word, under its id.
4. Show the owner the new file beside the old one before the old one goes to
   `docs/archive/`.

## Traps

- **A row that grows.** The second sentence is the sign: it belongs in the notes.
- **The same fact twice.** `docs/STATUS.md`, the roadmap and commits name ids. On a project
  with a Trello board, a process lives on the board or here, never both.
- **A checklist for its own sake.** One nobody opens is a second place to be wrong.
