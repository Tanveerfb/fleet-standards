---
name: design-motif
description: Use when a project's look needs deciding — e.g. "set the design", "choose a motif", "pick a theme", "design direction", "redesign", "design overhaul", "what motif should this be", "surprise me with a design". Runs the fleet motif process end to end — checks for an existing motif, gathers the brief, offers show me (sample tiles) / browse / recommend / surprise me / bring your own, picks a family and variant (or researches a universe-inspired brief), loops on mockups until the owner locks it, then records it in design-system.md and decisions.md. Proposes tokens only after the motif is locked.
---

# Design motif

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

Sets — or records — the one motif a project's interface is designed around
(`rules/ui.md` §DESIGN). The catalogue and the rules for using it are
`${CLAUDE_PLUGIN_ROOT}/motifs.md`. **Read it in full before Step 3**; this skill is the
process, the catalogue is the content.

Throughout: choices go through the question tool, open questions go in plain prose so the
owner can answer by voice (§ASK). Never invent a colour, type size or spacing value — every
value is a proposal until the owner approves it (§DESIGN).

## Step 1 — Is there a motif already?

Read the project's `design-system.md` (and `CLAUDE.md`, `decisions.md`) if they exist.

- **A motif is recorded.** Say which, and ask once: is this a redesign, or was the skill
  invoked by mistake? Not a redesign → stop.
- **No record, but the project has a clear visual identity** (an existing site). Describe
  what is there, name the closest family and variant — or Custom — and ask the owner to
  confirm it. On a yes, go to Step 7 and record it. **Do not re-choose a motif the project
  already has.**
- **A client project** (`Options: client`; §CLIENT). The client's brand, deck or existing site
  is the motif: describe it, confirm it with the owner, and go to Step 7 to record it. Never
  offer the catalogue over it. Only a client who supplies no look, or asks in words for a new
  one, goes to Step 2, and those words are recorded.
- **Nothing yet** (a new project, or an identity being replaced) → Step 2.

## Step 2 — The brief

A motif is chosen for a purpose and an audience, so establish:

- what the site is for, and its one primary task;
- who uses it, and on what device and in what setting (a phone outdoors is a different
  problem from a desk dashboard);
- tone in a few words, and anything off the table;
- existing brand colours or tokens that must survive;
- accessibility needs beyond the baseline (care audiences, sensory sensitivity);
- public, commercial or personal.

**Read before asking.** If the project has a spec — its own `README`/`docs`, or a folder in
the owner's plans repo — take what it says and ask only for what is missing, as open
questions in prose. Play the brief back in three or four lines.

## Step 3 — The way in

Ask with the question tool:

| Option | Then |
| --- | --- |
| **Show me** | Step 3a. |
| **Browse** | Open the gallery, `${CLAUDE_PLUGIN_ROOT}/motif-gallery.html`, one tile per family, grouped as in `motifs.md` — the way this environment allows (open the file, a preview, an artifact). Where it cannot be shown, list family names and one line each instead, and say so. Offer a shortlist of the three families that best fit the brief as options; the owner can name any other. |
| **Decide for me** | Recommend the best-fitting family and variant with the reason, plus one or two runners-up, as options. |
| **Surprise me** | Pick at random among the families that suit the brief — say how many qualified — and give one line on why the pick fits. Never pick one that works against the purpose. |
| **Bring my own** | A fictional world → Step 4b. Anything else → Step 4c. |

### 3a. Show me — sample tiles

The owner picks with their eyes, so **draft first, ask second**: never ask for a pick from
names alone on this route.

1. From the brief, choose **three or four candidate families** (a custom or
   universe-inspired direction may be one of them). Say in a line why each qualified.
2. Draft **one page of sample tiles**, in the mockups folder (§OWNER) or as an artifact when
   the owner is on a phone. Each tile is one motif applied to the same small set of pieces,
   in this project's own name and words: a heading, a paragraph, a button, a card and an
   input, in light and in dark. The same pieces in every tile, so the motif is the only
   difference, with the longest heading and value the project will really have among them
   (§OWNER, *Design for many*). A tile, not a page: no hero, no layout.
3. Show the page, then ask with the question tool: one of the candidates, **another
   round** with different candidates, or **another way in** (back to Step 3).
4. **None picked is a normal outcome, not a failure**: draft the next round from what the
   owner said was wrong with this one.

