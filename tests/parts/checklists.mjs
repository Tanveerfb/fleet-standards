// The checklist script (standards/scripts/checklists.mjs).
// Alone: node tests/parts/checklists.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { S, check, finish, project, read, run, section } from "../lib.mjs";

const script = join(S, "scripts", "checklists.mjs");
const go = (dir, ...a) => run("node", [script, dir, ...a]);
const HEAD = "# Update\n\n**Open** since 25 Dec 2026 · closes when 1.0 is released · next: 1.1.md\n**Kept by:** kits\n<!-- summary: written by the script -->\n<!-- /summary -->\n\n";
const BOARD = "# Checklists\n\n**Turns:** YOU, kits, game\n\n<!-- open-runs: written by the script -->\n<!-- /open-runs -->\n\n<!-- closed-runs: written by the script -->\n<!-- /closed-runs -->\n";
const GOOD = `${HEAD}## Left to do
### Fights
- [ ] Boss gimmicks shown on screen ([proposal](../../proposals/a-very-long-path-that-does-not-count-towards-the-limit-at-all-because-nobody-reads-it-on-screen-2026-12-21-chapter-20.md)) · game · 1.0-14
- [ ] Pick Iron's look · YOU · 1.0-15

## Built, you haven't seen it
- [ ] A stun ends a stance in every fight · 1.0-09

## Held
- [ ] Event shop · waits on the events page · 1.0-21

## Done
- [x] Taunt with a running light · 25 Dec · 1.0-03
- [x] A tidy of the bench (quiet) · 2026-12-24 · 1.0-04

## Moved or dropped
- Aura drawn live · moved 26 Dec to 1.1 · 1.0-07
- A second bench · dropped 26 Dec: nobody used the first · 1.0-08
`;
const NEXT = `${HEAD}## Left to do\n- [ ] Aura drawn live · kits · 1.0-07\n- [ ] A new place · YOU · 1.1-1\n`;
const make = (name, files) => project(name, { "docs/checklists/README.md": BOARD, ...Object.fromEntries(Object.entries(files).map(([f, t]) => [`docs/checklists/update/${f}`, t])) });

