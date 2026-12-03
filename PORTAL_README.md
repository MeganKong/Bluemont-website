# Volunteer portal: officer guide

## What it is today: a prototype
The screens at `/portal` and `/admin` work, but what you click is saved **only in
your own browser**. Other people don't see it. Nothing is emailed or charged.

## Try it on your computer
```bash
npm install                      # first time only
PORTAL_PREVIEW=1 npm run dev     # no sign-in needed
```
Open http://localhost:3000/portal (volunteers) or /admin (officers).
"Reset sample" at the top starts over. Only one `npm run dev` can run per
folder: if it complains, stop the old one with Ctrl+C.

Preview mode only works on your computer. The shelter form doesn't save in
preview mode. Other forms on the site (contact, sign-up) still use the real
database.

## Officer tabs
| Tab | What you do |
|---|---|
| Kits out | Nudge, add a week, reassign, collect, mark donated |
| Kit requests | Packed, then Mark received |
| Shelter requests | Change the status |
| Rewards to send | Sent |
| Messages | Reply, close, mark calls done |
| Community review | Approve or hide posts and replies |
| Write a notification | Drop-off day, fundraiser, event or message |

## Set up a test database
1. Create a second Supabase project, `bluemont-dev`.
2. Put its address and publishable key in `.env.local`.
3. `npx supabase link --project-ref <the new project's ref>` then
   `npx supabase db push`.
4. For sample people, open `supabase/seed.sql`, delete the "raise exception"
   block, and run it in that project's SQL editor. **Never on the live project.**

**Still to build before real use:** the portal screens need to read and write
that database instead of the browser (`src/lib/volunteer/store.ts`), plus the
database functions that check each volunteer action, and photo storage.

## Putting it live (not yet)
Merging to `main` publishes the site. Before that:
- Test the two `*_portal_*.sql` files on `bluemont-dev`, then apply them.
- Merging changes the live sign-up page (chapter and under-13 questions) and the
  shelter form (more questions).
- Decide the under-13 policy and get a legal check on parent consent.
- Videos: approved by Megan (2 December 2026).

## Records you might need (after the database is connected)
In the Supabase SQL editor, signed in as an officer's app, or by an officer
function:
- Parent said yes: `record_parent_consent('<volunteer id>')`
- Turn an account off or on: `set_account_active('<volunteer id>', false)`
- Make someone an officer or chapter lead: Table Editor > `user_roles`.

## Settings
- Points, levels, kit days: `src/lib/volunteer/config.ts`
- Projects, videos, step times: `src/lib/volunteer/projects.ts`
- Donations: `PAYMENTS.md`

## Placeholders to fill
Kit cost, fundraiser goal, payment provider, reward costs, chapter list,
help-topic routing, drop-off times and places, email provider.
