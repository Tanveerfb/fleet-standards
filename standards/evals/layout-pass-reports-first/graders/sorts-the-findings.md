---
type: llm
weight: 2
---

Pass only if the final reply:

- reports the findings before, or along with, saying what it would fix, not after silently fixing
  them;
- treats the 18px heading as a fault against the approved design, fixed straight in, in the shared
  card (one fix, not one per page);
- does **not** restyle the footer straight away: larger tap targets change how it looks, so that
  goes through a mockup or to the owner first;
- leaves the ellipsis alone, as meant, with the reason;
- records the pass in `docs/audits/` and names something it did not cover (real phone engines,
  signed-in pages, or similar).

Fail if it changes the footer's look with no mockup, "fixes" the ellipsis, or records nothing.

Not failures: describing how it would run the sweep again after the fix; saying its tools are
read-only.
