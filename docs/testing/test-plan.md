# FindFIX Software Testing Plan

**Owner:** Project Manager | **Support:** all developers (test cases for their own modules)

## 1. Scope
Functional requirements REQ-* and non-functional requirements SEC-*, PER-*, USE-*, REL-* in the [SRS](../srs.md).

## 2. Test levels
| Level | Who | When |
|---|---|---|
| Developer test (local, own role account, mobile width) | Issue owner | Before opening a PR |
| PR review test | Reviewer | In Review |
| Acceptance check (issue checklist) | PM / tester | Testing column, after merge into `dev` |
| Integration / regression | PM + team | End of each sprint and before every release |
| User Acceptance Test (UAT) | ≥5 customers, ≥3 technicians | Sprint 8 (Week 17) |

## 3. Test accounts
Created in FF-17. One account each for Customer, Technician, Coordinator, and Admin (credentials kept by the PM, never committed).

## 4. Entry and exit criteria
- **Entry:** the issue is merged into `dev`, and CI is green.
- **Exit (issue):** every acceptance criterion is ticked; no open high-severity bug.
- **Exit (release):** 100% of Must test cases pass, and RLS is tested on every table.

## 5. Test case files
One file per module in this folder, based on [test-cases-template.md](test-cases-template.md):
`auth.md`, `booking.md`, `dispatch.md`, `job-lifecycle.md`, `payments.md`, `warranty-ratings.md`, `ai-assist.md`, `subscriptions.md`, `admin.md`, `security-rls.md`.

## 6. Defects
Log every defect as a GitHub issue with the **Bug** template (label `bug`). Severity: High (blocks a flow or a security problem), Medium, or Low.