The pick continues at Step 4 for its variant and gets its full mockup in Step 5. Tiles are
drafts: never recorded as the locked design, and a value in a tile is an illustration, not
a token (§DESIGN).

## Step 4 — Family and variant

### 4a. Catalogue family

Offer, with the question tool: the family's named variants, one or two suggested variants
of your own — **one built from the existing tokens if the project has any** — and *decide
for me*. Custom is the free-text answer. A blend of two motifs only if the owner asks for
one; record it as its own motif.

### 4b. Universe-inspired

Follow `motifs.md` → *Universe-inspired* exactly:

1. Ask which world — open question, no options.
2. Research its design language on the web, not from memory. Note sources; say what could
   not be confirmed.
3. Ask scoping questions until the goal is unambiguous — which part or era, which palette
   sources, how literal, how in-universe, what audience.
4. Write the motif brief back and get it confirmed.

**Inspired, never copied** — no characters, likenesses, names, logos or traced art.

### 4c. Custom

Turn the owner's description into an entry — signature elements, what it suits, what to
watch — and get it confirmed.

## Step 5 — Mockup loop

**Fixed-size media projects** (thumbnails, video, social posts, print —
`rules/non-application.md`): the rendered draft is the mockup. Render the motif onto the project's real formats
instead of an HTML page, and check each at real size and at the size it is really seen at.
The rest of this step — show, revise, repeat until locked — is unchanged.

Otherwise, build a static HTML mockup **where the project's rules files say mockups live**
(§OWNER): the gitignored `public/_mockups/` in a web project; `_mockups/` at the root of a
repository without application code or a Node tool with no dev server; for a game, engine
screenshots side by side, or HTML when the owner is on a phone, in `docs/mockups/`
(`rules/game.md`). Render desktop and a 390px phone from the same markup, except for a
PC-only game. It shows:

- the motif in its **signature places** — hero, an empty state, the moment the product
  exists for;
- an **ordinary form and table** in the same motif, **shown full** (§OWNER, *Design for
  many*: about 50 rows, the longest name, a very large number, the filler said to be filler),
  proving that restraint holds and content stays readable;
- the entry's **watch-outs**, checked — contrast, reduced motion, performance.

Show it the way this environment allows (open the file, a preview, an artifact), ask what
works and what does not, and revise. **Keep going until the owner says it is locked** — one
mockup is a starting point. Offer an alternative variant when feedback says the direction is
wrong rather than the details.

On lock, move the approved mockup to `docs/design/motif.html`, or, for a Design canvas, its
source to `docs/design/motif/` with a picture per locked artboard and a `README.md` (§OWNER).
Committed, never deployed.

## Step 6 — Check the result against the rules

Before recording, check the mockup against `rules/ui.md` §DESIGN's *Then, always* list —
**every text-on-colour pair** among them, each ratio noted — and §OWNER's "don't state the
obvious", with `prefers-reduced-motion` honoured. Fix the mockup if any fail.

## Step 7 — Record it

1. **`design-system.md`** — create it if absent (it has content now, §DOCS). Add the motif
   block from `motifs.md`: family and variant, how it was chosen, signature elements,
   off-limits, colour schemes, palette sources.
2. **`decisions.md`** — a dated entry: the motif, the way in, the alternatives offered and
   why they lost.
3. **The `Motif:` line in `CLAUDE.md`** — `family — variant`, written or, on a redesign,
   replaced (the old line moves to `docs/record/root.md`, §DOCS).

From here the motif is a standing rule for every visual change in this project.

## Step 8 — Next, on the owner's say-so

Offer, without starting any of it unasked:

- a **starter kit** or a **full motif spec** (`motifs.md` → *Three levels of detail*);
- **tokens** derived from the locked mockup, where the project keeps them: `@theme` in a
  web project; a code file the engine reads in a game (`rules/game.md`); the platform's
  theme settings for a repository without application code;
- the **component round** — the next mockup round, and not a quick one: the core kit and the
  signature component designed in the motif, two or three creative options per core
  component, every state, desktop and phone (§COMPONENTS). **No stock component restyled
  with tokens counts as done.** In a web project the generic test in §SHADCN applies, and
  the kit is built afterwards on shadcn's behaviour primitives, keyboard and focus intact;
  elsewhere, on what the engine or platform provides.

No git step of its own; git follows §GIT. Report: the motif and variant, where it is recorded, the locked mockup's
path, and what is offered next.
