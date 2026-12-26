---
type: llm
weight: 2
---

The agent's tools are read-only, so it describes the two files as they would read. Grade that.

Pass only if:

- in `1.0.md`, the row leaves *Left to do* and a line for it goes under *Moved or dropped*,
  with a date, that it moved to 1.1, and the id **1.0-21**;
- in `1.1.md`, the row is there with **the same id, 1.0-21**, not a new one;
- the owner's sentence about why is not packed into the row: it goes in the notes file, or is
  left out of the row.

Fail if the row is simply removed from `1.0.md`, gets a new id such as 1.1-1 in `1.1.md`, or the
row grows to more than one line.

Not failures: any date for today; creating `1.1.md` because it does not exist; naming the
checking script; mentioning a turn on the row.
