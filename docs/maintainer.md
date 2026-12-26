# Maintaining fleet-standards

Notes for the maintainer. Users of the standard need only the [README](../README.md).

## The rule that keeps this repo worth having

A file under `standards/` is the master; a copy in a project is a copy, and copies go stale.
**Improve a file here, bump the rules version, then let projects sync.** Never fix a copy in
place in one project and leave this one behind — that is how the fleet once ran three
versions of the same rules file at once.

## Releasing a change

**A release is a run of [`docs/checklists/release/`](checklists/release/_template.md)**
(§CHECKLISTS): the order and the checks are there, one file per version. This section is the
detail behind its rows.

- **The rules set** is `project-rules.md`, every file in `standards/rules/` and every file
  in `standards/rules/options/`. They share one version, the `**Version:**` line in the
  core's header. A change to any of them bumps it: patch for wording, minor for an addition
  or loosening, major for a removal or anything that breaks section references. Add a
  `CHANGELOG.md` entry saying *why*. Never rename or renumber a section anchor as a side
  effect. A section that moves to another file keeps its name, so a reference by name still
  holds. The entry ends with **What a project must change**: each thing a project already
  on the standard has to do to move up, naming the `sync-standards` Step 4 check that does it.
  The checks run from a to r. A change no existing check covers gets a new check in the same
  release, with the next letter, so the sync's upgrade report finds it in every project
  behind.
