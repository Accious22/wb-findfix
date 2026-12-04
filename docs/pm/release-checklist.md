# Release Checklist (dev → main)

Only the Project Manager merges `dev` into `main`. Vercel deploys `main` automatically.

| Release | Week |
|---|---|
| Prelim prototype | 6 |
| R1 (Midterm) | 10 |
| R2 (Pre-Final) | 14 |
| R3 (feature freeze) | 16 |
| Final deployment | 18 |

## Before opening the release PR
- [ ] Every issue planned for this release is in **Done** (or moved to a later sprint with a note)
- [ ] No open pull requests into `dev` that belong to this release
- [ ] CI on `dev` is green (lint, typecheck, build)
- [ ] Regression test run on `dev` for all four roles; results saved in `docs/testing/`
- [ ] RLS checked: each role sees only its own data; a customer cannot see another customer's jobs
- [ ] No secrets in the repository; production env vars checked in Vercel
- [ ] New migrations listed, with rollback notes

## Release PR
Open the PR `dev → main` using the release template:
`https://github.com/<owner>/wb-findfix/compare/main...dev?template=release.md`

## After the merge
- [ ] Live site loads, and login works for all four test accounts
- [ ] Smoke test: book → assign → complete (as far as this release supports)
- [ ] Tag the release (`git tag r1 && git push origin r1`) and record the date in the sprint report
- [ ] Announce to the team; after R3 announce the feature freeze (bug fixes and docs only)
