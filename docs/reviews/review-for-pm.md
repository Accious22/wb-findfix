# FindFIX Review Brief for the Project Manager's Claude Code

> **How to use (for the PM):** Pull the branch `docs/review-brief`
> (`git fetch origin` then `git checkout docs/review-brief`). Open Claude Code in the
> `wb-findfix` folder and type:
>
> `Read docs/reviews/review-for-pm.md and follow its instructions.`

> **If the PM only says "review this":** the review the PM wants is a check of the findings below
> against the actual repository. It is not a critique of how this brief is written. Follow the
> steps in "Instructions for Claude".
>
> **If you are not inside the `wb-findfix` repository** (for example, the file was attached from
> Downloads): ask the PM where their local clone is. If they have none, offer to clone it with
> `gh repo clone Accious22/wb-findfix`. Do this before verifying anything. If you can't reach the
> repo at all, review the findings against the documents only. Mark everything that needs the
> repo or GitHub as **Not verified (no repo access)**. Do not guess.

---

## Instructions for Claude

You are helping the Project Manager (GitHub: `Accious22`) of FindFIX, a 4-person BS Computer
Science capstone project. The project uses Next.js, Supabase, and Vercel, with Agile Scrum over
18 weeks.

The Support Developer (`brtbrt123`) reviewed the repository, the 84 GitHub issues, and the
documentation on 2026-12-05. The findings below came from that review. Your job:

1. **Verify every finding yourself.** Do not trust this file. For each item, run the checks given
   (or better ones), then mark it **Confirmed**, **Partly true**, or **Not confirmed**, with the
   evidence: file and line, issue number, or command output. If the repo changed since 2026-12-05,
   say so.
2. **Do not change anything** without the PM's explicit approval. That includes files, issues,
   labels, assignees, the project board, and settings. This is a review, not a fix.
3. **Report to the PM** in the format given at the end. Be direct and neutral. The goal is to fix
   the plan early, not to assign blame.
4. Add any new problem you notice while verifying, marked as **New**.

Useful sources:
- `docs/srs.md`, `docs/project-plan.md`, `docs/kanban-setup.md`, `docs/sprint-backlog.md`
- `scripts/github/issues.json`: the source of all 84 issues, with fields `key`, `owner`,
  `sprint`, `estimate`, `requirementIds`, `criteria`
- `scripts/github/team.json`, `scripts/github/assign-issues.mjs`
- `.github/workflows/ci.yml`, `package.json`, `app/api/ai/assess/route.ts`
- GitHub: `gh issue list -R Accious22/wb-findfix --state all --limit 200 --json number,title,assignees,labels,milestone`

Line numbers below were correct on `dev` at commit `1278b2c`. Search by text if they have moved.

---

## Findings to verify

Severity: **High** blocks work or grading. **Medium** should be fixed soon. **Low** is minor.

### A. Repository and team setup

**A1 (High). The FE Lead and BE Lead may not be collaborators yet.**
At review time, the Support Dev got `403 Must have push access` on the collaborators API. The
Support Dev has since accepted the invite and now has push access. Check the other two members.
- Verify: `gh api repos/Accious22/wb-findfix/collaborators --jq '.[].login'` and
  `gh api repos/Accious22/wb-findfix/invitations --jq '.[].invitee.login'`. Compare with
  `scripts/github/team.json` (`vien-hub`, `vhsronn`, `brtbrt123`).

**A2 (High). Only the PM is assigned to issues; about 70 issues have no assignee.**
- Verify: `gh issue list -R Accious22/wb-findfix --search "no:assignee" --limit 200 --json number --jq length`.
- Likely fix: once invites are accepted, run `node scripts/github/assign-issues.mjs`.

**A3 (Medium). Old documentation copies still use the name AYOSNA.**
Team members have .docx copies naming the project "AYOSNA", with ticket format `AYO-YYYY-NNNNNN`
and issue keys `AY-01..84`. The repo uses FindFIX, `FIX-YYYY-NNNNNN` (`docs/srs.md` line 39),
and `FF-01..84`.
- Verify: `grep -rn "AYOSNA\|AYO-" docs/` should return nothing. Ask the PM to confirm that
  FindFIX and `FIX-` are final, and to tell the team to stop using the AYOSNA copies.

