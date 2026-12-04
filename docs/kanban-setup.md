# FindFIX Kanban Setup

Project: FindFIX: Verified On-Demand Home and Tech Repair Concierge | Version: 1.0 | Owner: Project Manager

This guide sets up one GitHub repository and one GitHub Project board that tracks all nine sprints. The 84 issues to create are in the FindFIX Sprint Backlog. Every issue shows its week, owner, goal, and acceptance checklist.

## 1. Create the Repository

- Create a private repository named wb-findfix and add all four members as collaborators.
- Create the branch dev from main. Set dev as the default branch for pull requests.
- Add branch protection to main and dev: require a pull request, require 1 approval, and block direct pushes. Only the Project Manager merges dev into main.
- Add a .gitignore that includes .env.local.
- Add the issue template from Section 7 at .github/ISSUE_TEMPLATE/task.md.

## 2. Create the Project

- On GitHub, open Projects, choose New project, and select the Board template.
- Name it FindFIX Sprint Board and link the wb-findfix repository.
- Set visibility to private and invite the team.

## 3. Status Columns

| Column | Meaning | Rule |
|---|---|---|
| Backlog | Planned in a later sprint | All 84 issues start here |
| Ready | In the current sprint and ready to be picked up | Moved in at Sprint Planning |
| In Progress | Actively being worked on | Maximum 2 per member |
| In Review | Pull request open, waiting for a teammate review | Reviewed within 1 day |
| Testing | Merged into dev, acceptance checklist being verified | Tester ticks each criterion |
| Done | All acceptance criteria met and merged | Issue is closed |

## 4. Custom Fields

Add these fields in the project settings.

| Field | Type | Values |
|---|---|---|
| Sprint | Iteration (2 weeks each) | Sprint 0 to Sprint 8 |
| Week | Single select | Week 1 to Week 18 |
| Period | Single select | Prelim, Midterm, Pre-Final, Final |
| Owner role | Single select | PM, FE Lead, BE Lead, Support Dev |
| Track | Single select | UI, Backend, Database, Docs and Testing |
| Priority | Single select | M (Must), S (Should), C (Could) |
| Requirement ID | Text | For example REQ-CUS-02 |
| Estimate | Number | Story points: 1, 2, 3, 5, 8 |

The Owner role field shows which role owns the issue; the GitHub Assignee field holds the actual member.

## 5. Labels

| Label | Use |
|---|---|
| frontend | UI screens and components |
| backend | API routes, server logic, scheduled jobs |
| database | Tables, RLS, migrations, seed data |
| docs | Documentation, diagrams, reports |
| testing | Test cases, UAT, regression |
| bug | Defects found in testing |
| priority: M, priority: S, priority: C | MoSCoW priority |
| blocked | Waiting on another issue |

## 6. Milestones and Periods

Create one milestone per sprint: Sprint 0 to Sprint 8, each with its end date. Every issue gets the milestone of its sprint. The grading period is stored in the Period field.

| Period | Weeks | Sprints / Milestones | Issues |
|---|---|---|---|
| Prelim | 1-6 | Sprint 0, Sprint 1, Sprint 2 | FF-01 to FF-29 |
| Midterm | 7-10 | Sprint 3, Sprint 4 | FF-30 to FF-48 |
| Pre-Final | 11-14 | Sprint 5, Sprint 6 | FF-49 to FF-68 |
| Final | 15-18 | Sprint 7, Sprint 8 | FF-69 to FF-84 |

## 7. Issue Template

Save this as .github/ISSUE_TEMPLATE/task.md. Every issue follows it, so the goal, checklist, owner, and week are always visible.

```
---
name: Task
about: A sprint task
title: "FF-XX: Title (REQ-XXX-00)"
labels: ""
---

## Goal
One sentence: what this issue delivers and who it is for.

## Acceptance criteria
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## References
REQ-XXX-00 (SRS section X.X)

## Depends on
FF-XX (or None)

**Owner:** FE Lead / BE Lead / Support Dev / PM
**Planned:** Week X (Sprint X, Period)
**Branch:** `feature/short-name`, pull request into `dev`, reviewed by a teammate.
```

## 8. Views

| View | Layout | Setup |
|---|---|---|
| Sprint Board | Board | Group by Status; filter to the current Sprint |
| Backlog | Table | Group by Sprint; sort by Week |
| My Items | Table | Filter to the assignee |
| By Owner | Board | Group by Owner role; filter to the current Sprint |
| Roadmap | Roadmap | Group by Period; use Sprint as the date field |
| Priority | Table | Group by Priority; filter to Must |

## 9. Automation

Open Workflows in the project and enable:

- Item added to project: set Status to Backlog.
- Pull request linked to an issue: set Status to In Review.
- Pull request merged: set Status to Testing.
- Item closed: set Status to Done.
- Auto-archive items: archive Done items older than 14 days after each sprint review.

## 10. Creating the 84 Issues

Create them in order so the AY numbers match the backlog. Each issue is created by copying its block from the Sprint Backlog into a new issue from the template, then setting its fields.

To create an issue manually: open New issue, choose the Task template, paste the title and body, then set Assignee, Labels, Milestone, and (in the project) Sprint, Week, Period, Owner role, Track, Priority, Requirement ID, and Estimate.
