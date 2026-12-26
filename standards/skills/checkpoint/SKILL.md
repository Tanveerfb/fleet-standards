---
name: checkpoint
description: Use when wrapping up a work session — e.g. "checkpoint", "let's checkpoint", "git checkpoint", "checkpoint MAX", "git checkpoint max", "wrap up for today", "save state before I go", "end of session", "git CPR", "git CPR max". Brings the project's status doc, README and other docs, and its Trello board (if any) current; offers skill improvements and new skills for repeated workflows; then handles git per project-rules §GIT. "git" = commit and push without asking; "MAX" = exhaustive, claim-by-claim verification; "CPR" = checkpoint, then release (multi-branch projects, or single-branch in a cloud session). Ends by asking whether to compact and continue. The goal is a next session that picks up with nothing missing and nothing assumed.
---

# Checkpoint

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

## Invocation modes

Three dials, read from the owner's exact words before starting. What each combination does
in git is **one table, in Step 7**; nowhere else in this skill restates it.

- **`git`** — the commit, and the push where there is one, are already authorised. Saying
  "git checkpoint" *is* the owner calling the commit; asking again is the failure mode.
- **`MAX`** — depth. `checkpoint max` and `git checkpoint max` run Steps 1 to 9 *plus* the
  MAX protocol below, which is mandatory, not a suggestion.
- **`CPR`** — CheckPoint and Release: the checkpoint, then the project's release to
  production. `git CPR` authorises both; `CPR` alone asks before the release.

The dials combine: `git CPR max` is an exhaustive checkpoint, committed and pushed, then the
release. Which column of Step 7's table applies comes from the *Deploys* line of `CLAUDE.md`
(`project-rules.md` §GIT), and from whether this is a cloud session.

**With nobody to answer** (a scheduled run, an Action, a session the owner left to finish;
§ASK): the checkpoint still runs whole, and asks nothing. Every question it would have asked
(Step 2's proposals, a commit or push that needed a yes, Step 9's) is written into *Start
here*'s **Blocked on**, each with its options and a recommendation. Git takes the column the
session has without a yes: the cloud column in a cloud session; otherwise nothing that
needed asking is done, and the tree is left as it is and said so. Never a release. Step 9's
pause is skipped; the questions wait for the owner's next relay.

## Overview

A checkpoint has four parts, done in order:

1. **The deep doc** — the project's living record, in two files with two jobs
   (`project-rules.md` §DOCS): the **snapshot**, `docs/STATUS.md` (what is true right now,
   rewritten every checkpoint), opening with a **Start here** block; and the **session log**,
   `docs/log.md` (what happened, newest first), which nothing loads by default.
   Alongside them, **the project's own documentation** — README and the rest — brought current
   for what the session changed (Step 4).
2. **The Trello board** (Step 6, only if the project's `CLAUDE.md` names one) — mirror the
   snapshot onto it.
3. **Git** (if applicable) — get the actual history current, or explicitly confirm there's nothing
   to commit / it's not a repo.
4. **The pause** (Step 9) — one question box, with one before it only when there are client
   pages or out-of-scope changes to rule on: approve any proposals, and choose to compact and continue, compact and stop, or keep going. The moment the doc
   and git are current is the moment the conversation becomes safe to shed; whether to shed
   it is the owner's call.

There is deliberately no separate terse handoff file. A handoff kept outside the deep doc drifts
from it, and a handoff kept outside version control isn't there when someone needs it — the
`Start here` block does that job from inside the document that git already carries.

## Step 1 — Figure out what actually happened this session

Before writing anything, reconstruct the session's real shape from your own context:

- What was the starting state / what was asked for?
- What decisions were made, and *why* (not just what) — especially any pivot, reversal, or
  abandoned approach. Future-you cannot infer "why we didn't do X" from silence; write it down.
- What got built/changed/fixed, concretely — file paths, command names, config keys, whatever is
  specific to this project's domain (this is not always a codebase — it might be app config, a
  document, infra, anything).
