# FindFIX

**Verified On-Demand Home and Tech Repair Concierge.** A web marketplace that connects homeowners, dorm tenants, landlords, and small offices with pre-vetted local technicians. It offers fixed upfront prices, rule-based dispatch, digital job tracking with proof photos, ratings, a service warranty, and maintenance subscriptions.

Pamantasan ng Cabuyao (PnC), BS Computer Science. Agile Scrum: 18 weeks, nine 2-week sprints.

| | |
|---|---|
| Stack | Next.js (TypeScript, App Router), Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, Realtime), Vercel |
| Roles | Customer, Technician, Coordinator, Admin |
| Board | GitHub Project **FindFIX Sprint Board** (issues FF-01 to FF-84) |

## Getting started

Prerequisites: Node.js (LTS), Git, VS Code.

```bash
git clone https://github.com/<owner>/wb-findfix.git
cd wb-findfix
npm install
cp .env.example .env.local   # ask the Project Manager for the values
npm run dev                  # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `npm run dev` | Local development server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run build` | Production build (what Vercel runs) |

## Folder structure

```
app/
  (auth)/login, register          Login and registration pages
  (modules)/customer/             Customer portal
  (modules)/technician/           Technician module
  (modules)/coordinator/          Coordinator module
  (modules)/admin/                Admin module
  api/ai/assess/route.ts          Server-side AI route
components/ui/                    Reusable UI (buttons, tables, forms, badges, modals)
lib/
  supabase.ts                     Browser Supabase client (anon key)
  supabase-server.ts              Server Supabase client
  utils.ts                        Formatting helpers (dates, currency)
  dispatch.ts                     Matching and dispatch helpers
  notify.ts                       Notification helpers
  mock-data.ts                    Shared mock data used until a screen is connected
types/                            TypeScript types for database tables
supabase/migrations/              One SQL file per database change
docs/                             Project documents, test plan, test results, manuals
scripts/github/                   GitHub repository and project board setup
```

Work only inside the folder of your assigned module, plus the shared folders when the issue says so.

## How we work

1. Pick an issue assigned to you from **Ready** on the Sprint Board and move it to **In Progress**.
2. Branch from the latest `dev`: `feature/<short-name>`, `fix/<short-name>`, or `docs/<short-name>`.
3. Commit with a prefix: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`.
4. Open a pull request into `dev` with `Closes #<number>`. A teammate reviews it; the author never merges their own.
5. After the merge the issue moves to **Testing**, and then to **Done** once its acceptance criteria are checked.

Never commit directly to `main` or `dev`. Only the Project Manager merges `dev` into `main`, and Vercel deploys `main`.

Board columns: Backlog → Ready → In Progress → In Review → Testing → Done.

## Project documents

| Document | Markdown | Original |
|---|---|---|
| Project Charter | [docs/project-charter.md](docs/project-charter.md) | [.docx](docs/source/FindFIX%20Project%20Charter.docx) |
| Software Requirements Specification | [docs/srs.md](docs/srs.md) | [.docx](docs/source/FindFIX%20SRS.docx) |
| Project Plan | [docs/project-plan.md](docs/project-plan.md) | [.docx](docs/source/FindFIX%20Project%20Plan.docx) |
| Developer Guide | [docs/developer-guide.md](docs/developer-guide.md) | [.docx](docs/source/FindFIX%20Developer%20Guide.docx) |
| Kanban Setup | [docs/kanban-setup.md](docs/kanban-setup.md) | [.docx](docs/source/FindFIX%20Kanban%20Setup.docx) |
| Sprint Backlog (FF-01 to FF-84) | [docs/sprint-backlog.md](docs/sprint-backlog.md) | [.docx](docs/source/FindFIX%20Sprint%20Backlog.docx) |
| Project Manager guide and templates | [docs/pm/README.md](docs/pm/README.md) | - |
| Testing plan and templates | [docs/testing/test-plan.md](docs/testing/test-plan.md) | - |
| Use case diagram and DFD (FF-04) | [docs/diagrams/use-case-diagram.md](docs/diagrams/use-case-diagram.md), [docs/diagrams/dfd.md](docs/diagrams/dfd.md) | - |

## Project board setup (Project Manager, once)

The script [scripts/github/setup-project.mjs](scripts/github/setup-project.mjs) applies the Kanban Setup document. It creates the `dev` branch, branch protection, labels, Sprint 0 to 8 milestones, and the **FindFIX Sprint Board** project. The project gets a Board view, Status columns, custom fields, all 84 issues, and the field values for each issue.

```bash
gh auth login --scopes "repo,project,read:org"
# optional: fill GitHub usernames per role in scripts/github/team.json
node scripts/github/setup-project.mjs --start 2026-12-07    # first day of Week 1
```

The script is safe to re-run because it skips anything that already exists. Use `--dry-run` to preview a run. At the end, the script lists the steps it cannot do through the API, such as project workflows and view grouping.

If the Sprint Backlog document changes, regenerate the issue data with:

```bash
python scripts/github/extract_backlog.py "docs/source/FindFIX Sprint Backlog.docx"
```