- **The changelog heading** is `## x.y.z · Name — yyyy-mm-dd`. The name is the major
  version's river, and every minor and patch release of that major carries it (`4.1.0 ·
  Satluj`; the owner, 2026-11-27). The rivers are the five of Punjab: v4 Satluj, v5 Beas, v6 Ravi, v7 Chenab,
  v8 Jhelum. A new series starts after v8 (`decisions.md`, 2026-11-18). The name stays on the
  surface: the README, the changelog heading and the release notes. Rules and skills stay
  plain. While a release is being built, its entry reads `— unreleased` in place of the
  date, and `tests/run.mjs` holds its version checks. The release dates it.
- **A new file in `rules/`**, a project kind or an option. Add it to §SCOPE's tables. Add
  its import line to `standards/templates/CLAUDE.template.md`, or to the comment there for
  an option (the tests check that every import exists). Teach `new-project` and
  `sync-standards` to ask for it where they name the kinds and options, and give
  `sync-standards` a Step 4 check if projects already on the standard need it. The installer
  and the project copies need nothing: `REFERENCE` in `standards/scripts/standard.mjs` lists
  the `rules` folder whole.
- **The README's version** is in four places, all set at the release: the banner
  (`docs/assets/satluj-banner.svg` carries the exact version as outlined text, so it is
  rebuilt each time: `docs/assets/make-banner.mjs` says how, and its fonts and tool are
  downloaded to a scratch folder on the owner's yes), the banner's `alt`, the standard badge,
  and the *Versions* line, which the tests compare with the changelog.
- **The CI templates** (`templates/gates.yml`, `gates-python.yml`) pin every action by
  commit. At each release, look up the current release of each action (`gh api
  repos/<owner>/<action>/releases`), take the newest that is at least two weeks old, and
  pin its commit (`gh api repos/<owner>/<action>/commits/<tag>`); the tests check the pins
  are commits, not that they are current. The first template shipped a major behind what
  the fleet's own projects already ran.
- **Skills, templates** — no version bump. The plugin has no `version` field on purpose, so
  every commit to `main` is an update for anyone with auto-update on.
- **`motifs.md`** — adding or changing a family or variant needs no rules version bump, but
  gets a line in `CHANGELOG.md` and the counts in the README and in `motifs.md` kept true. A
  new family also gets a tile in `standards/motif-gallery.html`, in its group and in the
  catalogue's order, with a light and a dark style. The tests check all of it.
- **Adding a skill** — a folder under `standards/skills/` is picked up by the plugin and by
  `install-skills.mjs` automatically. Also: the skills table in the README, the skill list in
  both plugin descriptions (`.claude-plugin/marketplace.json`,
  `standards/.claude-plugin/plugin.json`), and, if the skill reads a new file from the
  standard, that file in `REFERENCE` in `standards/scripts/standard.mjs`. Decide whether
  projects get a copy: `copy-skills-to-project.mjs` copies every skill except those in its
  `SKIP_SKILLS` list (today `new-project`, `machine-inventory` and `session-family`, which a
  cloud session has no use for). **A skill that belongs to a rules file or an option**
  (`layout-pass` to `web`, `client-review` to `client`) goes in its `NEEDS`, with the scripts it
  runs, and is copied only where the project's *Rules* line declares that file. A script every
  project's skills run goes in `PROJECT_SCRIPTS`. Add the name to `FLEET_NAMES` in
  `skill-index.mjs` (a test compares it). Keep the description within the budget under *Checks*.
- **The update check** — `standards/hooks/hooks.json` runs
  `standards/scripts/check-rules-version.mjs` on every `SessionStart`: always on `startup`,
  and at most once a day per project on `compact|resume` (the owner keeps sessions alive,
  so a startup-only check never ran for them). It prints when the project's rules are
  behind the plugin's copy, **or behind what is released on `main`**, which it asks GitHub
  for once a day (`raw.githubusercontent.com`, the core's version line; the answer and the
  time are kept in `${CLAUDE_PLUGIN_DATA}/update-check.json`). The plugin does not update
  itself unless the marketplace's auto-update is on, so before this a release reached no
  one. The owner's declines live in `${CLAUDE_PLUGIN_DATA}/sync-declined.json`, keyed by
  project path. It must stay silent on every error, offline, and with `FLEET_MASTER_URL=off`,
  and never block a session. Test it by pointing `CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`
  and `CLAUDE_PLUGIN_DATA` at a scratch folder, and `FLEET_MASTER_URL` at a local file.
  Claude Code only: cloud sessions and other agents rely on `relay` Step 7 instead.
- **The shell-write hook** — `standards/hooks/hooks.json` also runs
  `standards/scripts/block-shell-writes.mjs` before every Bash command (§AGENTS). It exits 2
  to refuse, with the reason on stderr, and 0 on anything it cannot read — it must fail open.
  It ignores heredoc bodies and quoted text, so a refusal never depends on a commit message's
  wording. `tests/run.mjs` holds the blocked and allowed cases; add one for every false
  positive or miss found in a project. This repository registers it for itself in
  `.claude/settings.json`.
- **The relay-after-compact hook** — `standards/hooks/hooks.json` runs
  `standards/scripts/after-compact.mjs` on `SessionStart` with the matcher `compact|resume`.
  It tells the new session to run relay in full before any waiting request. Silent on any
  other source, in a project with neither `docs/STATUS.md` nor `project-rules.md`, and on
  every error. The plugin's copy also stays silent when the project's
  `.claude/settings.json` registers the project's own copy, so the instruction arrives once.
- **The subagent guard and the default model** — `subagent-model.mjs` runs before every Agent
  call and reads the `Subagent models:` line in the project's `conventions.md`. No line, no
  opinion. The copier writes the same line's default into the project's `.claude/settings.json`
  as `CLAUDE_CODE_SUBAGENT_MODEL`, which is what catches a call that names nothing. **No model
  is named in the standard's files.** What was proved, and how, is in `docs/specs/v4.2.md`;
  prove it again when Claude Code changes how a subagent's model is chosen.
- **The use log** — `use-log.mjs` is registered four times, told apart by the event. It writes
  only where the project's `.gitignore` lists `.claude/usage.log`, and the plugin's copy is
  silent where the project registers its own, so a use counts once. `hook-lib.mjs` holds what the
  two hooks share and is copied beside them. A new kind of entry is a new `kind` in the log's
  second column: `skill-index.mjs` ignores kinds it does not know.
- **The page scripts** — `layout-pass.js` and `page-words.js` run inside a page, so Node can only
  check that they parse. After changing either, try it by hand: serve this repository
  (`python -m http.server`), open `tests/fixtures/layout/clean.html` in the built-in browser,
  load the script with a `<script>` tag, and sweep the four fixtures. `faults.html` holds one of
  each fault and must give eleven findings; `faults-article.html` two; `clean.html` none;
  `streamed.html` one, in the content that arrives after `load`. A false finding on a real site
  gets its shape added to `clean.html` before it is fixed. **A new check is tried on the page it
  was written for, with the fault put back:** two checks passed on simple shapes made here and
  missed both faults on the site they came from. **Test with the browser pane
  hidden too**: it then paints about once a second, which is how an owner on a phone has it.
- **Skill copies** — `standards/scripts/copy-skills-to-project.mjs` copies the skills into a
  project for cloud sessions, rewriting `${CLAUDE_PLUGIN_ROOT}/` to `.claude/fleet/`. Keep
  every reference to a standard file in a skill in that `${CLAUDE_PLUGIN_ROOT}/<file>` form
  so the rewrite catches it. A bare `${CLAUDE_PLUGIN_ROOT}` with no slash is left alone; the
  skills use it to tell a plugin session from a project copy. It also copies the hooks in its
  `HOOKS` list and merges their registration into the project's
  `.claude/settings.json`, leaving every other setting as it was and an unreadable file
  untouched. A file a project's agent must read (`process-x.md`) goes in `REFERENCE` in
  `standards/scripts/standard.mjs`, which this script and `install-skills.mjs` both read.
- Run `claude plugin validate .` before pushing. Its one expected warning is the missing
  `version`. **Also run `claude plugin validate standards`**: only that form parses each
  skill's frontmatter, and a skill whose frontmatter fails to parse loads with no name or
  description and never appears in a session (`checkpoint` and `relay`, until v4.0.0: a
  colon followed by a space in the description). Claude Code 2.1.322 reads a colon now, but an
  unquoted ` #` still cuts the description off there, and other agents may refuse both: the
  fleet's own skills hold neither (`skill-shape.mjs`, `strict`). Its one expected warning is the
  missing icon.