- What was explicitly decided *against* or dropped mid-session (users often redirect scope live —
  those redirections are exactly the kind of thing that gets silently redone by a future session
  that doesn't know about them).
- What is untested / unverified / assumed. Be honest about this — a checkpoint that overclaims
  confidence is worse than one that flags uncertainty.
- Any non-obvious gotcha, constraint, or user preference surfaced this session that isn't already
  written down somewhere durable (CLAUDE.md, existing docs).

## Step 2 — Improve the project's skills, and propose new ones

Two halves: improve the project skills this session used, and look for a workflow that
deserves a skill of its own. **Both are proposals — the owner decides.** This matters most
in projects without application code (`rules/non-application.md`), where most of the work is
procedure — publishing, record-keeping, tenant changes — and a skill is how a procedure stops
being rediscovered.

**Never edit the fleet's own skills here.** In a synced project, `.claude/skills/` also holds
copies of the fleet skills (`.claude/fleet/copied.json` lists them, and marks a synced
project). The next
sync overwrites them and flags any edit as tampering. An improvement to one of those goes back
to the master through `propose-standard`, and is offered as that.

### 2a — Improve the project skills used this session

Check whether this project has `.claude/skills/` skills of its own: not the fleet's, which
`sync-standards` copies there and `.claude/fleet/copied.json` lists. If it does, and any of
those skills were actually read or followed this session, look for what the session taught that the skill does not yet say:

- **A documented warning got hit anyway.** If a skill already said "don't do X" and X got done
  anyway this session (buried mid-paragraph, easy to skim past, wrong section), that's a skill
  authoring bug, not just a one-off mistake. Move the warning earlier, bold it, restructure so the
  next reader can't miss it.
- **A step turned out unreliable, slower, or wrong** in a way the skill didn't warn about —
  the correction belongs in the skill, not only in chat or git history.
- **Something worked well or faster than the documented path** — a selector that held up, a
  shortcut that skipped a round trip, a verification method proven trustworthy. Add it. Skills
  that only accumulate warnings and never bank wins get conservative and slow over time; this
  half is easy to skip and shouldn't be.

This is the whole point of splitting workflows into project skills in the first place: stop
paying the same token cost twice for a mistake or a lesson already learned once. A skill nobody
edits after the session that proved it wrong or wasteful isn't doing that job.

### 2b — Look for a workflow that deserves a new skill

Propose a new skill **only when a multi-step procedure was done twice** — in this session, or
again after an earlier session did it — **or had to be worked out again because nothing
recorded it.** A procedure done once is a note in the status doc, not a skill. **At most one
new skill per checkpoint**: the clearest case wins, and the runner-up waits for next time.

Before proposing, read `decisions.md`: **a skill the owner already declined is not proposed
again** unless the work has changed in a way the declined entry did not foresee.

Where it lives:

- **Project-scoped by default** — `.claude/skills/<name>/SKILL.md`. It travels with the repo
  and loads in cloud sessions
- **Useful to every project?** It belongs in the fleet standard: offer `propose-standard`
  instead of writing a local copy that will drift
- **User-scoped** (`~/.claude/skills/`) only for a personal habit that fits no repository.
  Say that user skills do not load in cloud sessions

### 2c — Put it to the owner, then do it in this checkpoint

Every proposal from 2a and 2b goes into **Step 9's question** — one multi-select, each
option naming the skill and the change in a line — so the checkpoint asks the owner once,
after the docs and git are safe. Note the proposals now, while the session is fresh.

- **Approved improvements** are made in place
- **An approved new skill is written in this checkpoint**, not deferred — the session that
  did the work is the one that knows it. Follow the house shape of the project's other skills,
  or the fleet skills when there are none: a `description` that quotes the phrases that should
  trigger it, then the steps, then the traps. Name it in `CLAUDE.md` where the project lists
  its skills. **Before the checkpoint ends it passes the shape test**, with its trigger
  phrases, and gets its index row (2d): `skill-index.mjs … --shape <name>`, then `--write`.
  A skill with no trigger phrase is a skill nobody runs
- **A declined new skill** gets a one-line `decisions.md` entry — the idea, and that the owner
  declined it — so no later checkpoint proposes it again

Approved changes are committed as Step 9 says. If there is nothing that meets the bar, Step
9 leaves the question out — don't manufacture something to improve or create.

### 2d — The skill index, and the subagent calls to report

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/skill-index.mjs" "<project root>" --write
```

On a project with skills of its own it folds the use log into `docs/skills.md` (§DOCS) and
prints the flags; elsewhere it writes no index. `--file <path>` where the document map keeps
the index somewhere else. What it prints goes in Step 8's report, and nowhere else:

- **the flags, as a count in one line** ("Skills: 2 flagged; say *skill audit* to review").
  They are a prompt to look, never a question in Step 9 and never a verdict;
- **each `~ top-model subagent` line**, with its reason (§AGENTS: the owner is told). One with
  no reason is said plainly.

A project whose `docs/skills.md` does not exist yet gets it from `sync-standards`, not here:
if the project has skills of its own and no index, say so in Step 8 in a line, and run the
command without `--write`. A session that used a skill where no hook runs (another agent) adds
the use by hand: the date with `(reported)` after it.

## Step 3 — Write/update the deep documentation

**Location:** detect the project's existing convention first — an existing `docs/STATUS.md`,
`README.md` "Status" section, `CHANGELOG.md`, `PROJECT.md`, whatever's already there and clearly
serves this purpose. Update it in place, don't fork a second doc. If nothing like this exists,
create `docs/STATUS.md` at the project root.

**If the doc already exists, read the whole snapshot first.** A checkpoint updates it and
extends the log — it does not lose history. Keep sections that are still true; revise
sections that changed; add new sections for new ground covered.

**Two files, and they are maintained differently** (`project-rules.md` §DOCS).

- The **snapshot** (`docs/STATUS.md`) is *rewritten in place* every checkpoint. Its job is to
  be current, not complete: `Start here` and one current-state block, never a stack of them.
  If a line in it is no longer true, it is corrected or cut — never appended below, never
  kept as a "was".
- The **session log** (`docs/log.md`) is append-at-top, newest first. Its job is history, and
  nothing loads it by default. This checkpoint's entry goes there: superseded numbers,
  measurements and the owner's quotes with it.

**A status doc that still holds its session log** (written before the standard split them) is
split in this checkpoint: move the log, verbatim, into `docs/log.md`, newest first, and leave
the pointer line from `templates/STATUS.template.md` in its place. Stacked "still true"
blocks from earlier checkpoints go the same way, into the log entry of the checkpoint that
wrote them. Say in Step 8 that the log moved. Relocation, never summarising.

**The briefs follow the same rule.** `CLAUDE.md` and its area files hold what is true now.
When this checkpoint replaces a line in one, the old line moves, word for word, under the
same heading in `docs/record/<area>.md` (`docs/record/root.md` for the root file) in the same
pass: a brief never gains a "was", a record never loses a line.

**Fold before you append.** History belongs in the record; it does not belong in the reader's way.

1. **Mark what died.** Before writing the new entry, check whether this session *deleted or
   replaced* anything an older log entry describes. If so, add `**RETIRED — <what replaced it>,
   commit <hash>**` as the first line of that entry. An entry that documents a system which no
   longer exists, without saying so, is actively misleading — it reads exactly like an entry that
   still applies.
2. **Fold when the log passes ~800 lines.** Move the oldest session-log entries into
   `docs/archive/log-<YYYY-MM>.md` (create the directory), oldest first, until the log
   is back under the line. Retired entries go first regardless of age.
3. **Leave a stub.** Each folded entry leaves one line in the log: date, one-clause subject,
   and a link to the archive file. A reader must be able to find folded history without knowing
   it exists.
4. **Folding is relocation, never deletion.** Nothing is dropped, summarized away, or rewritten on
   its way to the archive — it moves verbatim. The reason this rule exists is that the opposite
   instruction ("length is fine, completeness beats tidiness") let one project's status doc reach
   2,700 lines, most of it describing deleted systems, which cost every later session real reading
   time and taught several of them things that were no longer true.

**Content to cover — and which file each goes in.** This list is the format; the templates
(`templates/STATUS.template.md`, `templates/log.template.md`) follow it part for part (the
template sets *Things that will save a session* as a quoted block inside *Start here*), and
`relay` reads the snapshot's sections by these names. Adapt the wording to the project,
never the set.

**The snapshot, `docs/STATUS.md`**, in this order:

- **Start here** — Step 5.
- **Things that will save a session** — the few environment facts not discoverable from the
  code that cost real time when unknown. Kept while true.
- **What this project is** — one paragraph, in case the reader has zero prior context.
- **Current state** — what exists right now, concretely. For a codebase: what's built, where.
  For non-code work: what config/content/state exists and where it lives (it may not be files in
  this repo at all — e.g. a running app's own data store, a cloud dashboard, a third-party
  service).
- **Open items** — recommended next steps, priority-ordered.
- **Verified this checkpoint, by measurement** — only what this session checked, with the
  check named.
- **Assumed, not verified** — anything untested or carried on an earlier session's word,
  named plainly and never in the same voice as the section above.
- **Confidence and gaps** — what you would check first coming back cold (M6 fills it claim
  by claim).

**This checkpoint's entry in the log, `docs/log.md`:**

- **What happened** — what got built, changed or fixed, concretely, with the commits and the
  measurements.
- **Decisions and why** — every meaningful choice, especially reversals or abandoned approaches.
  Include *what was tried and didn't work*, not just what succeeded — this is the single most
  valuable thing for preventing a future session from re-treading dead ends. A choice that
  should bind later sessions also goes in `decisions.md` (Step 4).
- **Explicit deviations from any spec/plan the user gave** — anything you or the user changed
  from an original ask, flagged clearly so it doesn't read as an oversight later.
- **A visual fix made without a mockup** (§OWNER's one exception: a bug fix restoring an
  approved design) — one line each: what was broken and what it was restored to.
- **The mistake worth keeping** — a claim this checkpoint corrected, what it said before,
  and why it was wrong. Left out when there is none.

Write it so a reader with *zero* memory of this session — not even the general shape of it —
comes away able to act correctly. Don't assume they'll re-derive intent from file diffs.

## Step 4 — Bring the project's own documentation current

The status doc records the session; the project's documentation describes the project. Both
must be true when the checkpoint lands. **This matters most when the checkpoint pushes** —
`git checkpoint` and `git CPR` publish the repo, and its README is the first thing a visitor,
a collaborator or the next session reads. A pushed feature with a README still describing
last month's app is a stale document shipped on purpose.

**First, where this project keeps each document.** §DOCS names a set; a project may keep one
under another name or inside another file, and says so in `conventions.md`'s table *§DOCS
Document set — mapped, not duplicated*. Read that table and use its paths for everything
below: a design kept in `DESIGN.md` is this project's `design-system.md`. A row that maps to
nothing means the document does not exist yet: create it only if this session gave it
content (§DOCS, *Do not create a document before it has content*), and then add its row. No
table: use the standard names, and look for an obvious equivalent before concluding a
document is missing.

Check every document this session's changes touched, and update what the session made
untrue or incomplete:

- **`README.md`** — what the project is and does, its features, setup and install steps,
  commands and scripts, environment variables, deployment, screenshots. A new feature, a new
  script, a renamed command, a new env var, a changed setup step: each one is a README change.
- **`CLAUDE.md`** and any area `CLAUDE.md` files — commands, the technology table, the
  identity lines (`Deploys`, `Rules`, `Trello board`, `Motif`, the studio lines,
  `Area files · Map`), traps found this session. A replaced line
  moves to `docs/record/` (Step 3); it is not kept beside the new one. **Measure the root
  `CLAUDE.md`** (`wc -c`, or the file's size in PowerShell): past 50 KB, propose a split by
  §SCALE in Step 9's question, with the sections that would move and where. Never split
  unasked.
- **What the project loads (§SCOPE).** The *Rules* line says which rules files apply, and a
  session can outgrow it: a repository without application code gained some; a tool gained
  an interface; a second language arrived (a Python package beside a web app); a backend, an
  AI feature or a board appeared (a `firebase` dependency, a SQLite driver, a model SDK). If
  this session added one, say which files or option the project now needs and offer, in
  Step 9's question, `sync-standards`' *Adding an option* or the new kind's files. Never
  copy a rules file or edit the *Rules* line unasked; the same goes for a kind or option
  the session removed.

**Then §DOCS's set, row for row** — each when its "Updated when" happened this session
(`docs/STATUS.md`, `docs/log.md` and `docs/record/` are Step 3's, `docs/skills.md` Step 2d's):

- **`conventions.md`** — a decision changed: an exception the owner granted, a choice
  specific to this project, the profile block or Python's shape, a row of the document map.
- **`decisions.md`** — the session's choices appended, and its "declined, never again" index
  at the top gaining a line for anything the owner ruled out. **Every dependency this
  session added** has its entry (`rules/app.md` §PACKAGES): read the manifest's diff
  (`package.json`, `pyproject.toml`) rather than trusting memory.
- **`design-system.md`** — a token or a rule changed: colours and their contrast ratios,
  type, spacing, motion tokens, an exclusion, the motif record (`rules/ui.md` §DESIGN).
- **`components.md`**, or its table in `design-system.md` — a component added, moved or
  removed. Where this session built or changed an interface piece or a shared helper, name
  in the log entry what else does the same job, and whether it was joined, changed with it,
  or left apart and why (§OWNER's three checks). "Nothing else does" is a fine answer, once
  searched for.
- **`data-model.md`** — an entity, a relationship or an invariant changed.
- **`environment.md`** and **`.env.example`** — a variable, a credential or an external
  account appeared or went. Names, purposes and owners; never a value.
- **`issues.md`** — an issue found, or closed, this session.
- **`roadmap.md`** — a phase started or finished.
- **`docs/architecture.md`** and the area `CLAUDE.md` files (§SCALE) — a module added, moved
  or removed updates the map; a rule or trap that belongs to one area goes in that folder's
  `CLAUDE.md`, not the root one.
- **`docs/specs/`** (§SPECS) — if this session built or advanced work from a spec, update its
  status line: `in progress`, or `built` once its done-means criteria are verified. Without a
  board, the status word in the spec is the whole record; with one, Step 6 moves the card.
  **An open spec with an *Untouched* list:** compare the routes and components changed since
  the commit it records (`git diff --stat <commit>`, uncommitted work included), not only this
  session's, with its change list; a changed shared piece counts everywhere it is used. Each
  change outside the list goes into Step 9, one option per item: **keep** (it joins the spec,
  the owner's words quoted) or **revert**. A spec with the list and no commit gets one now:
  the commit before its first change.

**The open runs (§CHECKLISTS)**, where the project has `docs/checklists/` (or the folder its
document map names, passed as `--dir`):

1. **Move the rows this session touched** to the heading that is true now, with the editor
   tools. **Under *Done*, ticked and dated, only what was seen working this session**, by the
   owner or on the real thing, and the log entry says what showed it. Built and not seen goes
   under *Built, you haven't seen it*. Only the session named in *Kept by* edits the file;
   another sends it the rows.
2. **Add what the owner placed** in a run and is not there yet. Their words, findings and
   commits go in the run's notes file under the row's id.
3. Then run both, and fix what `--check` finds while the session still knows why the row grew:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/checklists.mjs" "<project root>" --summary
   node "${CLAUDE_PLUGIN_ROOT}/scripts/checklists.mjs" "<project root>" --check
   ```

`Start here`, `roadmap.md` and a spec's status line name the run and row ids; they do not
restate rows. **A release this checkpoint makes closes its run first**, by the `checklist`
skill's *Close a run*, before Step 7. **No checklist yet, and one is due** (a process of
several steps on its second run, unless each run ends in the session that starts it; a run
that outlived a session or passed between sessions; a
hand-kept list in `docs/STATUS.md`, `roadmap.md` or `issues.md` that became a tracker): note
one proposal for Step 9, unless `decisions.md` records a no. **A step a run turned out to
need** is offered for its template there too.

