// Owner: Megan. Accounts and parent permission, at "/admin/live".
//
// What this page will do:
// - Officers record a parent's permission and switch accounts off or on.
// Done when: changes here are saved in the database.
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, Skeleton, button, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { getMyRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { recordConsent, setActive } from "./actions";

// Opens the officer's own email app with the request already written. Nothing
// is sent automatically.
function askParent(email: string, child: string) {
  const subject = "Your permission for Bluemont volunteering";
  const body = `Hello,

${child} signed up to volunteer with the Bluemont Children Foundation, where volunteers learn to crochet and make plushies for children in shelters. Because they are under 13, we need your permission before they can start.

What we keep: first name, school, chapter, email, progress, messages to officers, and photos of their crochet. We don't keep their birthday. Officers review community posts before other volunteers see them.

If you agree, please reply to this email with: "I am the parent or guardian of ${child} and I give permission," plus your full name.

You can ask us to see or delete their information, or withdraw permission, at any time: support@bluemont-inc.com.

Thank you,
Bluemont Children Foundation`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const metadata: Metadata = { title: "Admin: accounts" };

export default function LivePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-6">
      <Link href="/admin" className={`${textLink} self-start py-2 text-sm`}>‹ Admin</Link>
      <h1 className={pageTitle}>Accounts and parent permission</h1>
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
  const [people, consents] = await Promise.all([
    db.from("profiles").select("id, first_name, is_under_13, parent_consent_at, deactivated_at, chapters(name)").order("created_at"),
    db.from("parental_consent_requests").select("volunteer_id, parent_email"),
  ]);
  if (people.error || consents.error) return <Card><p>Couldn&apos;t load. Refresh to try again.</p></Card>;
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
                  {waiting && parents.get(p.id) && (
                    <a href={askParent(parents.get(p.id)!, p.first_name)} className={button("secondary")}>Email the parent</a>
                  )}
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

    </>
  );
}
