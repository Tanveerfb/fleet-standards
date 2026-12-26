# fleet-standards — status

*The `checkpoint` skill's format (`standards/templates/STATUS.template.md`): this file is the
snapshot, rewritten in place: what is true now, never a stack. **History lives in
[`docs/log.md`](./log.md)**, which nothing loads by default.*

---

## Start here

**State:** **v4.2.0 · Satluj is released to `main`** by the 2026-12-26 checkpoint's `git CPR max`,
as a merge pull request from the working branch `claude/new-project-mockup-zp2h2z` (local branch
`v4.0.0`, its name from an earlier release): #57, merged as `a533f7f`, CI green on `main`, issues
#46 to #56 closed. This line came in the checkpoint's follow-up commit, so it is on the working
branch, not yet on `main`.
**Next:** nothing is in flight. The four repositories that tested it (`toll-kits`, `godot-toll`, the
Tinker Together site and its admin) hold copies from before the last fixes: a second sync after the
plugin updates brings them. The update check tells every project by itself.
**Blocked on:** nothing.
**Don't trust:** the client rules (§CLIENT, `client-review`, the *Untouched* list) have passed evals
and never run on a client's project. `checklist` has run only on this repository's own release, and
`skill-audit` on no project. The fixes made after each pilot have tests or fixtures, not a second
run there, but for the layout script's first round.
**Live:** the owner follows over Remote Control as well as on the PC, answers choices in a line, and
keeps one session going: checkpoint, compact, continue. They asked that a better option, where one
is seen, be put to them with the question tool. Another local session can be messaged when they say
so; where its permission mode differs the message is held and expires, so give them the text to
paste, which carries their own go-ahead besides.

> **Things that will save a session:**
> - **Update the installed `fleet` plugin after a release**
>   (`claude plugin marketplace update tanveerfb`, then `/reload-plugins`): the marketplace's
>   auto-update is off on this PC. This repository has no `CLAUDE.md` of its own.
> - **Turn the credential hook on in each clone, and check it**: `git config core.hooksPath` must
>   print `standards/templates`. It was off here for most of 2026-12-26 and nothing said so.
> - **`git add` before `node tests/run.mjs`:** the tests read tracked files only, so a new file's
>   fault passes until it is committed. Then commit only if they pass.
> - Files change through the editor tools, never the shell (§AGENTS), this repo included. A commit
>   message heredoc is fine, and so is a command's own output sent to a file.
> - **Git Bash here gives Node `/e/...` paths that resolve wrongly, `cd` into a temp folder breaks
>   fnm, and a leading `/` in an argument becomes a Windows path** (`claude -p "/skill"` needs
>   `MSYS_NO_PATHCONV=1`). Run `node` from the repository root with `E:/...` or `C:/...` paths.
> - `claude plugin validate .` and `claude plugin validate standards` pass with one expected
>   warning each. After a push, wait for CI on the run whose head is the pushed commit.
> - **Evals:** all twenty-five cost $6.89 at `-j 4` in six minutes, with their no-plugin arm;
>   `--ablation none` halves a rerun. On the owner's go, with `--max-cost-usd`. **Edit nothing under
>   `standards/` while they run**, nor while another session syncs from this folder: fix in a
>   `git worktree`.
> - **The terminal's Claude login expires**, and evals need it: the owner signs in.
> - **A release rebuilds the banner** (`docs/assets/make-banner.mjs`); fonts and tool are downloaded
>   to a scratch folder on the owner's yes. Rebuilding the last version first proves the fonts match.
> - This repository is public and most of the owner's projects are private: name none here that is
>   not already named, and never a client.

---

## What this project is