**And the records other rules keep:**

- **A design the owner locked this session** (§OWNER) — the approved mockup is moved to
  `docs/design/<name>.html`, or a canvas's source, pictures and `README.md` to
  `docs/design/<name>/`, with its `decisions.md` entry. Drafts are gitignored and a canvas
  lives outside the repository, so a lock that is not moved never reaches git: check for one
  before the git step.
- **`demo-shortcuts.md`** (`rules/app.md` §SHORTCUTS) — a shortcut taken or paid back.
- **The legal pages against `data-model.md`** (§SECURITY, *A legal page is a spec*) — when
  this session touched data storage, retention or what a form collects, compare what the
  privacy policy, terms and cookie notice promise with what `data-model.md` records and the
  code does. Say in Step 8 whether they still agree; a promise nothing implements is a
  defect to raise, never a line to reword unasked.
- **`docs/family.md`**, in a project whose `CLAUDE.md` declares `Family:` (§FAMILY) — a
  family's manager updates the register's owner and *Awake* lines; any family session with
  members awake runs the cross-checkpoint: what went stale on each side, one line each way.
- **A `CHANGELOG.md`**, if the project keeps one — an entry for what shipped.
- Any other document the project keeps that the session's changes made untrue.

Rules:

- **Update what changed; don't rewrite what didn't.** A checkpoint corrects and extends docs —
  it does not restyle a README the owner wrote.
