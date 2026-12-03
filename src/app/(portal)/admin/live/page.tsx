// Owner: Megan. Officer tools that work on REAL data, at "/admin/live".
//
// What this page will do:
// - Officers manage accounts (parent consent, switch off), shelter requests
//   and notifications.
// Done when: changes here are saved in the database.
//
// Officers only. Kits, rewards, messages and community still use the
// prototype at "/admin".
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, Skeleton, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { getMyRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { chapterNames } from "@/lib/volunteer/config";
import { recordConsent, sendNotice, setActive, setRequestStatus } from "./actions";

export const metadata: Metadata = { title: "Admin: live data" };

const field = `min-h-11 w-full rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3 text-base ${focusRing}`;

export default function LivePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-6">
      <Link href="/admin" className={`${textLink} self-start py-2 text-sm`}>‹ Admin</Link>
      <h1 className={pageTitle}>Live officer tools</h1>
      <p className="text-sm text-portal-muted">Changes on this page are real and saved in the database.</p>
      <Suspense fallback={<Skeleton />}>
        <Live />
      </Suspense>
    </main>
  );
}

async function Live() {
  await connection();
  if ((await getMyRole()) !== "officer") {
    return (
      <Card>
        <p>Sign in with an officer account to use these tools.</p>
        <Link href="/sign-in?next=/admin/live" className={button("primary")}>Sign in</Link>
      </Card>
    );
  }
  const db = await createClient();
  const [people, consents, requests] = await Promise.all([
    db.from("profiles").select("id, first_name, is_under_13, parent_consent_at, deactivated_at, chapters(name)").order("created_at"),
    db.from("parental_consent_requests").select("volunteer_id, parent_email"),
    db.from("plushie_requests").select("id, organization, name, email, children, ages, city, status").order("created_at", { ascending: false }),
  ]);
  if (people.error || consents.error || requests.error) return <Card><p>Couldn&apos;t load. Refresh to try again.</p></Card>;
  const parents = new Map(consents.data.map((c) => [c.volunteer_id, c.parent_email]));

  return (
    <>
      <Card aria-labelledby="people">
        <h2 id="people" className={`${heading} text-lg`}>Accounts ({people.data.length})</h2>
        <ul className="flex flex-col divide-y divide-portal-line">
          {people.data.map((p) => {
            const chapter = (p.chapters as unknown as { name: string } | null)?.name ?? "No chapter";
            const waiting = p.is_under_13 && !p.parent_consent_at;
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <p className="text-sm">
                  <b>{p.first_name}</b> · {chapter}
                  {p.deactivated_at && " · switched off"}
                  {waiting && ` · waiting for parent (${parents.get(p.id) ?? "no email"})`}
                </p>
                <span className="flex gap-2">
                  {waiting && (
                    <form action={recordConsent}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className={button("primary")}>Parent said yes</button>
                    </form>
                  )}
                  <form action={setActive}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="active" value={p.deactivated_at ? "yes" : "no"} />
                    <button type="submit" className={button("secondary")}>{p.deactivated_at ? "Switch on" : "Switch off"}</button>
                  </form>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-portal-muted">Switching off blocks the new portal only, not the current dashboard yet.</p>
      </Card>

      <Card aria-labelledby="requests">
        <h2 id="requests" className={`${heading} text-lg`}>Shelter requests ({requests.data.length})</h2>
        {requests.data.length === 0 && <p className="text-sm">No requests yet.</p>}
        {requests.data.map((r) => (
          <form key={r.id} action={setRequestStatus} className="flex flex-wrap items-center gap-2 border-t border-portal-line pt-3">
            <input type="hidden" name="id" value={r.id} />
            <p className="flex-[1_1_240px] text-sm break-words">
              <b>{r.organization}</b> · {r.city}<br />{r.name}, {r.email} · {r.children} children ({r.ages})
            </p>
            <select key={r.status} name="status" defaultValue={r.status} aria-label={`Status for ${r.organization}`} className={`${field} w-auto!`}>
              {["new", "contacted", "scheduled", "delivered", "declined"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <button type="submit" className={button("secondary")}>Save</button>
          </form>
        ))}
      </Card>

      <Card aria-labelledby="notice">
        <h2 id="notice" className={`${heading} text-lg`}>Send a notification</h2>
        <form action={sendNotice} className="flex flex-col gap-3 text-sm font-bold">
          <label>Kind
            <select name="type" className={field}>
              <option value="drop_off">Drop-off day</option><option value="fundraiser">Fundraiser</option>
              <option value="event">Event</option><option value="message">Message</option>
            </select>
          </label>
          <label>Send to
            <select name="chapter" className={field}>
              <option value="">All volunteers</option>
              {chapterNames.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Title<input name="title" required maxLength={120} className={field} /></label>
          <label>Message<textarea name="body" required maxLength={1000} rows={3} className={`${field} py-2`} /></label>
          <button type="submit" className={button("primary")}>Send</button>
        </form>
        <p className="text-xs text-portal-muted">Saved now; volunteers will see it once the portal inbox reads the database.</p>
      </Card>
    </>
  );
}