**A4 (Low). Issue titles skip the `(REQ-…)` suffix the template requires.**
`docs/kanban-setup.md` line 81 says titles follow `"FF-XX: Title (REQ-XXX-00)"`. Issues that
have a requirement ID do not include it, e.g. #20 "FF-20: Booking wizard".
- Verify: compare titles with `requirementIds` in `issues.json`. Check whether the board's
  Requirement ID field holds the value instead. If it does, this is a style issue only.

**A5 (Low). 17 issues have an empty `requirementIds`.**
Examples: FF-01..04, FF-06, FF-12, FF-14, FF-29, FF-39, FF-48, FF-68, FF-79, FF-82..84.
FF-14 (schema v1) should at least list SEC-02.
- Verify: count entries in `issues.json` where `requirementIds` is empty.

**A6 (Medium). There is no test runner, and CI runs no tests.**
`package.json` has no `test` script. `.github/workflows/ci.yml` runs only lint, typecheck, and
build. `docs/project-plan.md` (Testing and Quality Plan, around lines 263–264) promises logic
tests and RLS tests per role, and the Definition of Done requires RLS tests.
- Verify: read both files.

**A7 (Low). The AI kill switch is an env var, but the SRS requires an Admin kill switch.**
`app/api/ai/assess/route.ts` checks `process.env.AI_ENABLED`. REQ-AI-07 (`docs/srs.md`
line 188) says the Admin has a kill switch. An env var needs a redeploy to change.
- Suggestion: when FF-67 is built, read the flag from the `app_settings` table.

### B. SRS requirements with no issue

For each ID, search `issues.json` and the GitHub issues. Zero hits means it is missing.

- **B1 (Medium). REQ-AUTH-04, password reset by email.** SRS line 107; traceability puts it in S7.
- **B2 (Low). REQ-BKG-07, technician arrival window.** SRS line 162.
- **B3 (Medium). USE-02, booking in 5 steps or fewer.** SRS line 268. Should be an acceptance
  criterion on FF-20.
- **B4 (Medium). ETH-01, address, phone, and photos visible only to job parties.** SRS line 274.
  Needs an RLS and storage-policy test task.
- **B5 (Low). ETH-02, data minimization.** SRS line 275.

### C. Requirements only half covered

**C1 (High). REQ-ADM-01: no issue for an Admin user-management screen** (create, update,
deactivate accounts). It maps only to FF-17, which is seed data and test accounts. SRS line 146.

**C2 (Medium). REQ-SUB-01 / REQ-ADM-07: no Admin screen to define subscription plans.** FF-22
covers the catalog and service areas only. FF-75 covers tables only.

**C3 (Medium). REQ-SUB-04: no Coordinator screen to tag invoices Paid or Overdue.** FF-76 is
backend only.

**C4 (Low). REQ-AI-04 / REQ-AI-05: no issue clearly owns "flag the job for Coordinator review"
or "mark the job Urgent".** Check the criteria of FF-60, FF-62, and FF-67.

**C5 (Medium). REQ-CUS-07 reschedule: FF-41 is UI only.** Check whether FF-47 or any backend
issue handles re-matching after a reschedule.

### D. Owner conflicts between the plan and the issues

**D1 (Medium). FF-28, login lockout and rate limiting.** The issue owner is Support Dev.
`docs/project-plan.md` line 155 gives it to the BE Lead in Sprint 2.

**D2 (Medium). FF-67, AI limits, logging, and kill switch.** The issue owner is BE Lead.
`docs/project-plan.md` line 211 gives the whole AI route to the Support Dev in Sprint 6.

- Verify: `owner` of FF-28 and FF-67 in `issues.json` vs the plan rows. They look swapped. The
  PM should pick one owner for each.

### E. SRS content weaknesses

**E1 (Medium). The table count is wrong, and some needed tables are missing.**
`docs/srs.md` line 230 says "25 to 28 tables". The list on lines 232–242 has 31. Missing tables:
- subscription invoices, needed by REQ-SUB-04
- barangay adjacency, needed by the BR-06 "neighboring barangay = 0.5" score
- login attempts, needed by SEC-03, since Supabase Auth has no built-in lockout with backoff
- Verify: count the tables and search the SRS for each missing concept.

