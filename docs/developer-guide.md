# FindFIX Developer Guide

Project: FindFIX: Verified On-Demand Home and Tech Repair Concierge | Version: 1.0 | Audience: All four team members

This guide explains how to set up the project, where code belongs, and how to deliver work through the GitHub Project board. Follow it for every task.

## 1. First-Time Setup

Do this once.

- Install prerequisites: Node.js (LTS version), Git, and VS Code.
- Clone the repository (the Project Manager shares the exact URL):

```
git clone https://github.com/<owner>/wb-findfix.git
cd wb-findfix
```

- Install dependencies:

```
npm install
```

- Create the environment file. In the project root, create a file named exactly .env.local and ask the Project Manager for the values:

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

- Start the local server:

```
npm run dev
```

Open http://localhost:3000. The app should load.

## 2. Environment Variables and Secrets

| Variable | Where it may be used | Rule |
|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Browser and server | Safe to expose |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Browser and server | Safe only because RLS is enabled on every table |
| SUPABASE_SERVICE_ROLE_KEY | Server code only | Never in frontend code and never in a NEXT_PUBLIC_ variable |
| AI_API_KEY | Server code only (app/api/ai/) | Never in frontend code; never committed |
| AI_ENABLED | Server code | Kill switch: set to false to disable AI assist |

- .env.local is ignored by Git. Never commit it, paste it in chat, or screenshot it.
- Production values are set only in the Vercel project settings by the Project Manager.
- If a key is exposed, tell the Project Manager immediately so it can be rotated.

## 3. Folder Structure

Do not create random folders. Each module has its own folder so members do not overwrite each other's code.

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
docs/                             Test plan, test results, manuals
```

Rules:

- Work only inside the folder of your assigned module, plus shared folders when the issue says so.
- Put reusable UI in components/ui/ and import it into pages. Do not paste large UI blocks into app/.
- Data access goes through lib/, not scattered inside components.

## 4. Working with the GitHub Project

Every task is an issue on the project board. See FindFIX Kanban Setup and FindFIX Sprint Backlog for the full list.

- Open the board and choose an issue from the current sprint in Ready that is assigned to you.
- Read the Goal, Acceptance criteria, and Depends on fields. If a dependency is not Done, tell the Project Manager.
- Move the issue to In Progress.
- Create your branch and write the code (Section 5).
- Open a pull request that references the issue (Closes #<number>). The issue moves to In Review.
- After approval and merge into dev, the issue moves to Testing, then Done after the acceptance criteria are checked.

Tick the acceptance checklist in the issue as you complete each item.

## 5. The Golden Rule of Git

Never write code directly on main or dev.

- Get the latest code:

```
git checkout dev
git pull origin dev
```

- Create a branch for the issue. Naming: feature/<short-name>, fix/<short-name>, or docs/<short-name>:

```
git checkout -b feature/booking-wizard
```

- Write code, save, and test locally.
- Commit with a clear prefix (feat:, fix:, docs:, refactor:, test:):

```
git add .
git commit -m "feat: add booking wizard steps"
git push origin feature/booking-wizard
```

- On GitHub, click Compare and pull request, target dev, link the issue, and ask a teammate to review. The author does not merge their own pull request.

### Pull Request Checklist

- [ ] The branch is up to date with dev.
- [ ] Every acceptance criterion of the issue is met.
- [ ] npm run lint, npx tsc --noEmit, and npm run build pass.
- [ ] Tested with the test account of the relevant role and on a mobile-width screen.
- [ ] No secrets, no console debugging, no unused files.
- [ ] Any new table has RLS enabled and tested.

## 6. Coding and Database Rules

- Use TypeScript. Do not use any for database data; use the types in types/.
- Validate all user input on the server. Never build SQL by joining strings with user input. Use the Supabase client.
- Only the server may use the service_role key. If a feature seems to need it in the browser, redesign it.
- Every new table must have Row Level Security enabled with policies for each role that needs access. Test each role: allowed queries succeed, forbidden queries return nothing.
- Database changes are one SQL file per change in supabase/migrations/, named by order (for example 0007_create_jobs.sql), with a rollback note. Never edit an old migration; add a new one.
- After a schema change, regenerate the types and commit them.
- Show friendly messages for known errors (double booking, expired offer, invalid payment reference).
- Screens start with lib/mock-data.ts and switch to live data when the backend issue is Done. Remove sample-data labels when a screen becomes live.

## 7. Test Accounts

Test accounts for all four roles are created in Sprint 1 (issue FF-17). Use them for manual testing and record the results in docs/.

| Role | Used to test |
|---|---|
| Customer | Booking, tracking, payments, ratings, warranty, subscriptions |
| Technician | Offers, job workflow, change orders, earnings |
| Coordinator | Vetting, dispatch board, payment verification, claims |
| Admin | Users, catalog, settings, audit log, reports |

Always check that a role cannot see another role's data, and that one customer cannot see another customer's jobs.

## 8. Deployment

- Vercel deploys the live site automatically whenever code is merged into main.
- Only the Project Manager merges dev into main, after the team confirms dev is tested and working.
- If you find a bug in dev, tell the Project Manager before the merge. Do not push fixes directly to main.

| Release | Week |
|---|---|
| Prelim prototype | 6 |
| Release R1 (Midterm) | 10 |
| Release R2 (Pre-Final) | 14 |
| Release R3 (feature freeze) | 16 |
| Final deployment | 18 |
