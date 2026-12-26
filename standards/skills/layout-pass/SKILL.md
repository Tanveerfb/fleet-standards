---
name: layout-pass
description: Use to check a whole website's layout, every page at every width — e.g. "layout pass", "sweep the site", "check the layout everywhere", "check every page on mobile", "is anything misaligned", "check for overflow". Runs before a build goes to a client, before a release, and after a change to a shared piece (the shell, a token, a shared component). Measures every public route at 360, 390, 820, 1024 and 1440px by script, then looks by eye, and writes docs/audits/<date>-layout-pass.md. Reports before it fixes, and never changes a look without a mockup. Web projects only.
---

# Layout pass

> **Outside Claude Code:** map this skill's Claude Code terms to your own, as
> `project-rules.md` §TOOLS lists them, and never skip a step silently because a name did not
> match.

Checks made one change at a time cannot see what a shared change does to a page nobody opened,
or what one long name does to a row. This one looks at all of it (`rules/web.md` §TESTING).

## Step 1 — What to sweep

- **The whole site** before a client review and before a release: every public route, one of
  each kind for a dynamic one, with the longest real content among them (§OWNER, *Design for
  many*). List them from `src/app` and the sitemap.
- **After a shared change:** only the routes that use the piece. Find them by its imports; the
  shell and a token touch every route.
- **Each theme the site has.** Set it the way the site does, then run Step 2 again.

Run the project's production build where you can: development overlays are measured too.

## Step 2 — Measure

In the built-in browser, on the site's own origin. The function is in
`${CLAUDE_PLUGIN_ROOT}/scripts/layout-pass.js`; its header says what it returns. Copy it with
`cp` to the gitignored `public/_mockups/_layout-pass.js`, so one short call loads it:

```js
await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/_mockups/_layout-pass.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
await layoutPass({ routes: ["/", "/about"] })
```

Where that folder is not served, give the browser tool the file's text with the last line under
it. About ten routes a call keeps the answer readable. The five widths are the default.

- **`refused`:** a page that will not load in a frame. Open it, set the browser to each width,
  and call `await layoutPass()` there.
- **`hidden`:** the browser was not on screen, which is normal when the owner is on a phone.
  Only content a page adds on scroll was missed; Step 3 looks at that.

It finds six things: sideways scroll; text cut off; text over text; headings in one row that are
not level; tap targets under 24 × 24px (WCAG 2.2); images that did not load.

## Step 3 — Look

Every page, at a phone width and at desktop, by screenshot. The script measures boxes; it cannot
see that a page looks wrong. **A screenshot taken while the browser is hidden can catch a fade-in
halfway**, which looks like missing content: check the computed style before calling it a fault.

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

- **Checking the page you changed.** That was already done. The faults are on the others.
- **Only two widths.** 820 is where a row of three gets narrow and nobody looks.
- **Fixing a symptom on one page** when the shared piece is wrong on all of them.
