# Volunteer portal: officer guide

## What it is today
**Signed in**, the portal saves to the database once both newest `*_portal_*.sql`
files (`steps_and_kits`, `comms_and_community`) and `challenges` are applied; until then it
stays in practice mode. **In preview mode** everything is practice, kept in one
browser. Nothing is emailed or charged. Still not built: email sending and real
payments.

**Ages:** sign-up asks for a birthday to work out the age; the birthday is not
saved. Volunteers must be 8 or older. Under 13s can use the portal only after an
officer records a parent's permission under **Accounts & parent permission**.
Officers see a banner on `/admin` when someone is waiting, and **Email the
parent** opens a ready-written request in their own email app. Only record a
yes after the parent replies, and keep the reply.

**Learning pages:** beginners start at `/portal/skills`; intermediate and
advanced volunteers start at the map, `/portal/learn`.

**Photos** are private to the volunteer and officers. A community photo is shown
to signed-in volunteers only after an officer approves it.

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

## Officer tabs (`/admin`)
| Tab | What you do |
|---|---|
| Post an announcement | Drop-off day, fundraiser, event or message: everyone, a chapter or one person |
| Kits out | Nudge, add a week, reassign, collect, mark donated |
| Kit requests | Packed, then Mark received |
| Shelter requests | Change the status |
| Rewards to send | Sent |
| Messages | Reply, close, mark calls done |
| Community review | Approve or hide posts and replies, answer questions |
| Kit materials | Edit what each project's kit lists |
| Rewards shop | Add rewards, change points, hide |
| Resources | Share tips, videos and patterns |
| Challenges | Start or end a monthly challenge, mark who finished, award mentor points |
| Accounts & parent permission | Record a parent's yes, switch accounts off |

Only officers can change things. Chapter leads can look at their chapter's kits.

## Set up a test database
1. Create a second Supabase project, `bluemont-dev`.
2. Put its address and publishable key in `.env.local`.
3. `npx supabase link --project-ref <the new project's ref>` then
   `npx supabase db push`.
4. For sample people, open `supabase/seed.sql`, delete the "raise exception"
   block, and run it in that project's SQL editor. **Never on the live project.**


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
