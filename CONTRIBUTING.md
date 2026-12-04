# Contributing to FindFIX

Read the full [Developer Guide](docs/developer-guide.md) before your first task. The short version:

- Every task is an issue on the **FindFIX Sprint Board**. Read its Goal, Acceptance criteria, and Depends on. If a dependency is not Done, tell the Project Manager.
- Never write code on `main` or `dev`. Branch from the latest `dev` (`git checkout dev && git pull origin dev`). Name the branch `feature/…`, `fix/…`, or `docs/…`.
- Commit prefixes: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`.
- Open the pull request into `dev` with `Closes #<number>`, fill in the checklist, and ask a teammate to review. Do not merge your own pull request.
- Never commit `.env.local` or any key. The `service_role` key and `AI_API_KEY` are used only in server code.
- Every new table has Row Level Security enabled and tested for each role. Database changes go in a new file in `supabase/migrations/` (for example `0007_create_jobs.sql`) with a rollback note. Never edit an old migration.
- Use TypeScript types from `types/` and do not use `any` for database data. Data access goes through `lib/`.
