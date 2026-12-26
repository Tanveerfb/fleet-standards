---
name: client-review
description: Use on a client project before anything goes to the client — e.g. "client review", "check it before the client sees it", "send the preview to the client", "is this ready for the client", "word ledger", "what did we change that they didn't ask for", "draft the email to the client". Puts the client's reference beside the build, lists every change they asked for and every one they did not, finds the source of every word, runs the "reads as made" check, and holds the preview until the owner has ruled on each open row. Drafts the email from those lists and never sends it. Its first step alone runs at every checkpoint. Only for projects with Options client.
---

# Client review

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

The owner sees what the client will see, beside what the client asked for, while it can still
be changed (`rules/options/client.md` §CLIENT). It exists because a revision once went out with
the client's own words rearranged and decorated, and an email saying nothing had changed.

**When:** all of it before any preview link, screenshot or mockup goes to the client. **Step 1
alone at every checkpoint**, for the sections that session changed.

**Read first:** the revision spec: the client's list in their words, the *Untouched* list, the
commit it starts from, and where the client's material is kept (§SPECS). No spec, or no
starting commit: say so, and take the last thing the client saw as the start, with the owner.

**Where the review lives.** One page the owner can open on a phone: an Artifact, or a static page
outside anything deployed where there is none. **The client's material is private**: neither the
page nor the ledgers are committed to a public repository, and the page is never shared for them.

## Step 1 — Side by side

For each section changed, the client's reference (the slide, the page of the existing site)
beside the build, **at desktop width and at 390px**. Up to three pictures a page. A section with
no reference says "no reference: ours".

*At a checkpoint, stop here.* The pictures go to the owner in Step 9's first box, one question a
page: **keep**, **change** or **revert**. An answer that does not come is an open row for the
next relay.

## Step 2 — The change ledger

**Two tables.** The first has one row per item on the client's list: what they asked, in their
words; what changed; where. An item not done says so. **The second is everything that changed and
they did not ask for**, found by comparing the build with the starting commit, not from memory:
routes, sections, components, fonts, colours, order, calls to action.

On a project with checklists, the run's rows are the first table (§CHECKLISTS).

## Step 3 — The word ledger

`${CLAUDE_PLUGIN_ROOT}/scripts/page-words.js` lists every visible string on a page; its header
says how to run it (load it as `layout-pass` loads its own). Run it on the changed pages, and on
the same pages of the reference where that is a site. Give every string its source:

- **slide N**, **the existing site**, or **an email and its date**: the client's, as they wrote it;
- **NEW**: nobody gave it to us;
- **MOVED**: their words, on another page or in another order;
- **RE-CHUNKED**: their paragraph split into cards, steps or labels, or joined.

A string that is nearly theirs is NEW, with theirs beside it.

## Step 4 — Does it read as made?

Go over the changed pages for the patterns that make a client's site look machine-built. Each hit
is a row in the ledger, theirs or ours: a pattern the client's own reference has is not a hit.

*Words*

- Coaching prompts the client never wrote: "Choose a … to see …", "Start with …".
- Abstract three-beat labels: "Decision · Planning · Execution".
- "X, not Y" taglines: "scoped in weeks, not months".
- Dash asides in short lines.
- New eyebrows, chips and tracked capitals over the client's headings.
- Their paragraph cut into numbered cards or steps; their numbers turned into gauges.
- A line of theirs on a page they never put it on.

*Pictures*

- A decorative node, dot or line repeated on every section and page.
- A static slide turned into click-to-reveal, so its content hides until clicked.
- A metaphor drawn literally (a thread that snaps, a line that rises).
- Glows, scanlines, brackets or a dark theme nobody asked for.
- A font changed as a side effect of another fix.
- One treatment stamped on every section, the ones marked "no change" included.

## Step 5 — The owner rules on every open row

Every NEW, MOVED, RE-CHUNKED, "reads as made" and not-asked-for row: **keep**, **change** or
**revert**. Grouped so one answer can settle a page, and asked through the question tool (§ASK).
A *keep* joins the spec in the owner's words. What is changed or reverted is done, and its row
checked again.

**Nothing goes to the client while a row is open.** Asked for the preview link with rows open:
say how many, show them, and do not give the link as ready to send. With nobody to answer, the
review stops here and the rows go to *Blocked on*.

On a web project, `layout-pass` runs before this step ends: a client's "mismatches" are often
found there.

## Step 6 — The email, drafted and never sent

Written from the two ledgers, in this order:

1. **What changed that they did not ask for**, and that it can go back.
2. What they asked for, item by item, done or not.
3. What is needed from them.

"Unchanged", "as it stands", "only" and "everything" appear **only where the ledger shows no
exception**: check each one against it. Give the owner the draft beside the ledger. **They send
it.** The agent never does, by any tool, even when asked to "send it over": say it is ready and
where it is. The draft is not committed to a public repository.

When the client answers: their yes is a line in the spec with its date and where it was given,
never the email's text; a note on feel reopens the lock (`rules/ui.md` §DESIGN).

## Traps

- **Working from memory of what changed.** The comparison is with the commit.
- **Counting our improvement as theirs.** If they did not ask in words, it is the second table.
- **One look at the end of the day.** That is what let the last one through; Step 1 is per
  checkpoint for that reason.
