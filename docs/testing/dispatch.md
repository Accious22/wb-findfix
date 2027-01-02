# Test Cases: Technician Onboarding and Dispatch

**Related issues:** FF-30 (#30) to FF-38 (#38), FF-39 (#39) | **Requirements:** REQ-TEC-01, REQ-TEC-02, REQ-TEC-03, REQ-COR-01, REQ-COR-02, REQ-BKG-02, REQ-BKG-03, REQ-BKG-04, REQ-BKG-05, BR-06, SEC-02, SEC-05, SEC-07, REL-02, ETH-02, ETH-04 | **Tested on:** _to fill_ | **Tester:** _to fill_ | **Date:** _to fill_

Outline written at the Sprint 3 kickoff (January 2, 2027). Each case becomes Pass or Fail when its issue is merged. The test scripts follow the Sprint 2 pattern: they create their own users and data and delete them at the end.

PM decisions that affect these cases (January 2, 2027, on #35 and #37):
1. `jobs.technician_id` and `availability_slots.technician_id` point to `technicians(id)` from FF-35 on.
2. FF-37 creates `dispatch_offers`.
3. Offers expire through Supabase pg_cron every minute.
4. The test technician is seeded as Approved, with every skill and every barangay.

## Technician records and documents (FF-35; SEC-02, SEC-07, BR-06)
| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-DSP-01 | SEC-02 | Technician | Read another technician's record, skills, and areas | 0 rows | | | |
| TC-DSP-02 | SEC-02 | Coordinator, Admin | Read all technicians | All rows | | | |
| TC-DSP-03 | SEC-02 | Customer, Anonymous | Read technicians | 0 rows | | | |
| TC-DSP-04 | BR-06 | Technician | Set a home barangay outside their service areas | Refused | | | |
| TC-DSP-05 | SEC-07 | Anyone | Open a document by its public URL | Refused (HTTP 400 or 404) | | | |
| TC-DSP-06 | SEC-07 | Technician | Open another technician's document through a signed URL request | Refused | | | |
| TC-DSP-07 | SEC-07 | Coordinator | Open an applicant's document | Signed URL that expires | | | |
| TC-DSP-08 | PM decision 1 | Customer | Book after the foreign key change | Booking works; the ticket is created (same as TC-BKG-10) | | | |

## Application and vetting (FF-30, FF-31; REQ-TEC-01, REQ-COR-01)
| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-DSP-09 | REQ-TEC-01 | Applicant | Submit skills, areas, home barangay, experience, and an ID | Application Pending | | | |
| TC-DSP-10 | SEC-07 | Applicant | Upload a .exe, and a file over the size limit | Both refused with a clear message | | | |
| TC-DSP-11 | REQ-COR-01 | Coordinator | Approve an application | Technician Active; change audited | | | |
| TC-DSP-12 | REQ-COR-01 | Coordinator | Reject without a reason, then with one | First refused; second saved, reason shown to the applicant | | | |
| TC-DSP-13 | REQ-COR-01 | Coordinator | Suspend, then reactivate | Suspended technicians are never matched; reactivated ones are | | | |
| TC-DSP-14 | SEC-05 | Technician, Customer | Approve an application | Refused | | | |

## Availability (FF-32; REQ-TEC-02)
| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-DSP-15 | REQ-TEC-02 | Technician | Add Tuesday 08:00-12:00 | Slots 08:00 and 10:00 open on Tuesdays | | | |
| TC-DSP-16 | REQ-TEC-02 | Technician | Block a date | No slots for that technician on that date | | | |
| TC-DSP-17 | REQ-TEC-02 | Technician | Reload the calendar | Saved windows and blocked dates still shown | | | |

## Matching (FF-36; REQ-BKG-02, BR-06, ETH-04)
Expected values from SRS Section 4.1 (weekly cap 10):

| TC ID | Technician (SRS 4.1) | P | R | W | A | Expected score | Actual | Status |
|---|---|---|---|---|---|---|---|---|
| TC-DSP-18 | 1 | 1.0 | 0.875 | 0.8 | 0.9 | 0.9125 | | |
| TC-DSP-19 | 2 | 0.5 | 1.0 | 1.0 | 1.0 | 0.8000 | | |
| TC-DSP-20 | 3 | 1.0 | 0.5 | 1.0 | 1.0 | 0.8500 | | |
| TC-DSP-21 | 4 | 1.0 | 1.0 | 0 | 0.8 | 0.7800 | | |
| TC-DSP-22 | 5 | 1.0 | 0.75 | 0.5 | 0.8 | 0.8050 | | |
| TC-DSP-23 | 6 | 1.0 | 0.5 | 0.9 | 0.6 | 0.7900 | | |
| TC-DSP-24 | 7 | 0 | 1.0 | 1.0 | 1.0 | 0.6000 | | |

| TC ID | Requirement | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|
| TC-DSP-25 | BR-06 | Rank all seven | Order 1, 3, 5, 2, 6, 4, 7; top three offered: 1, 3, 5 | | | |
| TC-DSP-26 | BR-06 | Tie at 0.8050 with R 0.75 and 0.6 | The technician with R = 0.75 ranks first | | | |
| TC-DSP-27 | BR-06 | Tie on score and R | Fewer jobs this week first, then earlier approval date | | | |
| TC-DSP-28 | BR-06 | Technician without the skill, outside the barangay, busy, or not Active | Never in the list | | | |
| TC-DSP-29 | ETH-04 | Inspect the function's inputs | Only P, R, W, A and the hard filters; no demographic fields | | | |
| TC-DSP-30 | REQ-BKG-01 | A slot where only ineligible technicians are free | Not offered in the booking wizard | | | |

## Offers, expiry, and escalation (FF-37, FF-33; REQ-BKG-03, REQ-BKG-04, REQ-TEC-03, REL-02)
| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-DSP-31 | REQ-BKG-03 | System | A new booking | Offer to the top-ranked technician, expiring in 15 minutes | | | |
| TC-DSP-32 | REQ-TEC-03 | Technician | Open the offer inbox at 375 px | Job summary, schedule, barangay, price, countdown; no commission (ETH-02) | | | |
| TC-DSP-33 | REQ-BKG-03 | Technician | Accept | Job Assigned; history and audit written | | | |
| TC-DSP-34 | REQ-BKG-03 | Technician | Decline | Offer goes to the next technician | | | |
| TC-DSP-35 | REQ-BKG-03 | System | Let an offer expire | pg_cron marks it expired; next technician offered | | | |
| TC-DSP-36 | REQ-BKG-04 | System | Three failed offers | Job Escalated; shown on the dispatch board | | | |
| TC-DSP-37 | REL-02 | System | Run the expiry function twice in a row | Same result as once: no extra offer, no skipped technician | | | |
| TC-DSP-38 | REQ-TEC-03 | Technician | Accept an expired offer | Refused by the database | | | |
| TC-DSP-39 | SEC-02 | Technician | Read another technician's offers | 0 rows | | | |

## Double-booking (FF-38; REQ-BKG-05)
| TC ID | Requirement | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|
| TC-DSP-40 | REQ-BKG-05 | Assign a technician two overlapping jobs | Second refused by the database | | | |
| TC-DSP-41 | REQ-BKG-05 | Two accepts in parallel for overlapping jobs | Exactly one succeeds | | | |
| TC-DSP-42 | REQ-BKG-05 | Cancelled job in the same slot | Does not block a new assignment | | | |

## Dispatch board (FF-34; REQ-COR-02)
| TC ID | Requirement | Role | Steps | Expected result | Actual result | Status | Date |
|---|---|---|---|---|---|---|---|
| TC-DSP-43 | REQ-COR-02 | Coordinator | Open the board | Unassigned, escalated, and at-risk jobs listed separately | | | |
| TC-DSP-44 | REQ-COR-02 | Coordinator | Assign an escalated job manually | Only eligible technicians offered; job Assigned; audited | | | |
| TC-DSP-45 | REQ-COR-02 | Coordinator | Reassign an assigned job | Old technician released; history written | | | |
| TC-DSP-46 | SEC-05 | Technician, Customer | Open the board | Redirected to their own dashboard | | | |

## Recruitment checklist (FF-39)
Target: at least 5 technicians apply through the FF-30 form during Sprint 3 (8 to 10 preferred), covering every active category in the live catalog (January 2, 2027) and every active barangay.

| # | Category needed | Barangays | Source (referral, barangay hall, online group) | Contacted | Applied | Approved |
|---|---|---|---|---|---|---|
| 1 | Aircon Cleaning | | | | | |
| 2 | Plumbing | | | | | |
| 3 | Electrical Repair | | | | | |
| 4 | Computer Troubleshooting | | | | | |
| 5 | Any (second technician for the busiest category) | | | | | |

Before contacting anyone, confirm consent for storing their ID documents (SEC-07, data privacy) and explain the commission and weekly settlement. Record names in this file only with their consent; otherwise use initials.

## Run log
| Date | Script | Result | Build |
|---|---|---|---|
