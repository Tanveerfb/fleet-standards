---
name: layout-pass
description: Use to check a whole website's layout, every page at every width — e.g. "layout pass", "sweep the site", "check the layout everywhere", "check every page on mobile", "is anything misaligned", "check for overflow". Runs before a build goes to a client, before a release that changed a page, and after a change to a shared piece (the shell, a token, a shared component). Measures every public route at 360, 390, 820, 1024 and 1440px by script, then looks by eye, and writes docs/audits/<date>-layout-pass.md. Reports before it fixes, and never changes a look without a mockup. Web projects only.
---

# Layout pass

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

Checks made one change at a time cannot see what a shared change does to a page nobody opened,
or what one long name does to a row. This one looks at all of it (`rules/web.md` §TESTING).

## Step 1 — What to sweep

- **The whole site** before a client review, and the first time: every public route, one of each
  kind for a dynamic one, with the longest real content among them (§OWNER, *Design for many*).
  List them from `src/app` and the sitemap.
- **Before a release:** what changed since the newest pass. Its record names the commit it swept;
  `git diff --stat <commit>` names the rest. A changed shared piece (the shell, a token, a shared
  component) means every route that uses it. No page changed: no pass is owed, and say so.
- **After a shared change:** the routes that use the piece, found by its imports.
- **Each theme the site has.** Set it the way the site does, then run Step 2 again.

Run the project's production build where you can: development overlays are measured too. **Start
from a clean browser profile**, or a cookie banner or a first-visit notice already answered there
is never seen, and what it covers is never found.

## Step 2 — Measure

In the built-in browser, on the site's own origin. The function is in
`${CLAUDE_PLUGIN_ROOT}/scripts/layout-pass.js`; its header says what it returns. Copy it with
`cp` to the gitignored `public/_mockups/_layout-pass.js`, so one short call loads it and starts
the sweep. **Do not wait for it in that call**: a browser tool stops a call that runs long (the
desktop app's at 45 seconds), and a whole site takes minutes.

```js
await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/_mockups/_layout-pass.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
layoutPass({ routes: ["/", "/about"] }); "started"
```

Then read `window.layoutPassState` until its `result` is there: `done` and `total` say how far it
is. Do not navigate meanwhile. Where that folder is not served, give the browser tool the file's
text with the second line under it. The five widths are the default.

- **`notReady`:** a page whose content had not arrived after five seconds. **Its numbers are of a
  loading screen: throw them away**, find out what it waits for, and sweep it again.
- **`refused`:** a page that will not load in a frame. Open it, set the browser to each width,
  and call `await layoutPass()` there.
- **`hidden`:** the browser was not on screen, which is normal when the owner is on a phone.
  Only content a page adds on scroll was missed; Step 3 looks at that.

It finds eight things: sideways scroll; text cut off; text over text; headings in one row that are
not level; a section starting a few pixels off the others; a framed block touching its neighbour;
tap targets under 24 × 24px with no room round them (WCAG 2.2, 2.5.8); images that did not load.
**One finding is one piece**, however many pages it is on.

## Step 3 — Look

Every page, at a phone width and at desktop, by screenshot. The script measures boxes; it cannot
see that a page looks wrong. What it has missed on a real site, so look for it:

- **the end of the page**: does a fixed bar or a cookie banner cover the last lines?
- **the last row of a grid**: one card alone in a row of three;
- **the rhythm**: a gap unlike its neighbours, an edge that does not line up, a block that seems
  to belong to the one above.

**With the browser hidden**, its own screenshots may not come, or catch a fade-in halfway, which
looks like missing content (check the computed style before calling it a fault). A headless Chrome
or Edge can take them instead: for a phone width, screenshot a page of the site's own origin that
holds the route in a 390px frame. Content that loads on scroll stays blank there: judge that page
where it can be scrolled.

## Step 4 — Sort, then report before fixing anything

Each finding is one of three:

| It is | Then |
| --- | --- |
| **A fault against an approved design** | Fixed straight in (§OWNER's one exception) |
| **A fault whose fix changes a look** | A mockup first. Never here |
| **Meant** (an ellipsis on purpose, a strip that scrolls) | Left, with the reason |

A fault shared by many pages is one fault: find the piece. Say what was found and which of the
three each is, then fix the first kind. With nobody to answer, the first kind is still fixed on a
working branch and the second goes to *Blocked on* (§ASK).

**Then run Step 2 again on what the fixes touched, until it is clean** but for what is meant.

## Step 5 — Write it down

`docs/audits/<date>-layout-pass.md`:

- what was swept: routes, widths, themes, the commit;
- each finding: page, width, what was wrong, the fix and its commit, or the mockup it waits for;
- what was left alone on purpose, and why;
- **what was not covered**: real phone engines (§TESTING has their own check), pages behind a
  sign-in, states nobody opened.

Delete `public/_mockups/_layout-pass.js`. Git follows §GIT.

## Traps

- **A clean sweep of the waiting room.** The first real sweep measured loading skeletons on nine
  pages, and called their pictures broken. Trust no page listed under `notReady`.
- **Checking the page you changed.** That was already done. The faults are on the others.
- **Only two widths.** 820 is where a row of three gets narrow and nobody looks.
- **Fixing a symptom on one page** when the shared piece is wrong on all of them.
