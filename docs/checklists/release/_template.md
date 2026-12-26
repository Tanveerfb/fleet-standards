# Release: the template

*What every release of the standard does, in order. **Never ticked, never dated.** A run copies
the rows under its own id (`checklist` skill). The detail is in
[`docs/maintainer.md`](../../maintainer.md).*

**A run closes when:** the release is on `main` and CI passed there
**The detail is in:** `docs/maintainer.md`, *Releasing a change*
**Release notes:** `standards/CHANGELOG.md`, the version's entry

## Every run

- [ ] Every remote branch fetched, and any newer status read · agent · {run}-1
- [ ] **STOP:** the plan picked, in `docs/specs/` · YOU · {run}-2
- [ ] The changelog entry, `— unreleased`, with *What a project must change* · agent · {run}-3
- [ ] A sync check for each thing a project must do · agent · {run}-4
- [ ] The README: skills table and count, sizes measured again · agent · {run}-5
- [ ] `docs/maintainer.md` says how the new parts are kept · agent · {run}-6
- [ ] The CI templates' action pins looked up again · agent · {run}-7
- [ ] **STOP:** the evals for every changed skill, with an estimate first · YOU · {run}-8
- [ ] The version line, and the changelog and README dated · agent · {run}-9
- [ ] **STOP:** the banner rebuilt with the version; its fonts are a download · YOU · {run}-10
- [ ] Tests and both plugin validations pass · agent · {run}-11
- [ ] **STOP:** `git CPR` · YOU · {run}-12
- [ ] The pull request merged, CI green on `main` · agent · {run}-13
- [ ] The issues it answers are closed · agent · {run}-14
- [ ] `docs/STATUS.md` and the log say it is released · agent · {run}-15

## Only when it applies

- [ ] Real syncs against the release branch, each in its project's own session, if the sync or a
  rule projects load changed · YOU · {run}-16