The fleet standard: a core rules file (`standards/project-rules.md`) every repository loads, and
the files under `standards/rules/` a project loads by its kind and options; the `fleet` Claude Code
plugin that carries them with thirteen skills, templates, an update check and hooks; and an
installer for other agents. Changes arrive as `[proposal]` issues from projects, usually raised by
`propose-standard`, and ship as versioned, named releases recorded in `standards/CHANGELOG.md` (v4
Satluj, then Beas, Ravi, Chenab, Jhelum; a minor release carries its major's name). Why choices were
made, with the alternatives, is in [`decisions.md`](../decisions.md).

---

## Current state

**v4.2.0 · Satluj**, released 2026-12-26 (`docs/specs/v4.2.md` and its two companions; v4.1.0 was
2026-11-27). What each kind loads, measured at this checkpoint (bytes): core 39,836; web project
74,581; Node tool 54,518; Python tool 50,225; game 56,436; non-application 42,812, or 50,927 with a
visual surface. Options: client 3,027, family 2,589. Largest skills: `checkpoint` 49,297,
`sync-standards` 44,321, `relay` 20,586, `new-project` 18,891.

- **Rules:** a core and seven kind files; options Firebase, SQLite, Trello and client (imported), AI
  and the credit (read on demand), and a family of sessions (only when the owner asks).
- **Skills (thirteen):** `checkpoint`, `relay`, `new-project`, `design-motif`, `ai-setup`,
  `sync-standards` (checks a to r), `propose-standard`, `machine-inventory`, `session-family`,
  `checklist`, `skill-audit`, `layout-pass`, `client-review`.
- **Hooks:** the update check, relay after a compact or a resume, the shell-write guard, the
  subagent guard, the use log.
- **Scripts:** the copier (`--hooks-only`, `--without`, `--subagent-default`, `--credential-hook`,
  `--remove-stale`), the skill index, the checklist checker, two that run inside a page
  (`layout-pass.js`, `page-words.js`), the installer, the fleet report, the *Rules* line's reader.
- **Templates:** the project documents, checklists, the credential hook, `.gitattributes`, and two
  CI workflows.
- **Tests:** 442 checks, run in parts side by side. **Evals:** twenty-five cases.
- **This repository's own release checklist:** `docs/checklists/release/`.

---

## Security

A stolen GitHub token pushed a secret-stealing workflow to `main` three times on 11–12
November 2026. `.github/workflows/` holds only `checks.yml`, the repository's own workflow.
No Actions secrets are set. The owner's incident record is in Drive.

**`main` is protected by a ruleset** ("Main", the owner's, read back 2026-12-26: deletion
and force pushes refused; pull requests are not required).

**The owner was told, and it is theirs to act on:** a file named `comfy_api_key.txt` sits in
plain text in `E:\Installed`. It was not opened.

---

## Open items

1. **The client rules have never run on a real client project.** The owner skipped that pilot on
   2026-12-26: holidays, no client project active. The next one that starts work is the proof: sync
   it, then `client-review` before anything goes out.
2. **Sync the four pilot repositories again** once the plugin is updated, for the later fixes.
3. **Two projects the update check told about 4.1.0 had not synced** (one on 4.0.0, one on 3.8.0);
   the check's own record on the owner's PC names them.
4. **relay's credential-hook check is wrong on a husky project**, and in a cloud session would
   switch husky off (finding G6 of v4.1.0, not picked; `docs/specs/v4.1.md`).
5. **This repository's own `checks.yml` pins `checkout` and `setup-node` at v4.4.0**; the
   templates are on v7. A workflow edit, so the owner's yes.
6. **GitHub's private vulnerability reporting is off** (checked 2026-12-26), so `SECURITY.md`
   names the owner as the channel.
7. **`ai-setup`, `machine-inventory` and `session-family` have no eval case.**
8. **Headless Chrome under 500px wide** was named as a trap in issue #53 and never tried here, so it
   is in neither the rule nor the skill.

---

## Confidence and gaps

**Verified at this checkpoint (2026-12-26):**
- `node tests/run.mjs`: all 442 checks pass, among them the version agreement (rules 4.2.0,
  changelog 4.2.0 dated 2026-12-26, README the same). Both plugin validations pass, one warning each.
- **All twenty-five evals, with the plugin: 1.00.** Twenty-three on the first run. The other two
  asked an unclear question; each passed three runs of three once it was put clearly, its pass
  conditions unchanged. $8.38 in all, of the owner's $10.
- Three real pilots over four repositories, each by the project's own session on the owner's
  answers: thirty-six faults, listed in `docs/audits/2026-12-26-pilot-4.2.md`.
- The default subagent model: in the terminal by experiment, and in a live desktop session in
  `godot-toll`. The guard and the use log: live in three projects.
- `layout-pass.js`: four fixture pages in the built-in browser with the pane hidden, and two sweeps
  of 38 real routes; its last fix on the fixtures only.
- The banner renders with `v4.2.0` and ਸਤਲੁਜ intact (seen in the browser); the same tool rebuilt the
  v4.1.0 one byte for byte.
- Sizes by `wc -c` on the committed files; the README's paths and counts against the repository.

**Assumed, not verified:**
- That `new-project`, the gates templates and `session-family` work as written: never run for real.
- That a cloud session and another agent (Codex, Gemini) handle the new skills and hooks.

**First thing to check coming back cold:** `git log origin/main -3` and `main`'s version line
(4.2.0), and that issues #46 to #56 closed.

---

*The session log is [`docs/log.md`](./log.md), newest first. The latest entry there names
this checkpoint's commits.*