- **Every claim checked against the repo.** A command in the README exists in
  `package.json`; a path exists; a setup step works as written. A README that tells someone
  to run a script that was renamed is worse than one that says nothing.
- **Copy the business owns is drafted, not applied** (§OWNER). A product or marketing
  README, or user-facing text, gets a proposed change shown to the owner; technical sections
  are updated directly.
- **No documentation change is a valid outcome** — say so in Step 8 rather than inventing an
  edit. But on a checkpoint that pushes new features, "no README change" is the claim to
  double-check, not to assume.

## Step 5 — Write the `Start here` block

The first thing in the deep doc, above everything else, rewritten every checkpoint. Under 15
lines. It is what a cold session reads in its first ten seconds, so it carries only what changes
what that session does next:

```markdown
## Start here

**State:** <one or two sentences — where the project actually is>
**Next:** <the single most useful next action, concrete enough to start on>
**Blocked on:** <what needs the user, or "nothing">
**Don't trust:** <anything in this doc that is assumed rather than verified>
**Live:** <state outside the repo a fresh session needs: where the owner is, how they are working
(e.g. on a phone: drafts as artifacts, short replies), what is mid-flight; or "nothing">
```

Rules that make it worth reading:

- **Live is what a compact used to carry.** After a compact the fleet's `SessionStart` hook
  has the session run relay, which reads it. Only what is temporary goes there; a standing
  rule of the owner's goes into `CLAUDE.md`, which reloads on its own.