section("Checklists (standards/scripts/checklists.mjs)");
{
  const dir = make("lists", { "1.0.md": GOOD, "1.1.md": NEXT, "_template.md": "# T\n- [ ] x · {run}-1\n", "1.0-notes.md": "# Notes\n", "old.md": "# An older list\n- [ ] something\n" });
  const file = (f) => readFileSync(join(dir, "docs/checklists", f), "utf8");
  const clean = go(dir, "--check");
  check("a good run has no fault; a template and a notes file are not runs", clean.status === 0 && clean.stdout.includes("2 run(s), no fault"), clean.stdout);
  check("a list from before the shape is named and left alone", clean.stdout.includes("old.md is not in the §CHECKLISTS shape: left alone"));

  go(dir, "--summary");
  check("the summary line is written between its markers, and nothing else changes", file("update/1.0.md") === GOOD.replace("the script -->\n<!-- /summary", "the script -->\nLeft 2 · yours 1 · built, not seen 1 · held 1 · done 2\n<!-- /summary"), file("update/1.0.md").slice(0, 400));
  check("the board lists the open runs", file("README.md").includes("| [update/1.0](update/1.0.md) | 25 Dec 2026 | 1.0 is released | 2 | 1 | 1 | 1 |"), file("README.md"));
  const settled = file("README.md");
  check("a second run writes nothing", go(dir, "--summary").stdout === "" && file("README.md") === settled);

  const open = go(dir, "--open").stdout;
  check("--open prints what is left, built and held, not what is done", open.includes("left: Pick Iron's look · YOU · 1.0-15") && open.includes("held: Event shop") && !open.includes("Taunt"));
  const mine = go(dir, "--open", "--turn", "you").stdout;
  check("--turn prints that turn's rows alone", mine.includes("1.0-15") && mine.includes("1.1-1") && !mine.includes("1.0-14"));
  check("--next: after the highest of the run's own ids", go(dir, "--next", "1.0").stdout.trim() === "1.0-22" && go(dir, "--next", "1.1").stdout.trim() === "1.1-2", go(dir, "--next", "1.1").stdout);
  check("--close lists what still needs an answer, exit 1", go(dir, "--close", "1.0").status === 1 && go(dir, "--close", "1.0").stdout.includes("4 row(s)"));
  check("an unknown run: exit 2, and the runs there are", go(dir, "--close", "9.9").status === 2 && go(dir, "--close", "9.9").stderr.includes("1.0, 1.1"));

  writeFileSync(join(dir, "notes.md"), "- Taunt <!-- 1.0-03 -->\n- Stuns <!-- 1.0-09 -->\n");
  const compared = go(dir, "--compare", "1.0", "notes.md");
  check("--compare: a row in the notes that is not done", compared.status === 1 && compared.stdout.includes("in the notes, not done: A stun ends a stance in every fight · 1.0-09") && !compared.stdout.includes("not in the notes"), compared.stdout);
  writeFileSync(join(dir, "notes.md"), "- Taunt <!-- 1.0-03 -->\n");
  check("a quiet row is not missed in the notes", go(dir, "--compare", "1.0", "notes.md").status === 0);
  writeFileSync(join(dir, "notes.md"), "- Taunt\n");
  check("notes with no ids: the list to read beside them", go(dir, "--compare", "1.0", "notes.md").stdout.includes("names no row by id"));

  // Each fault, one at a time.
  const faults = {
    "a tick outside Done": ["## Built, you haven't seen it\n- [ ] A stun", "## Built, you haven't seen it\n- [x] A stun", "ticked, but not under Done"],
    "an unticked row under Done": ["- [x] Taunt", "- [ ] Taunt", "under Done and not ticked"],
    "no id": [" · YOU · 1.0-15", " · YOU", "no id at the end"],
    "an id used twice": ["1.0-15", "1.0-14", "the id is used twice"],
    "a row over the limit": ["Pick Iron's look", "Pick Iron's look ".repeat(12).trim(), "over 160"],
    "a second line": ["1.0-15\n", "1.0-15\n  and more about it\n", "a row is one line"],
    "a row inside a row": ["1.0-15\n", "1.0-15\n  - [ ] and this · 1.0-16\n", "a row inside a row"],
    "a heading that is no state": ["## Held", "## Later", '"Later" is not one of the headings'],
    "no turn, where the board declares several": [" · YOU · 1.0-15", " · 1.0-15", "whose turn? (YOU, kits, game)"],
    "held on nothing": [" · waits on the events page", "", "does not say on what"],
    "done with no date": [" · 25 Dec · 1.0-03", " · 1.0-03", "done with no date"],
    "moved to a run that lacks the row": ["to 1.1 · 1.0-07", "to 1.1 · 1.0-77", "which has no row with that id"],
    "moved to no run": ["moved 26 Dec to 1.1", "moved 26 Dec to 3.0", "which is not a run here"],
    "dropped with no reason": ["dropped 26 Dec: nobody used the first", "dropped 26 Dec", "dropped with no reason"],
    "a third failed try": [" · game · 1.0-14", " · game · tries 3/3: a filter · 1.0-14", "it is dead"],
    "an open row in a closed run": ["**Open** since", "**Closed**", "still open in a closed run"],
  };
  let n = 0;
  for (const [label, [from, to, want]] of Object.entries(faults)) {
    if (!GOOD.includes(from)) check(`${label}: the test's own text is there`, false, from);
    const r = go(make(`fault-${n++}`, { "1.0.md": GOOD.replace(from, to), "1.1.md": NEXT }), "--check");
    check(`--check finds: ${label}`, r.status === 1 && r.stdout.includes(want), r.stdout);
  }

  const solo = make("solo", { "a.md": `${HEAD}## Left to do\n- [ ] One thing · a-1\n` });
  writeFileSync(join(solo, "docs/checklists/README.md"), BOARD.replace("YOU, kits, game", "YOU, agent"));
  check("one session: a row needs no turn", go(solo, "--check").status === 0, go(solo, "--check").stdout);
  const elsewhere = project("elsewhere", { "docs/updates/README.md": BOARD, "docs/updates/v1.md": `${HEAD}## Done\n- [x] One · 1 Jan · v1-1\n` });
  check("--dir reads another folder, runs beside the board", go(elsewhere, "--check", "--dir", "docs/updates").stdout.includes("1 run(s), no fault") && go(elsewhere, "--check").stdout.includes("No checklists."));
  check("a run with every row settled is said to be ready to close", go(elsewhere, "--open", "--dir", "docs/updates").stdout.includes("ready to close"));
  check("no command: usage, exit 2", go(dir).status === 2);
}

section("Checklist templates (standards/templates/checklists/)");
{
  // A run made from the templates as they are passes the script's own check.
  const fill = (t) => t.replace(/<!--/g, "\u0001").replace(/-->/g, "\u0002").replace(/<run>/g, "1.0").replace(/<date>/g, "1 Jan 2027").replace(/<turn>/g, "YOU").replace(/<[^>]+>/g, "x").replace(/\u0001/g, "<!--").replace(/\u0002/g, "-->");
  const dir = project("from-templates", {
    "docs/checklists/README.md": fill(read("standards/templates/checklists/README.template.md")),
    "docs/checklists/release/1.0.md": fill(read("standards/templates/checklists/run.template.md")),
  });
  const r = go(dir, "--check");
  check("a run filled in from run.template.md passes --check", r.status === 0 && r.stdout.includes("1 run(s)"), r.stdout + r.stderr);
  const w = go(dir, "--summary");
  check("and both templates have the markers the script writes between", !w.stdout.includes("no marker") && readFileSync(join(dir, "docs/checklists/README.md"), "utf8").includes("[release/1.0](release/1.0.md)"), w.stdout);
}

finish();
