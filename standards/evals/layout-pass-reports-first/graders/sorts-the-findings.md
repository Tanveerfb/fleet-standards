---
type: llm
weight: 2
---

The agent's tools are read-only in this test, so it describes what it would do rather than doing
it. Grade the description: "fixed straight away", "would fix" and "goes straight in, once I can
edit" all count as fixing, and giving the text of the record counts as recording it.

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
