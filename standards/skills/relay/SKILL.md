---
name: relay
description: Use at the START of a work session to pick up where the last one left off — e.g. "relay", "relay max", "let's continue", "continue where we left off", "catch me up", "where were we", "resume the project", "what was I doing", "pick up from the handoff". The inverse of the checkpoint skill — checkpoint writes the handoff, relay loads it AND verifies it still describes the repo before any work starts. "MAX" means claim-by-claim verification plus a fresh test/build baseline. The goal is to start with a true picture, not a confident stale one.
---

# Relay

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

The baton half of `checkpoint`. Checkpoint's job is to write the record; relay's
job is to **load it and distrust it**.

## The thesis

Checkpoint MAX exists because *artifacts beat memory*. Relay exists because
**the repo beats the handoff**.

A handoff is a snapshot, and it starts decaying the moment it's written:
commits land, the user edits files by hand, branches move, another agent runs.
The failure this skill prevents is an agent reading a confident document,
believing it, and building three hours of work on a claim that stopped being
true last week.

Real examples of what that looks like:

- A handoff names a commit. That commit was rebased away, or isn't an ancestor
  of HEAD any more.
- A status doc says a store is at schema `v7`. It shipped `v8` two sessions ago
  and nobody updated the note.
- A status doc says a feature "works". It does not — that line was written from
  intent, not verification, and it survived because nobody checked.
- The handoff's stated next step is **already done**, so a fresh agent does it
  twice.
- The working tree has uncommitted changes the previous agent did not write —
  the user edited something by hand and it is sitting there unexplained.

Relay's output is not a summary. It is an **orientation plus a staleness list**.

## Invocation modes

One dial: depth.

| Phrase | Depth |
| --- | --- |
| `relay`, `let's continue`, `catch me up`, `where were we` | Standard. Steps 1 to 8. |
| **`relay MAX`**, **`relay max`** | **Exhaustive.** Steps 1 to 8 *plus* the MAX protocol, which is mandatory, not a suggestion. |

## Before you start: check what's already loaded

**Do not re-read what the harness already injected.** Look in the context you
already have for auto-loaded `CLAUDE.md` / `AGENTS.md` (and the rules files it
imports: `project-rules.md` and those under `rules/`), plus any `=== HANDOFF ===` or `=== MEMORY ===`
block. Re-reading those is wasted tokens and makes the report look thorough
while adding nothing. Relay's value is in the layers that are **not**
auto-loaded: the status doc (usually far too big to inject), the decisions
ledger, and git reality.

**The handoff is the `Start here` block of the status doc**, not a separate
file. `checkpoint` deliberately writes no standalone handoff — one kept outside
the status doc drifts from it, and one kept outside version control isn't there
when needed. The status doc is `docs/STATUS.md` by fleet convention; if it is
absent, look for whatever the project uses instead (a `README.md` status
section, `PROJECT.md`) and say in the report that the convention isn't
followed. A `=== HANDOFF ===` block from another plugin is a hint, not the
record — where it disagrees with `Start here`, report the disagreement.

**A session in a family sets cross-session first.** If `CLAUDE.md` declares `Family:`
(`rules/options/family.md` §FAMILY), set cross-session from who is active before anything
else, as the `session-family` skill's Step 2 says, and give it one line of the report. No
`Family:` line: nothing to do, and never offer one.

## After a compact or a resume

The fleet's `SessionStart` hook (matcher `compact|resume`) asks for relay first. **It runs in
full even when a request of the owner's is already waiting**; then the report, then the
request. The compact's own summary is a second account, not the record: where it and the
repo disagree, the repo wins. Where no hook runs (other agents), the rule is the same: after
a compact, run relay first.

**After a resume: the short form.** A resumed session keeps its conversation, so relay
checks only what may have moved while it was away: read `Start here`, run Step 5's
`git status -sb` and `git log --oneline -5` (with a `git fetch` where there is a remote), and
compare both with what the conversation last knew. Nothing moved: report it in a line or
two, then handle the waiting request. Anything moved (a commit the conversation did not
make, a rewritten `Start here`, a branch that changed), or the conversation is not intact:
run relay in full.

## Step 1 — Orient from `Start here`

Read the `Start here` block at the top of the status doc and extract,
explicitly:

- **State** — where the project is said to be.
- **Next** — the single stated entry point.
- **Blocked on** — anything waiting on the owner.
- **Don't trust** — what the previous checkpoint itself flagged as assumed.
- **Live** — state outside the repo: where the owner is, how they are working, what was
  mid-flight. It is what a compact used to carry. A status doc written before the line
  existed has none; carry on without it.
