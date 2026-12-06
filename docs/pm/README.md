# Project Manager Guide

You own the board, documentation, testing and UAT, PR review coordination, and the `dev` → `main` merges.

## Every sprint

| When | Do |
|---|---|
| Day 1: Sprint Planning | Move the sprint's issues from **Backlog** to **Ready**. Confirm the assignees. Set the sprint goal in [meeting notes](meeting-notes-template.md). |
| Daily | Check the **Review Queue** view (PRs reviewed within 1 day) and the **Blocked** view. Each member has at most 2 issues **In Progress**. |
| After each merge | In the **Testing Queue** view, verify the acceptance checklist, then close the issue (it moves to **Done**). |
| Mid-sprint | Backlog refinement: estimate and clarify the next sprint's issues. |
| Last day | Sprint review demo, retrospective, and the [sprint report](sprint-report-template.md) saved as `docs/sprints/sprint-N-report.md`. |
| Release weeks (6, 10, 14, 16, 18) | Follow the [release checklist](release-checklist.md) and merge `dev` → `main`. |

## Board views for you

| View | Use |
|---|---|
| PM Tasks | Your own issues (Owner role = PM) |
| Review Queue | Issues In Review: make sure each PR has a reviewer and is reviewed within 1 day |
| Testing Queue | Merged into `dev`: tick the acceptance criteria, then close |
| Blocked | Issues labeled `blocked` |
| Sprint Board / By Owner / Roadmap | Team-wide progress |

## Your issues (16)

| Issue | Week | Sprint | Title | Priority | Est |
|---|---|---|---|---|---|
| FF-01 | 1 | 0 | Repository, branches, and project board | M | 2 |
| FF-02 | 1 | 0 | Product backlog and MoSCoW priorities | M | 3 |
| FF-03 | 2 | 0 | Finalize SRS v1.0 | M | 3 |
| FF-04 | 2 | 0 | Use case diagram and DFD | M | 3 |
| FF-18 | 4 | 1 | Authentication test cases and Sprint 1 report | M | 3 |
| FF-29 | 6 | 2 | Remaining wireframes, booking tests, and Prelim report | M | 5 |
| FF-39 | 8 | 3 | Recruit technicians and dispatch test cases | M | 5 |
| FF-48 | 10 | 4 | Integration testing, midterm demo, and test report | M | 5 |
| FF-57 | 12 | 5 | Payment test cases and Sprint 5 report | M | 3 |
| FF-68 | 14 | 6 | AI evaluation and Pre-Final report | S | 5 |
| FF-78 | 16 | 7 | Security checklist, regression test, and feature freeze | M | 5 |
| FF-89 | 16 | 7 | RLS and storage privacy tests | M | 3 |
| FF-79 | 17 | 8 | UAT execution and bug log | M | 8 |
| FF-82 | 18 | 8 | User manuals | M | 5 |
| FF-83 | 18 | 8 | Final report and technical documentation | M | 5 |
| FF-84 | 18 | 8 | Demo video and defense | M | 3 |

## Templates

- [Sprint report](sprint-report-template.md)
- [Meeting notes](meeting-notes-template.md)
- [Release checklist](release-checklist.md)
- [Test plan](../testing/test-plan.md), [test cases](../testing/test-cases-template.md), [UAT report](../testing/uat-report-template.md)
- Release PR template: `.github/PULL_REQUEST_TEMPLATE/release.md`