**E2 (High). The BR-06 matching score is not fully defined** (`docs/srs.md` line 205). It does
not specify:
- how average rating (0–5) is scaled to 0–1
- what "low workload this week" means as a number
- how the acceptance rate is computed
- the score for a new technician with no ratings

FF-36 (matching function) cannot be implemented consistently or unit-tested until these are
decided.

**E3 (Medium). Who approves technicians is contradictory.** REQ-AUTH-01 (line 104) says the
Admin creates or approves technician accounts. REQ-TEC-01 (line 126) says technicians apply.
REQ-COR-01 (line 137) says the Coordinator approves applications. Pick one flow.

**E4 (Medium). The job lifecycle has gaps** (lines 202–223). Check whether the SRS answers each
question:
- Is there a Rescheduled status?
- Which status follows a rejected change order?
- How is a cancellation fee paid, and does commission apply to it?
- Does the warranty start at Completed or at Confirmed?

**E5 (Medium). No timezone is stated.** `grep -n -i "timezone\|manila\|utc" docs/srs.md`
returns nothing. This affects time slots, the 24-hour cancellation rule, the 48-hour
auto-confirm, and the 15-minute offer window.

**E6 (Low). Some requirements cannot be measured.** PER-01 (line 260) says "standard broadband",
with no speed or test tool. REQ-SUB-03 (line 176) says "a set number of days", with no default.

### F. Infrastructure risks (check the providers' current documentation)

**F1 (High). Vercel Hobby cron may not run often enough for 15-minute offer expiry.**
SRS line 96 allows "Vercel Cron or Supabase pg_cron". REQ-BKG-03 needs offers to expire after
15 minutes.
- Verify: check the current Vercel Hobby cron limits
  (https://vercel.com/docs/cron-jobs/usage-and-pricing). If Hobby allows only about one run per
  day, choose Supabase `pg_cron`, or expire offers when they are read. Decide before Sprint 3.

**F2 (Medium). The 20-second AI timeout may exceed the Vercel function's default duration.**
- Verify: check https://vercel.com/docs/functions/configuring-functions/duration for Hobby. If
  needed, set `export const maxDuration` in `app/api/ai/assess/route.ts`.

**F3 (Medium). Supabase free projects pause when inactive.**
- Verify: check Supabase's current free-tier pausing policy. Plan for it before demos and UAT.

### G. Plan and schedule weaknesses

**G1 (Medium). The BE Lead is overloaded.** Story points by owner from `issues.json`: BE Lead
about 140, FE Lead about 97, Support Dev about 94, PM about 63. The BE Lead has 18–24 points in
every sprint from S1 to S7.
- Verify: sum `estimate` per `owner` in `issues.json`. Consider moving backend tasks that fit the
  Support Dev's role (for example notifications or email, FF-46 and FF-74) to them.

**G2 (Medium). There is no schedule buffer.** The feature freeze is at the end of Week 16, and
Sprint 8 holds only UAT, bug fixes, and documentation (`docs/project-plan.md` around line 231).
Any Sprint 7 slip cuts into UAT.

**G3 (Medium). Technician recruiting has no real backup.** UAT needs at least 3 real
technicians. The only mitigation listed is "test accounts" (plan lines 170 and 278), and test
accounts do not count as real users for UAT.

**G4 (Low). The Definition of Done requires RLS tests, but no RLS test method is chosen.**
Search the docs for "pgTAP" or "supabase test". Pair this with A6.

---

## Report format for the PM

Reply to the PM with:

1. **Summary:** 3–5 sentences on the overall health of the docs and the repo.
2. **Verification table:** one row per item, with columns ID | Severity | Status (Confirmed,
   Partly true, Not confirmed, New) | Evidence | Suggested action.
3. **Decisions only the PM can make**, as a short numbered list. For example: confirm the name and
   ticket prefix (A3), choose the technician approval flow (E3), settle the owners of FF-28 and
   FF-67 (D1, D2), define the BR-06 normalization (E2), and choose the scheduler (F1).
4. **Proposed changes:** new issues to create (C1, C2, C3, B1, ...) and SRS edits. Draft them,
   but **do not create or edit anything** until the PM approves each one.