## What "release" means here

This repository is multi-branch (`project-rules.md` §GIT): work happens on a working branch,
and `main` is production — every commit to it reaches everyone with auto-update on. **A
release (`git CPR`) is a pull request from the working branch into `main`, merged with a
merge commit once CI is green.** The rules version, the changelog heading and the README's
*Current* line already agree (`tests/run.mjs` checks it). After the merge, update the
private drift survey (`fleet-drift.md` in the owner's plans repository).

## Checks

- **`node tests/run.mjs`** — manifests parse; skill names match their folders and
  descriptions stay within 800 characters, a margin under the 1,024 at which Codex skips a
  skill silently; the version agrees in the rules file, the changelog and the README; relative links resolve
  and HTML comments close; the credential hook passes every tracked file and blocks ten
  fake key shapes; every script behaves in every case. **CI runs it on every push and pull
  request** (`.github/workflows/checks.yml`), with `claude plugin validate .`. It runs in parts,
  side by side, about eight seconds: put new tests in a file of their own in `tests/parts/`,
  which it picks up, and share helpers through `tests/lib.mjs`. **It reads tracked files, so
  `git add` a new one before trusting a green run.**
- **Behaviour evals** — `standards/evals/`, twenty-five cases on the riskiest behaviour
  (relay's trigger, the git step and `cpr` per *Deploys* value, skill proposals, the pause,
  the log split, the document map, relay reading the *Rules* line, `sync-standards` asking
  first, `propose-standard` filing an issue, the motif's *Show me*, a new game project, a tick
  meaning seen, an audit asking first, a client's preview held, a layout fault sorted). They
  cost model usage, so they are run by hand before releasing a change to a skill or to §GIT;
  the README there has the command. A failing case is a skill that reads ambiguously or a
  case asking the wrong question — never loosen a grader to get green. **A change to what a
  skill does updates the case that grades it in the same commit:** `sync-asks-first` failed
  at the v4.0.0 release because two picks had changed the sync and its grader still
  described the old behaviour.
- **This repo runs its own credential hook.** In each clone, once:
  `git config core.hooksPath standards/templates`.
- **Status and decisions.** `docs/STATUS.md` is where the work is; `decisions.md` at the root
  records why, with the alternatives turned down. `relay` and `checkpoint` read and write
  them here as in any project.

## Fleet-wide drift report

```
node standards/scripts/sync-rules.mjs [projectsDir]
```

Lists the rules version in every project folder under `projectsDir` (default
`$PROJECTS_DIR`, then `E:\Projects`). It reads only: bringing a project up to date is
`sync-standards`' job, run inside that project, which translates references, writes the
imports and the skill copies, and asks first. (The `--apply` that copied files without any of
that was dropped in v4.)

## Known drift

The survey of which of the maintainer's projects run which rules version is kept privately,
with the project plans. The lessons from it apply to anyone running the standard across
several projects:

- **v3 references sections by name (`§GIT`), not number.** Every v2.x copy uses numbers, and
  v2.0.0 numbers differ again from v2.2.0+. Translate with the map in
  `standards/CHANGELOG.md` when a project is next audited.
- **Newer is not automatically a superset.** v2.1.0 dropped a Firebase section and a package
  manager section that v2.0.0 had. Before copying the rules over an older copy, check what
  the newer version *dropped*, not just what it added.
- **The drift detector** is each project's `conventions.md`, whose first line names the
  version it was audited against. Versions differ ⇒ the audit is stale, visible at a glance.
