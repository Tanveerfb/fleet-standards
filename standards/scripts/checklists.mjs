#!/usr/bin/env node
// Checks and sums up a project's checklists (project-rules.md §CHECKLISTS). It reads, and
// writes only between its own markers: rows are changed with the editor tools (§AGENTS).
//
//   node checklists.mjs <projectDir> --check              the faults; exit 1 if there are any
//   node checklists.mjs <projectDir> --summary            rewrites each run's summary line and
//                                                         the board's tables
//   node checklists.mjs <projectDir> --open [--turn <who>]   the open rows, for relay
//   node checklists.mjs <projectDir> --next <run>         the next free id in a run
//   node checklists.mjs <projectDir> --close <run>        rows that still need an answer; exit 1
//   node checklists.mjs <projectDir> --compare <run> <notes file>   done rows the release notes
//                                                         lack, and ids in them that are not done
//   --dir <path>   where the runs are, if the project's document map names another place than
//                  docs/checklists. May be given more than once.
//
// A run file is one that opens with a **Open** or **Closed** line. Anything else in the folder
// (a list from before §CHECKLISTS) is named and left alone: a run in use is never reshaped.
//
// A row:  - [ ] What it is, in a few words · turn, reason or date · 1.0-14
// Its `##` heading is its state; `###` headings under one group it by topic, freely.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const LIMIT = 160; // characters of a row, link addresses not counted
const STATES = [
  ["left", /^left\b/i, "Left to do"],
  ["built", /^built\b/i, "Built, you haven't seen it"],
  ["held", /^held\b/i, "Held"],
  ["done", /^done\b/i, "Done"],
  ["gone", /^(moved|dropped)\b/i, "Moved or dropped"],
];
const ID = /^[A-Za-z0-9][\w.]*(?:-[A-Za-z][\w.]*)*-\d+$/;
const DATE = /\b(?:\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?: \d{4})?|\d{4}-\d{2}-\d{2})\b/;

const args = process.argv.slice(2);
const valued = new Set(["--dir", "--turn"]);
const value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dirs = args.flatMap((a, i) => (a === "--dir" ? [args[i + 1]] : []));
const plain = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1]));
const project = plain[0] ? resolve(plain[0]) : null;
const mode = ["--check", "--summary", "--open", "--next", "--close", "--compare"].find((m) => args.includes(m));
if (!project || !mode || !existsSync(project)) {
  console.error("usage: checklists.mjs <projectDir> --check | --summary | --open [--turn <who>] | --next <run> | --close <run> | --compare <run> <notes file>  [--dir <path>]");
  process.exit(2);
}
const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const show = (p) => relative(project, p).replace(/\\/g, "/");

