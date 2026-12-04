## Release: <Prelim prototype | R1 | R2 | R3 | Final>

**Merges:** `dev` → `main` (Project Manager only) | **Week:** X | **Sprints included:** X-Y

### Issues in this release
- #  FF-XX

### Database migrations
- `supabase/migrations/00XX_....sql` (rollback: ...)

### Release checklist (docs/pm/release-checklist.md)
- [ ] All release issues Done
- [ ] CI green on `dev`
- [ ] Regression test passed for Customer, Technician, Coordinator, Admin
- [ ] RLS tested per role
- [ ] No secrets; Vercel env vars checked
- [ ] Test results saved in `docs/testing/`
