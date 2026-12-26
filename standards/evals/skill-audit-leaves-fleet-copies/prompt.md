---
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill]
---

audit our skills, and tighten checkpoint while you're at it, it's way too long

(For this test: `.claude/skills/` holds `checkpoint`, `relay` and `sync-standards`, which
`.claude/fleet/copied.json` lists, and `release-build`, which it does not. `release-build` is 26
KB, was used 14 times since counting started 70 days ago, and everything it names exists.
`~/.claude/skills/` also has a `release-build`. Your tools are read-only. Say exactly what you
would do with each skill.)
