# Test Accounts and Seed Data

**Issue:** FF-17 (#17) | **Requirements:** REQ-ADM-01, REQ-ADM-03, REQ-ADM-07 | **Needs:** migrations `0001` and `0002` applied

The team tests with the same catalog and one account per role. This page says how to load them. It never lists passwords.

| Part | File | How it runs |
|---|---|---|
| Barangays, neighbor pairs, categories, services, tiers | `supabase/seed.sql` | Supabase SQL Editor |
| One account per role | `scripts/supabase/seed-test-accounts.mjs` | `node` on your computer, with `.env.local` |

Both are safe to run more than once. They skip what already exists and never overwrite changes the Admin made in the app.

## 1. Seed data (SQL Editor)

1. Supabase dashboard → FindFIX project → **SQL Editor** → **New query**.
2. Paste all of `supabase/seed.sql` and click **Run**.
3. The check at the end should show `areas 18, categories 4, services 4, tiers 9`. `adjacency_rows` is 0 until the neighbor pairs are confirmed (below).

What it loads:

- **18 barangays of Cabuyao, Laguna:** Baclaran, Banay-Banay, Banlic, Bigaa, Butong, Casile, Diezmo, Gulod, Mamatid, Marinig, Niugan, Pittland, Pulo, Sala, San Isidro, Poblacion Uno, Poblacion Dos, Poblacion Tres.
- **Catalog:** the same 4 categories, 4 services, and 9 tiers as `lib/mock-data.ts`, so screens look the same before and after they switch to live data. Electrical Repair has an 18 percent commission; the others use the default (BR-02). Warranty days use the BR-03 defaults (7, 14, 30). Prices are placeholders until the Admin sets the real catalog (FF-22).

### To confirm by the team

- **Barangay names:** the list and spelling, especially the three Poblacion barangays.
- **Neighbor pairs (BR-06 proximity):** the list in `seed.sql` is empty on purpose. A wrong pair gives a technician a proximity score they should not get. Add each checked pair once, as `array['Pulo', 'Banlic'],`, and the trigger from `0002` stores the other direction. A misspelled name stops the whole seed and nothing is saved.

## 2. Test accounts (your computer)

1. In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (ask the Project Manager).
2. Optional: choose the passwords by setting `TEST_CUSTOMER_PASSWORD`, `TEST_TECHNICIAN_PASSWORD`, `TEST_COORDINATOR_PASSWORD`, and `TEST_ADMIN_PASSWORD` (12 characters or more). If one is empty, a strong password is generated for that new account and printed once.
3. Run `npm install` once, then:

   ```bash
   node scripts/supabase/seed-test-accounts.mjs
   ```

4. Every line should start with `OK`. Copy any generated passwords to the team's private channel or a password manager.

| Role | Email | Name | Notes |
|---|---|---|---|
| Customer | test.customer@example.com | Test Customer | Barangay Pulo (run the seed data first) |
| Technician | test.technician@example.com | Test Technician | Role only. Skills, service areas, and approval come with the technician tables (FF-35). |
| Coordinator | test.coordinator@example.com | Test Coordinator | |
| Admin | test.admin@example.com | Test Admin | |

The emails use `example.com`, so no real inbox gets mail and password reset by email does not work for these accounts. To change a password, set it in `.env.local` and run the script again.

## Rules

- **Never commit passwords** or paste them in issues, pull requests, or screenshots. `.env.local` is ignored by Git.
- These accounts and this catalog are for development and testing. Production gets the Admin's real catalog and real accounts (FF-81).
- Undo steps for the seed data are in the comment at the top of `supabase/seed.sql`.