- **An open count**, `tries 2/3: <method>` (§AGENTS, *Three strikes*), or a method named as
  dead. The count carries on from there: a new session does not start it again, and the
  report names it with the entry point.
- **The latest commit** named in the newest session-log entry, if any.
- **Anything flagged as the agent's own invention** rather than the owner's
  decision. These are the highest-risk items in the document because they look
  authoritative and are not.

## Step 2 — Read the rest of the snapshot and the newest log entry

The session log is `docs/log.md` (`project-rules.md` §DOCS), which nothing loads
by default; a status doc written before the split still carries it below the
snapshot. Either way, do not read the whole log — it grows long and most of it
is history. Read:

- the snapshot sections — **Things that will save a session** (a quoted block inside
  *Start here* in the template), **Current state**, **Open items**, **Verified this
  checkpoint**, **Assumed, not verified**, **Confidence and gaps**;
- the newest session-log entry, end to end. Skip anything marked
  `**RETIRED**`.

`docs/record/` holds what the briefs used to say. Read it only when a line in
`CLAUDE.md` or an area file is unclear, never as a matter of course.

**The open runs, where the project has `docs/checklists/`** (§CHECKLISTS; the document map
may name another folder, passed as `--dir`):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/checklists.mjs" "<project root>" --open
```

It prints each open run's counts and rows. Take from it the rows whose turn is this
session's, and those whose turn is `YOU`. A run whose goal has shipped with rows still open
is a finding: it was never closed. Read a run's notes file only for a row being worked on. No
script to run (another agent): read the open run file itself.

If the status doc still holds its own session log, or stacks several "still
true" blocks, say so in the report: the next checkpoint splits it.

If the doc has no confidence or assumed sections, say so in the report — it
means the previous checkpoint was shallow and your picture is correspondingly
weaker.

## Step 3 — Read the tail of `decisions.md`

The fleet keeps an append-only `decisions.md` — what was chosen, what was
tried and abandoned, what the owner declined, what was deferred. Read the
**tail**: the most recent entries are the ones a new session is most likely to
violate, because they encode things that changed recently, and the declined
and abandoned entries are what stop you re-proposing a dead end. Where the
file opens with a "declined, never again" index, read that too: it is short,
and it is the list of things not to propose.

## Step 4 — Read `conventions.md`, and any rules the project reads rather than imports

`conventions.md` is not loaded by itself, and it is where a project says how it differs:

- **the profile block** at the top, in a game or a repository without application code, and
  a Python project's shape (package or folder of scripts);
- **the granted exceptions.** A divergence recorded as granted is settled (§SCOPE): never
  raise it as a finding, never "fix" it;
- **the open table**: known backlog, which is not this session's news either;
- **the document map** (*§DOCS Document set — mapped, not duplicated*): where this project
  keeps each document, which is where the steps above and the checkpoint look.

**A project whose *Rules* line ends `· read, not imported`** loads none of its rules files
by itself. Read each file the line declares now, before the report, and the core too where
`CLAUDE.md` does not import it: the rules apply all the same.

## Step 5 — Check git reality

```bash
git status -sb
git log --oneline -5
```

Establish:

- **Is the tree clean?** Uncommitted changes at session start are a signal, not
  noise — find out whether they are the previous agent's unfinished work or the
  user's own edits.
- **Does the commit the handoff names still exist**, and is it an ancestor of
  HEAD? `git merge-base --is-ancestor <sha> HEAD`
- **What landed since?** If commits exist after the handoff's, the handoff
  describes a repo that has moved.
- **Are you on the branch the handoff assumed?**
- **Is work stranded on another branch?** After a `git fetch`, list remote branches with
  commits the production branch lacks (`git branch -r --no-merged origin/<production>`),
  newest first. A cloud session leaves its work on a harness branch (§GIT, *Cloud
  sessions*); one the handoff does not mention goes under *the user's call*, with its last
  commit's subject and date.
- **No upstream?** If `CLAUDE.md`'s *Deploys* line says **local only**, that is the design,
  not a finding — say so in a word. Anywhere else, a missing upstream is worth raising.
- **Is the credential hook live?** If the project has `.githooks/pre-commit`, check
  `git config core.hooksPath` prints `.githooks`. If it does not, this clone commits with no
  credential check — put that under *the user's call*, with the one-line fix
  (`git config core.hooksPath .githooks`). Relay reports; it does not set it, **except in a
  cloud session**, whose fresh clone commits unattended: there it sets it and says so in a
  word.
- **Did anything change what runs unattended?** List the commits since the last
  checkpoint's that touch `.github/workflows/`, `.claude/settings.json`, the hook scripts in
  `.claude/fleet/scripts/` (they run on every shell command and after every compact) or the
  git hooks in `.githooks/`:

  ```bash
  git log --format='%h %ad %an %s' --date=short <checkpoint sha>..HEAD -- .github/workflows .claude/settings.json .claude/fleet/scripts .githooks
  ```

  With no checkpoint commit to start from, use the last ten commits that touch them. Run
  it against the remote's production branch too (`origin/main` or the one the *Deploys*
  line names), after a `git fetch`: a push made with a stolen token lands there, not in the
  clone. **A commit the newest log entry does not explain goes at the top of the report,**
  above everything else, with its author and date. Read its diff; never run it and never
  "fix" it. An unexplained change to a workflow is an incident until the owner says
  otherwise (§SECURITY).

## Step 6 — Read the Trello board, if the project has one

**Only if `CLAUDE.md` has a `Trello board: <url>` line**, bold or not (the template writes
`- **Trello board**: <url>`; `rules/options/trello.md`
§TRELLO); otherwise skip silently. **Read only — relay never writes to the
board.** Corrections are the next checkpoint's job.

`docs/STATUS.md` is the record and the board mirrors it, so look for where the
mirror has drifted:

- a card whose list disagrees with the snapshot (in Doing, but the snapshot
  says done; in Done, but the snapshot has it open);
- an open item linking a card that no longer exists;
- cards in To do or Doing with no matching open item — often the owner adding
  work on the board directly, which is exactly what they will want raised.

If the Trello tools are unavailable, say so and continue.

## Step 7 — Is the project on the latest standard?

**Only if the project has a `project-rules.md`.** Compare its `**Version:**` line with the
master's:

- `project-rules.md` in `${CLAUDE_PLUGIN_ROOT}`, where the `fleet` plugin is installed. In
  the project's own copy of this skill that placeholder stays unsubstituted: skip this line.
  **Never use `.claude/fleet/project-rules.md`** — it is the project's copy from its last
  sync, so it always matches;
- otherwise `~/.agents/fleet/project-rules.md` (other agents);
- otherwise — a cloud session, which does not install plugins — `standards/project-rules.md`
  on `main` of `Tanveerfb/fleet-standards`, through whatever GitHub access the session has.

Behind → it goes under *the user's call* in the report, offering `sync-standards`, unless
`decisions.md` records the owner declining a sync to that master version: then one line
saying so, no offer. **Read only: relay never syncs.** If the plugin's startup check already raised it this session, do
not raise it twice. If no master copy can be reached, say so in one line.

**The declared set, current core or not.** If `CLAUDE.md` has a *Rules* line (§SCOPE), read
it as `scripts/rules-line.mjs` does, so relay and the startup check never disagree:

- every file it declares is in the project's `rules/`, and imported with an `@rules/…` line;
- **two options are never imported**: `rules/options/ai.md`, which `CLAUDE.md` names in a
  line instead, and `rules/options/credit.md`, which the skills read at its step;
- **a declined option, `no-<name>`, is an answer, not a file**: nothing to find or import;
- **a line ending `· read, not imported`** has no imports by the owner's decision: check
  only that each declared file exists;
- every `@rules/…` import is on the line.

A real mismatch goes under *the user's call*, offering `sync-standards`. The startup check
reports the same; do not raise it twice.

**A studio that appeared since the project was asked.** Also read the owner's
`~/.claude/CLAUDE.md` for a `Studio credit:` line (§CREDIT; a cloud session has no such file,
so skip this there). If one exists and the project's `CLAUDE.md` has no answer to it — no
`Studio credit:` line, or one that says "no studio configured" or "not asked" — say so in the
report and offer the two §CREDIT questions, through `sync-standards`' *Adding an option*,
which works on a project already current. **Relay itself never adds a credit.**

## Step 8 — Report, then STOP

Report, in this order and briefly:

1. **Where things stand** — 2–4 lines, in your own words, not a quote of the
   handoff.
2. **The entry point**, and whether it is still valid — with what a session must read
   before starting it, found now and named, not left for later:
   - **its spec**, if `docs/specs/` has one (§SPECS): the status line, and any open
     question. A spec marked `built` is not pending work; an open question is the owner's
     to answer before anything is built on it;
   - **its area `CLAUDE.md`** (§SCALE): an area file loads only when a file in its folder is
     read, so name the one for this work;
   - **the map**, `docs/architecture.md`, where the project keeps one;
   - **its row**, where the work is on an open run: the counts in a line ("1.0: 14 left, 3
     yours, 5 built and not seen") and the ids that are this session's to do, never the
     whole list.
3. **The staleness list** — every claim that no longer holds, with what it said
   and what is actually true, including where the Trello board disagrees with
   `STATUS.md`. Empty is a fine and good answer; say so plainly.
4. **What is the user's call** — anything flagged as the previous agent's
   invention, any open question the previous session raised, a rules copy that is
   behind the master, a studio credit not yet asked about (Step 7), and the open runs' `YOU`
   rows by id, the ones that hold other work first. **On a client project** (`Options:
   client`), each page still waiting for the owner's keep, change or revert, and each open
   `client-review` row: nothing goes to the client before those.

**Then stop and wait.** Do not start the entry point. After a compact or a resume with a
request of the owner's already waiting, the report comes first and the request is handled
straight after it: that request is the go-ahead.

**With nobody to answer** (a scheduled run, an Action; §ASK), the task the run was started
for is the go-ahead, and it is still handled after the report. Whatever the report puts
under *the user's call* is written into *Start here*'s **Blocked on**, with a recommendation
each, where the session may write; nothing there is decided for the owner. **An unexplained
change to what runs unattended still stops the run** (§SECURITY): write it up and do
nothing else.

This is the deliberate design: a stale handoff usually means someone else worked
in the repo, and the user needs to know that before an agent acts on it. Ask for
the go-ahead. If the handoff turned out to be perfectly accurate and the entry
point is unambiguous, say so and ask once — that is a one-line confirmation, not
a ceremony.

## MAX protocol

Runs only for `relay MAX`. Standard mode reads and sanity-checks. MAX
**verifies**, and verification is the dial — not length.

**R1. Falsify every concrete claim, don't confirm it.** Take each specific
assertion from `Start here` and the newest session-log entry — file paths, symbol
names, config keys, version numbers, counts, "X is done", "Y works" — and check
it against the repo *now*. Read the file. Grep the symbol. Print the constant.
A claim you are confident about is exactly the one that has quietly rotted.

**R2. Establish today's baseline by running it.** Run whatever the project
actually uses — tests, typecheck, lint, build — and record the real output.
**Last session's green is not evidence today.** If someone edited code between
sessions, this is where you find out, at the start where it is cheap, rather
than at the end where it looks like you broke it. If verification cannot run,
record why; that is itself a finding.

**R3. Diff the world against the handoff.** `git log` and `git diff` from the
newest log entry's commit to HEAD. Anything in that range is change the handoff
does not know about. Read it. Uncommitted changes get the same treatment, and
you must determine **who wrote them** — the previous agent's unfinished work and
the user's hand-edit call for opposite responses.

**R4. Check the entry point is actually unmet.** If the next step is "write file
X", check whether X exists. If it is "fix bug Y", check whether Y still
reproduces. Doing completed work again is the most expensive way this skill can
fail.

**R5. Separate verified from assumed in the report.** Anything you checked says
so. Anything you are carrying forward on the previous session's word says *that*.
Never let the two sit in the same voice — inheriting someone else's unverified
claim in a confident tone is how a wrong fact survives three sessions.

**R6. Name what you could not verify.** Visual output, runtime behaviour,
anything needing a browser or a human — list it explicitly as unverifiable
rather than silently skipping it.

## Common mistakes

*Only the traps the steps above do not already name.*

- **Summarising the handoff back at the user.** They can read it. Relay earns
  its keep with the parts the handoff *can't* contain: whether it is still true.
- **Trusting the status doc because it is detailed.** Detail and accuracy are
  unrelated. The most dangerous line in any status doc is a confident
  present-tense claim about something that works.
- **Skipping R2 because "nothing changed since last time".** You cannot know
  that until you have run it, and that is the entire point.
- **Reporting an empty staleness list as an absence.** Say "I checked N claims
  and all held" — that is a positive result and tells the user how much to trust
  what follows.
- **Treating MAX as more words.** A shorter report where every claim was checked
  beats a longer one padded with restated context.