- **Overwrite it, never append to it.** A `Start here` with a history in it is not a `Start here`.
- **It indexes, it doesn't duplicate.** Point at sections of the doc by heading rather than
  restating them; two copies of the same fact drift.
- **It names one next action, not a list.** A priority-ordered backlog belongs in "Open items".
- **An open three-strikes count travels** (§AGENTS): where the next action, or anything
  mid-flight, has already failed by one method, its line says so: `tries 2/3: <method>`. A
  method that reached three is named as dead, under the open item it belongs to.

Some environments inject a `=== HANDOFF ===` block naming a scratch path for handoff notes. That
is a separate plugin's file, outside version control on most setups — it is not this step's
output, and writing there instead of into the deep doc loses the handoff.

## Step 6 — Mirror to the Trello board, if the project has one

**Only if the project's `CLAUDE.md` has a `Trello board: <url>` line**, bold or not (the
template writes `- **Trello board**: <url>`; `rules/options/trello.md` §TRELLO). No line, or `none`: skip this step silently. Never search Trello for a board that
might match, and never create one.

This step runs on **every** checkpoint, with or without the `git` prefix — the board is not
git, and updating it is part of the documentation pass. Use the Trello MCP tools
(whatever the session calls them: find them by "Trello", and load them if they are
deferred). If they are unavailable,
say so in Step 8 and carry on — a missing connector never blocks the git step.

**`docs/STATUS.md` is the record and the board mirrors it.** Read the board's lists and
cards first, then reconcile against the snapshot you just wrote:

1. **Match by link, not title.** An open item with a card carries the card's URL in
   `STATUS.md`. Items without a link have no card yet.
2. **Create a card for each new open item** in the list matching its state, and write the
   card's link back into the item in `STATUS.md` — the doc and the board stay cross-linked.
3. **Move cards between lists** to match the snapshot. Lists are Backlog / To do / Doing /
   Review / Done unless `CLAUDE.md` names others. Finished but unverified, or waiting on the
   owner → **Review**. **Done** only for work the snapshot records as verified.
4. **Tick checklist items** whose work this session verified. Never tick on intent.
5. **Correct the board where it disagrees with the snapshot**, and list every correction for
   Step 8 — a card the owner moved by hand is a signal worth surfacing, not just overwriting
   silently.

Never delete or archive a card. Never write anything that is not true in `STATUS.md`.

**A spec with a card:** its status line links the card, so move the card to match the
status Step 4 gave the spec.

## Step 7 — Git, if applicable

Check whether this is a git repository:

```bash
git rev-parse --is-inside-work-tree 2>&1
```

**First, repository or not, run the kind's checks** when this session changed code: every
command the project's rules files list before a checkpoint, read from the file rather than
from memory — `rules/node.md` §BUILD and §TESTING for a Node or web project (typecheck,
lint, tests, build), `rules/python.md` §PYTHON for a Python package (its four commands; a
folder of scripts runs the changed script on one job), `rules/game.md` for the engine's
headless run — in the project's own form from `CLAUDE.md`'s *Commands*. Record what ran and
what it said in the log entry. **A failure stops any push that deploys** — on a
single-branch project, the push is the release — and is said in Step 8; a working branch may
still be pushed, the failure named in the commit message. A repository with nothing to build
says so in a line. MAX's M4 is this run done claim by claim. **In a web project, a session that
changed the shell, a token or a shared component** owes the pages that use it a `layout-pass`
(`rules/web.md` §TESTING): say in the log entry whether it ran. One not run is the first open
item. **Before a release, the newest pass must cover the code that ships**: pages changed since
its commit are swept first, and a release that changed none owes nothing.