// --- read the runs -----------------------------------------------------------------------------
const roots = (dirs.length ? dirs : ["docs/checklists"]).map((d) => resolve(project, d)).filter(existsSync);
function runFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return runFiles(full);
    return name.endsWith(".md") && !name.startsWith("_") && !name.endsWith("-notes.md") && name !== "README.md" ? [full] : [];
  });
}
const row = (line, state, at) => {
  const box = /^- \[([ xX])\] /.exec(line);
  const text = line.replace(/^- (?:\[[ xX]\] )?/, "");
  const parts = text.split(" · ").map((p) => p.trim());
  const id = ID.test(parts.at(-1)) ? parts.at(-1) : null;
  return { at, state, ticked: box ? box[1] !== " " : null, text, id, what: parts[0], middle: parts.slice(1, id ? -1 : undefined), length: text.replace(/\]\([^)]*\)/g, "]").length };
};
function parse(path) {
  const text = read(path);
  const head = /^\*\*(Open|Closed)\*\*(.*)$/m.exec(text);
  if (!head) return null;
  const run = { path, name: basename(path, ".md"), process: basename(dirname(path)), text, closed: head[1] === "Closed", since: DATE.exec(head[2])?.[0] ?? "", closes: /closes when ([^·\n]+)/i.exec(head[2])?.[1]?.trim() ?? "", rows: [], faults: [] };
  let state = null;
  let last = null;
  text.split("\n").forEach((line, i) => {
    const fault = (why) => run.faults.push([i + 1, why]);
    if (/^## /.test(line)) {
      const title = line.slice(3).trim();
      state = STATES.find(([, re]) => re.test(title))?.[0] ?? null;
      last = null;
      if (!state) fault(`"${title}" is not one of the headings (${STATES.map((s) => s[2]).join("; ")})`);
    } else if (/^\s+[-*] /.test(line) && state) {
      fault("a row inside a row: give it a line of its own, or put it in the notes file");
    } else if (/^[-*] /.test(line) && state) {
      last = row(line.replace(/^\* /, "- "), state, i + 1);
      run.rows.push(last);
    } else if (/^\s+\S/.test(line) && last) {
      fault(`a row is one line: the rest of ${last.id ?? `"${last.what.slice(0, 40)}"`} goes in the notes file`);
    } else if (line.trim()) last = null;
  });
  return run;
}
const files = roots.flatMap(runFiles);
const runs = [];
const other = [];
for (const f of files) {
  const run = parse(f);
  if (run) runs.push(run);
  else other.push(f);
}
/** Names the board declares after "**Turns:**"; YOU is always the owner. */
function turnsFor(run) {
  for (let dir = dirname(run.path); ; dir = dirname(dir)) {
    const board = join(dir, "README.md");
    const line = existsSync(board) ? /^\*\*Turns:\*\*\s*(.+)$/m.exec(read(board))?.[1] : null;
    if (line) return line.replace(/[*`().]/g, "").split(/,| · /).map((t) => t.trim().split(/\s/)[0]).filter((t) => t && !/^you$/i.test(t));
    if (roots.includes(dir) || dir === dirname(dir)) return [];
  }
}
const turnOf = (r, turns) => r.middle.map((m) => m.replace(/[*`]/g, "")).find((m) => /^you$/i.test(m) || turns.some((t) => t.toLowerCase() === m.toLowerCase()));
const isYou = (turn) => /^you$/i.test(turn ?? "");
const find = (name) => {
  const wanted = (name ?? "").replace(/\.md$/, "").replace(/\\/g, "/");
  const hits = runs.filter((r) => r.name === wanted || `${r.process}/${r.name}` === wanted || show(r.path) === `${wanted}.md`);
  if (hits.length === 1) return hits[0];
  console.error(hits.length ? `"${name}" names ${hits.length} runs: ${hits.map((r) => show(r.path)).join(", ")}` : `no run called "${name}" (${runs.map((r) => r.name).join(", ") || "there are none"})`);
  process.exit(2);
};
const count = (run) => {
  const n = (s) => run.rows.filter((r) => r.state === s).length;
  const turns = turnsFor(run);
  return { left: n("left"), yours: run.rows.filter((r) => r.state === "left" && isYou(turnOf(r, turns))).length, built: n("built"), held: n("held"), done: n("done") };
};

// --- check -------------------------------------------------------------------------------------
function faults(run) {
  const found = [...run.faults];
  const seen = new Map();
  const turns = turnsFor(run);
  for (const r of run.rows) {
    const add = (why) => found.push([r.at, `${r.id ?? `"${r.what.slice(0, 40)}"`}: ${why}`]);
    if (!r.id) add("no id at the end (`· <run>-<number>`)");
    else if (seen.has(r.id)) add(`the id is used twice (also line ${seen.get(r.id)})`);
    else seen.set(r.id, r.at);
    if (r.length > LIMIT) add(`${r.length} characters, over ${LIMIT}: the detail goes in the notes file`);
    if (r.state === "gone") {
      const how = r.middle.find((m) => /^(moved|dropped)\b/i.test(m));
      if (!how) add("says neither where it moved nor why it was dropped");
      else if (!DATE.test(how)) add("no date");
      else if (/^moved/i.test(how)) {
        const to = /\bto ([\w./-]+?)(?:\.md)?$/i.exec(how)?.[1];
        const target = to && runs.find((x) => x !== run && (x.name === to || `${x.process}/${x.name}` === to));
        if (!to) add("does not say which run it moved to");
        else if (!target) add(`moved to ${to}, which is not a run here`);
        else if (r.id && !target.rows.some((x) => x.id === r.id)) add(`moved to ${to}, which has no row with that id`);
      } else if (!/:\s*\S/.test(how)) add("dropped with no reason (`dropped <date>: <why>`)");
      continue;
    }
    if (r.ticked === null) add("no tick box");
    else if (r.state === "done" && !r.ticked) add("under Done and not ticked");
    else if (r.state !== "done" && r.ticked) add("ticked, but not under Done: a tick means seen working");
    if (r.state === "done" && !r.middle.some((m) => DATE.test(m))) add("done with no date");
    if (r.state === "held" && !r.middle.length) add("held, and does not say on what");
    if (r.state === "left" && turns.length > 1 && !turnOf(r, turns)) add(`whose turn? (YOU, ${turns.join(", ")})`);
    if (/\btries [3-9]\/3\b/.test(r.text)) add("three tries by one method: it is dead (§AGENTS). Another method, or the owner");
    if (run.closed && r.state !== "done") add("still open in a closed run");
  }
  return found.sort((a, b) => a[0] - b[0]);
}

if (mode === "--check") {
  let n = 0;
  for (const run of runs) {
    for (const [line, why] of faults(run)) {
      n++;
      console.log(`! ${show(run.path)}:${line} ${why}`);
    }
  }
  for (const f of other) console.log(`= ${show(f)} is not in the §CHECKLISTS shape: left alone`);
  if (!files.length) console.log("No checklists.");
  else console.log(n ? `${n} fault(s) in ${runs.length} run(s).` : `${runs.length} run(s), no fault.`);
  process.exit(n ? 1 : 0);
}

// --- summary -----------------------------------------------------------------------------------
if (mode === "--summary") {
  const between = (text, name, body) => {
    const re = new RegExp(`(<!-- ${name}\\b[^>]*-->\\n)[\\s\\S]*?(<!-- /${name} -->)`);
    return re.test(text) ? text.replace(re, (_, open, close) => `${open}${body}\n${close}`) : null;
  };
  const save = (path, text, next) => {
    if (next === null) return console.log(`! ${show(path)} has no marker for the script to write between`);
    if (next === text) return;
    writeFileSync(path, next);
    console.log(`written: ${show(path)}`);
  };
  for (const run of runs) {
    const c = count(run);
    save(run.path, run.text, between(run.text, "summary", `Left ${c.left} · yours ${c.yours} · built, not seen ${c.built} · held ${c.held} · done ${c.done}`));
  }
  for (const root of roots) {
    const board = join(root, "README.md");
    if (!existsSync(board)) continue;
    const text = read(board);
    const mine = runs.filter((r) => !relative(root, r.path).startsWith(".."));
    const link = (r) => `[${r.process === basename(root) ? r.name : `${r.process}/${r.name}`}](${relative(root, r.path).replace(/\\/g, "/")})`;
    const open = mine.filter((r) => !r.closed).map((r) => {
      const c = count(r);
      return `| ${link(r)} | ${r.since} | ${r.closes} | ${c.left} | ${c.yours} | ${c.built} | ${c.held} |`;
    });
    const closed = mine.filter((r) => r.closed).map((r) => `- ${link(r)}: closed ${r.since}, ${count(r).done} done`);
    let next = between(text, "open-runs", ["| Run | Open since | Closes when | Left | Yours | Built, not seen | Held |", "| --- | --- | --- | --- | --- | --- | --- |", ...open].join("\n"));
    if (next !== null) next = between(next, "closed-runs", closed.join("\n") || "None yet.") ?? next;
    save(board, text, next);
  }
  process.exit(0);
}

// --- open rows, for relay ----------------------------------------------------------------------
if (mode === "--open") {
  const who = value("--turn");
  for (const run of runs.filter((r) => !r.closed)) {
    const turns = turnsFor(run);
    const rows = run.rows.filter((r) => ["left", "built", "held"].includes(r.state) && (!who || (r.state === "left" && (turnOf(r, turns) ?? "").toLowerCase() === who.toLowerCase())));
    const c = count(run);
    console.log(`${show(run.path)} · open since ${run.since || "?"} · left ${c.left}, yours ${c.yours}, built and not seen ${c.built}, held ${c.held}`);
    if (c.left + c.built + c.held === 0) console.log("  every row is done, moved or dropped: ready to close");
    for (const r of rows) console.log(`  ${r.state}: ${r.text}`);
  }
  if (!runs.some((r) => !r.closed)) console.log("No open run.");
  process.exit(0);
}

const run = find(plain[1]);
if (mode === "--next") {
  const own = run.rows.map((r) => r.id).filter(Boolean);
  // The run's own prefix: one its name starts with, else the one most of its ids carry, else its
  // name. Moved-in rows keep the prefix of the run they came from.
  const tally = {};
  for (const id of own) tally[id.replace(/-\d+$/, "")] = (tally[id.replace(/-\d+$/, "")] ?? 0) + 1;
  const prefix = Object.entries(tally).sort((a, b) => Number(run.name.startsWith(b[0])) - Number(run.name.startsWith(a[0])) || b[1] - a[1])[0]?.[0] ?? run.name;
  const numbers = own.filter((id) => id.replace(/-\d+$/, "") === prefix).map((id) => /(\d+)$/.exec(id)[1]);
  const highest = Math.max(0, ...numbers.map(Number));
  // Ids written with a leading zero (1.1-07) go on that way: 1.1-08, not 1.1-8.
  const width = numbers.some((n) => n.startsWith("0")) ? Math.max(...numbers.map((n) => n.length)) : 1;
  console.log(`${prefix}-${String(highest + 1).padStart(width, "0")}`);
  process.exit(0);
}
if (mode === "--close") {
  const open = run.rows.filter((r) => ["left", "built", "held"].includes(r.state));
  for (const r of open) console.log(`${r.state}: ${r.text}`);
  console.log(open.length ? `${open.length} row(s) to see done, move or drop before ${run.name} closes.` : `${run.name} can close.`);
  process.exit(open.length ? 1 : 0);
}
if (mode === "--compare") {
  const notesPath = plain[2] ? resolve(project, plain[2]) : null;
  if (!notesPath || !existsSync(notesPath)) {
    console.error(`no such notes file: ${plain[2] ?? "(none given)"}`);
    process.exit(2);
  }
  const notes = read(notesPath);
  const named = new Set([...notes.matchAll(/[A-Za-z0-9][\w.]*(?:-[A-Za-z][\w.]*)*-\d+/g)].map((m) => m[0]));
  const done = run.rows.filter((r) => r.state === "done");
  const loud = done.filter((r) => !/\(quiet\)/i.test(r.text));
  if (!run.rows.some((r) => named.has(r.id))) {
    console.log(`${show(notesPath)} names no row by id, so this is a list to read beside it:`);
    for (const r of loud) console.log(`  ${r.what} · ${r.id}`);
    process.exit(1);
  }
  const lacking = loud.filter((r) => !named.has(r.id));
  const early = run.rows.filter((r) => r.state !== "done" && named.has(r.id));
  for (const r of lacking) console.log(`not in the notes: ${r.what} · ${r.id}`);
  for (const r of early) console.log(`in the notes, not done: ${r.what} · ${r.id} (${r.state})`);
  if (!lacking.length && !early.length) console.log(`${loud.length} row(s), all in the notes.`);
  process.exit(lacking.length || early.length ? 1 : 0);
}
