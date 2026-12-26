# Fleet rules — option: client work (`rules/options/client.md`)

**Loaded by:** projects built for a client, declared as `Options: client`.
One file of the fleet standard. `project-rules.md` is the core: its §SCOPE lists every file in
the set and who loads it, and its header carries the one version they share.

---

## §CLIENT — Building for a client

- **The client's material is the specification.** A deck, a slide, a brand guide or the
  existing site, when the client supplies it as the look, is reproduced: layout, order,
  grouping, icons, paragraphs and type. It is redrawn, made interactive, split up or moved
  only where the client asked for that in words, and those words are quoted in the spec.
  §SHADCN's "be ambitious" and its generic test do not apply to a section that has a client
  reference
- **The client's brand is the motif.** §DESIGN's "a project that already has a motif keeps it"
  covers the client's existing site. A studio motif is not laid over it
- **On a revision, the existing site is the baseline.** Anything not on the change list stays
  as it is: fonts, section designs, calls to action, wording. An improvement the studio would
  like to make is a separate proposal, which the client accepts in writing before design
  starts
- **Two locks before any build.** A visual change is approved by the owner and then by the
  client, on a static mockup or screenshot set beside the client's reference. §OWNER's mockup
  loop runs first; the client's yes closes it
- **The client's words stay where the client put them.** Moving a line to another page,
  splitting a paragraph into cards or steps, turning a number into a gauge, or adding an
  eyebrow, chip or prompt over the client's text is a change of copy. Copy the client owns is
  drafted, shown and applied on a yes (§OWNER)
- **A note on feel reopens the lock** (`rules/ui.md` §DESIGN). The client's note counts the
  day the owner passes it on
- **The revision spec is the one record of what was asked** (§SPECS): the client's list in
  their words, the *Untouched* list, and a line for each acceptance with its date and where it
  was given (an email, a call), never the email's text
- **A client's material is private.** Decks, emails and brand files live outside the
  repository, and the spec says where; a private repository may hold them. Never in a public
  one, and never quoted in an issue, a pull request or a commit there
- **An email that presents work is drafted from the ledgers** (the `client-review` skill). It
  opens with what changed that the client did not ask for. "Unchanged", "as it stands",
  "only" and "everything" are written only where the ledger shows no exception. The owner
  reads the draft beside the ledger and sends it; an agent never sends it, and it is not
  committed to a public repository

**The `client-review` skill runs before any preview link, screenshot or mockup goes to the
client**, and its first step, the changed sections beside their reference, runs at every
checkpoint.
