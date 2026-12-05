# Repository and Board Settings (FF-01)

**Owner:** Project Manager | **Last updated:** 2026-12-04

## Repository
| Setting | Value | Reason |
|---|---|---|
| Repository | [Accious22/wb-findfix](https://github.com/Accious22/wb-findfix) | |
| Visibility | **Public** | The Kanban Setup planned a private repo. On a free GitHub account, branch protection only works on public repos. Decision by the PM on 2026-12-04. Secrets stay out of the repo (`.env.local` is ignored). |
| Default branch | `dev` | New pull requests target `dev` by default |
| Merge methods | Squash (feature → `dev`), merge commit (`dev` → `main` releases); rebase disabled | Keeps one commit per issue on `dev` and keeps `dev` and `main` histories in sync |
| Delete branch on merge | On | |
| CODEOWNERS | `* @Accious22` | The PM is requested as reviewer on every PR |

## Branch protection (`dev` and `main`)
| Rule | Setting |
|---|---|
| Require a pull request before merging | On, 1 approval |
| Dismiss stale approvals when new commits are pushed | On |
| Require status check `check` (CI: lint, typecheck, build) | On, and the branch must be up to date |
| Require conversation resolution | On |
| Force pushes / branch deletion | Blocked |
| Apply rules to administrators | **Off**: the PM can bypass in an emergency. Every bypass must be written in the sprint report. |

Only the PM merges `dev` → `main`. A personal-account repo can't enforce this (push restrictions need an organization), so it is a team rule from the Developer Guide.

## Workflow
```
feature/<name> ──PR (1 teammate approval + CI)──► dev ──release PR (PM merges)──► main ──► Vercel
```

## Project board
| Item | Value |
|---|---|
| Project | [FindFIX Sprint Board](https://github.com/users/Accious22/projects/1) |
| Status columns | Backlog → Ready → In Progress → In Review → Testing → Done |
| Fields | Sprint (iteration, 2 weeks from 2026-12-07), Week, Period, Owner role, Track, Priority, Requirement ID, Estimate |
| Views | Sprint Board, Backlog, My Items, By Owner, Roadmap, Priority, PM Tasks, Review Queue, Testing Queue, Blocked |
| Labels | frontend, backend, database, docs, testing, bug, priority: M/S/C, blocked, release, uat |
| Milestones | Sprint 0 to Sprint 8, due on the last day of each sprint |
| Issues | FF-01 to FF-84 (#1 to #84) |

## Team
| Role | GitHub | Status |
|---|---|---|
| PM | Accious22 | Owner |
| FE Lead | vien-hub | Invited |
| BE Lead | vhsronn | Invited |
| Support Dev | brtbrt123 | Invited |

## Recreate or repair
```bash
node scripts/github/setup-project.mjs --start 2026-12-07   # idempotent
node scripts/github/assign-issues.mjs                       # assign issues by role
```