**If not a repo:** say so plainly in your final summary to the user ("not a git repo, nothing to
commit") and skip the rest of this step; Steps 8 and 9 still run. Do not suggest `git init`
unless the user asks — that's their call, not implied by running a checkpoint.

**If it is a repo:**

```bash
git status -sb
git diff --stat
git diff --stat --cached
```

Show the user what's uncommitted (working tree + staged) and, if there's an upstream, what's
ahead/behind. A config file its own tool rewrote is read before it is reverted (§AGENTS).
Draft the commit message from the session's actual changes in the repo's own
conventions — read `git log` for the house style first, and match its length and voice rather
than defaulting to a one-liner.

Then do what the table says. It is §GIT's table with the cloud column added; where the two
ever disagree, §GIT wins and this table is the fault. `max` changes the depth, never the git.

| The owner says | Single-branch | Multi-branch | Local only | Cloud session (any *Deploys*) |
| --- | --- | --- | --- | --- |
| `checkpoint` | **Ask** whether to commit; if yes, ask separately whether to push. | Commit and push the working branch. | **Ask** whether to commit. No push. | Commit and push the harness branch. |
| **`git checkpoint`** | Commit and push. | The same as `checkpoint`. | Commit. No push. | Commit and push the harness branch. |
| `CPR` | As `checkpoint`; then nothing to release: say so. | As `checkpoint`, then **ask** before the release. | As `checkpoint`; then nothing to release: say so. | As `checkpoint`, then **ask** before the release. |
| **`git CPR`** | As `git checkpoint`; then nothing to release: say so and stop. | As `git checkpoint`, **then the release.** | As `git checkpoint`; then nothing to release: say so and stop. | As `git checkpoint`, **then the release**: the fast-forward below, of the main branch (single-branch) or of the working branch and then the declared release (multi-branch). |

- **A *Deploys* line that is missing or unclear:** treat the project as single-branch, ask
  the owner once which it is, and write the answer into that line.
- **A no** to the commit is a valid answer: say in Step 8 that the changes are left
  uncommitted, and do not push back. Never push without a yes or a phrase that gives one.
- **Local only:** never add a remote unasked.
- **What to stage:** what this session changed, by path. Never `git add -A` or `git add .`:
  list any other change in the tree and ask whether it goes in.
- **A credential hook copied in this session** (`.githooks/pre-commit`, by `new-project` or
  `sync-standards`) is staged executable: `git add --chmod=+x .githooks/pre-commit`. Those
  skills leave the bit for this commit, since staging is not theirs to do.
- **Multi-branch, before the push made without asking:** check that the branch checked out
  (`git branch --show-current`) is not the production branch the *Deploys* line names. If it
  is, stop and ask: that push would be a release, which only `git CPR` authorises.
- **Cloud session:** the harness branch is a working branch (§GIT, *Cloud sessions*): it is
  pushed without asking because the container is discarded and unpushed work is lost. Never
  push to a branch the harness did not name, except the release below. **Short of a release,
  say in Step 8 by name that the work is on `<harness branch>` and not in the main or
  working branch**: it reaches them only through `git CPR` or a pull request the owner asks
  for, and the next relay lists it.

**The release.** The project's own `CLAUDE.md` says what "release" means on a multi-branch
project (e.g. a squash pull request from `dev` into `master`): follow it exactly, never
improvise one. **Name the target explicitly** — `git push origin HEAD:main`, a pull request
into the named branch, or the release command in `CLAUDE.md`. Never compute it from
`origin/HEAD` or any other ref a shallow or fresh clone may lack: a computed target once
created a stray remote branch literally named `HEAD`.

**After a squash release**, the working branch still holds the commits the squash replaced,
and the next pull request would carry them again. Bring it back in line as the last step of
the same release: `git fetch origin <production>`, then on the working branch
`git merge origin/<production>` (an ordinary merge commit, never a reset or a force push)
and push the working branch. A conflict stops the release there: say so and ask.

**A single-branch project in a cloud session** releases by **fast-forwarding the main branch
to the harness branch**: `git fetch origin <main branch>`, then
`git merge-base --is-ancestor origin/<main branch> HEAD`; if that fails, the main branch has
moved on — stop and ask (merge, or a pull request), and never force. Then
`git push origin HEAD:<main branch>`, the branch named from the *Deploys* line. If the push is
refused (branch protection, or the harness blocks it), say so and offer a pull request.

**A multi-branch project in a cloud session** fast-forwards **the working branch** the
*Deploys* line names to the harness branch the same way (fetch, the ancestor check, stop and
ask if it moved on, `git push origin HEAD:<working branch>`), then releases exactly as the
*Deploys* line declares, from the working branch.

Order is fixed: the checkpoint's commit and push land first, then the release ships them. If
the checkpoint stops for a safety case, the release does not happen. The confirmation says
plainly that **production is updating** — a release is a production deploy.

**Safety cases stop any commit or push, authorised or not**, and are worth a sentence: a
secret in the staged diff, a dirty tree containing work that is not yours, a detached HEAD,
or a push that would need a force. A routine push is not. Otherwise: a new commit (never
amend unless asked), no `--no-verify`, and the staged diff read for anything resembling a
credential before committing. **Where the pushed branch auto-deploys**, say so in the
confirmation: the owner should never learn from somewhere else that a checkpoint shipped.

## Step 8 — Confirm

Tell the user, briefly:

- Paths to the snapshot and the log (created or updated), and whether a session log or a
  replaced line moved out of a file agents read, and where to.
- Project documentation updated in Step 4 — each file and what changed in it — any owner
  copy drafted for approval, or "no documentation change needed" and why.
- Anything folded to the archive this pass, with the archive path — the user should know when
  history moved, and where to.
- Trello: cards created, moved and ticked, plus any correction where the board disagreed with
  the doc — or "no board", or "Trello tools unavailable".
- Skills and subagents, where Step 2d printed anything: the flags as a count in a line, and
  each top-model subagent call with its reason.
- Git outcome: committed+pushed (with the hash and ref range) / committed only / left
  uncommitted / not a repo. Mention a triggered deploy if the branch auto-builds.

Keep this confirmation short — the checkpoint's value is in the files it wrote, not in a long
chat summary repeating them.

Then do Step 9, which is part of every checkpoint.

## Step 9 — Pause: one question box, then do what it decides

A checkpoint is a pause point. The docs and git are current, so the conversation is now safe
to shed — but whether to shed it now is the owner's call: the agent cannot see how full its
context window is, and the owner can (`/context`, or the app's context indicator).

**A box before it, only when there is something to rule on.** These guard what a client or a
release will see, so they are asked first, in a call of their own, four questions at most:

- **Changes outside an open spec's list** (Step 4, *Untouched*): one option per item, keep or
  revert.
- **On a client project** (`Options: client`), the sections this session changed: run
  `client-review`'s Step 1, then one question a page: keep, change or revert.

Nothing of either kind: there is no such box, and nothing is said about it.

**Then one question tool call, four questions at most, "What next" always the last.** Of those
that apply, in this order, take the first three:

1. **The rules the project loads** — only if Step 4 found the session outgrew the *Rules*
   line: add the option or the kind's files now, through `sync-standards`? Name them.
2. **Skill proposals** — only if Step 2 found any: a multi-select, each option naming the
   skill and the change in a line.
3. **A checklist** (§CHECKLISTS) — only if Step 4 found one due, or a step a run's template
   lacks: start it, or add the step? One proposal at most.
4. **Showcase update** — read `rules/options/credit.md` first (§CREDIT; read on demand, never
   imported) — only if `CLAUDE.md`'s `Studio showcase:` line says yes **and** this
   checkpoint recorded a phase done or a notable verified feature: file an update request on
   the studio site's repository (§CREDIT)? Say in a line what it would report.
5. **A `CLAUDE.md` split** — only if Step 4 measured the root past 50 KB: split it by
   §SCALE? Name the sections that would move and their area files in a line.
6. **What next?**
   - **Compact, then continue** — compact now and carry on with the next task in a fresh
     window.
   - **Compact and stop here** — the session ends at this checkpoint.
   - **Keep going, compact later** — there is room for another task first.

**What does not fit is written down, never dropped**, before the box is shown: a `YOU` row on
the open run it belongs to, or a line in *Start here*'s **Blocked on**, with a recommendation.
The next relay raises it. Tell the owner in a line how many were left for next time. The skill
flags are never a question: they are a line in Step 8.

Recommend an option for the last one, and say what it rests on: you cannot measure
the window, so judge from what you can see — a long session, many large outputs (screenshots,
logs, file reads), a phase just closed — and suggest the owner checks `/context` when unsure.
A phase boundary is the usual moment to recommend *Compact, then continue*.

Then act on the answers, and report in a line or two what was done:

- **A kept change joins the spec**, the owner's words quoted; **a reverted one is reverted
  now**, and checked. A page answered *change* is the next piece of work, and stays an open row
  until the owner has seen it again.
- **Approved skill changes are made now** (2c); a declined new skill gets its
  `decisions.md` line, and so does a declined checklist.
- **An approved checklist is started now** with the `checklist` skill, or the step added to its
  template.
- **An approved showcase update is filed as §CREDIT says**, kept as an open item when the
  studio's repository cannot be reached.
- **An approved split is the next piece of work**, done by §SCALE's steps after the pause,
  not in the follow-up commit: it is too large to ride on Step 7's answer. So is an approved
  change to the rules the project loads, done by `sync-standards`.
- **Those changes are committed under the answer Step 7 already had** (§GIT, *An approval
  does not generalise*, names this one exception) — one follow-up commit,
  pushed if Step 7 pushed, committed only if Step 7 only committed, left uncommitted (and said
  so) if the owner declined. A release is not repeated: after a `git CPR`, say the follow-up
  commit is on the branch Step 7 used and ships with the next release — in a cloud session,
  name that branch: it is not in the main or working branch until the next `git CPR`.
- **On either compact answer**, tell the owner in one line that a plain `/compact` is enough,
  and why (below).

### A plain `/compact`

**A plain `/compact` is enough.** The fleet's `SessionStart` hook (matcher `compact|resume`)
tells the next session to run relay, and relay reads `Start here` with its **Live** line. So
before the pause, make sure of two things:

- **Live holds everything that is not on disk**: live state outside the repo (seeded test
  data in a production database, a deployment serving a stale build), what is mid-flight and
  its next concrete action, and what is believed but *un*verified — kept apart from what was
  checked, because a summariser flattens that distinction.
- **Every new standing rule of the owner's is in `CLAUDE.md`** — "never commit on your own
  initiative", "don't touch X without asking". It reloads on its own; Live is overwritten at
  the next checkpoint.

If Step 9 changed either file, that is part of its follow-up commit.

If the owner asks for compact instructions anyway, give one line: `/compact`, plus only what
is new since the checkpoint. Never a block restating the status doc.

Never run `/compact` yourself, and never assume the owner will. It is their call.

## MAX protocol

Runs only where the owner said `max`: `checkpoint MAX`, `git checkpoint max`, `CPR max`,
`git CPR max`. Standard mode reconstructs the session
from your own context, which is exactly where hallucination and quiet omission enter. MAX
replaces recollection with verification. Everything below is required.

**M1. Rebuild the session from artifacts, not memory.** Before writing a word, read the ground
truth: `git log --stat` since the last checkpoint commit, `git diff` for anything uncommitted,
and the current contents of the docs you're about to update. Your memory of the session tells
you *why*; the artifacts tell you *what*. Where they disagree, the artifacts win and the
disagreement itself is worth recording.

**M2. Verify every concrete claim before you write it.** Any file path, function name, symbol,
config key, command, version, count, or number that goes into the doc gets checked against the
repo in this session. A path you're confident about is exactly the kind you get wrong. If a
claim can't be verified, either cut it or mark it explicitly as unverified — never let an
unchecked assertion sit in the doc in the same voice as a checked one.

**M3. Sweep the whole doc for staleness, don't just append.** Read the existing deep doc end to
end and fix anything the session made untrue, including in sections you didn't otherwise touch.
A checkpoint that appends a correct new section below a now-wrong old one has made the document
worse. When you correct a claim, the snapshot carries only the corrected line; **what it
said before and why it was wrong goes in this checkpoint's log entry** (*The mistake worth
keeping*) — a future session that meets the old claim elsewhere needs to recognise it as
retired.

**M4. Run the project's verification and record the real output.** Tests, typecheck, lint,
build — whatever this project actually uses. Write down what ran and what it said. If something
fails, that failure goes in the doc; a green claim you didn't verify is worse than an honest
red one. If verification can't run, record why.

**M5. Write the negative space in full.** Step 3's log items, without gaps — beyond what was
tried and abandoned and why: what the owner declined, in their own words; what was deferred,
and to when; what is out of scope by decision; open questions not yet answered.

**M6. Fill *Confidence and gaps* claim by claim** (Step 3's snapshot section): every verified,
assumed and untested item named, and what you would check first coming back cold.

**M7. Every ruling to its durable place.** Each constraint or ruling the owner gave this
session goes to `CLAUDE.md`, `conventions.md` or `decisions.md`, never only into `Start here`
(Step 5).

**M8. Cross-link doc and commit.** The log entry names the commits; the commit message
reflects what the doc says. A session landing on either can reach the other. The entry is
written before its own commit exists, so it names the session's earlier commits by hash and
this checkpoint's as "and this one" (the log template's *Commits* line). Never amend to add
the hash, and never make a commit only to record it.

**M9. Verify the fold, don't just do it.** After folding, confirm the archive file contains the
moved entries verbatim and the log's stubs point at paths that exist. The same check covers a
session log moved out of the status doc and a line moved to `docs/record/`. A fold that loses an
entry is the one failure mode of this whole step, and it fails silently.

**M10. Verify the board after writing it.** Where Step 6 ran, re-read the board and
confirm every card the snapshot links exists, sits in the list the snapshot implies, and every
new card's link was written back into `STATUS.md`.

**M11. Verify the project docs claim by claim.** Every command, script, path, env var and setup
step in the README and `CLAUDE.md` checked against the repo now — not only the lines this
session touched. A MAX checkpoint that pushes leaves no stale instruction in the README.

## Common mistakes

*Only the traps the steps above do not already name.*

- Writing the deep doc *after* asking about git, so a "no, don't commit yet" answer leaves docs
  updated but uncommitted with no clear note of that — always doc → `Start here` → git, in that order,
  so the git step naturally includes the doc updates in what it offers to commit.
- Treating the `Start here` block as sufficient on its own. It is deliberately lossy (under 15
  lines). If Step 3 is skipped, real information is lost, not just deferred.
- Assuming a project is code just because most projects are. Some projects (like a streaming-app
  config rebuild, a document, an infra change) have no meaningful git diff at all — the "current
  state" lives somewhere else entirely. Document *that* location precisely.
- Treating **MAX** as "write more words". Length is not the dial — verification is. A shorter
  document where every claim was checked beats a longer one padded with confident recollection.
- Skipping M4 because the suite was green earlier in the session. "Earlier" isn't now, and the
  checkpoint's own doc edits may have been the thing that broke it.
