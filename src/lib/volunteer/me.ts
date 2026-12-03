// Owner: Megan (shared). Who is looking at the portal. Server code only.
import { connection } from "next/server";
import { tablesMissing } from "@/lib/portal/data";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";
import { isPreview } from "./preview";

export type Viewer = {
  firstName: string | null;
  role: Role | null; // null when signed out
  // "ok": can use the portal. "ask-age": hasn't answered yet.
  // "needs-consent": under 13, waiting for a parent. "off": deactivated.
  access: "ok" | "ask-age" | "needs-consent" | "off";
};

export async function getViewer(): Promise<Viewer> {
  await connection();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return { firstName: null, role: null, access: "ok" };

  const role = await roleOf(supabase, userId);
  const firstName: string | null = auth.claims.user_metadata?.first_name ?? null;

  const { data, error } = await supabase
    .from("profiles")
    .select("is_under_13, parent_consent_at, deactivated_at")
    .eq("id", userId)
    .maybeSingle();
  // Before the portal's database update is applied there are no profiles yet.
  if (error && tablesMissing(error)) return { firstName, role, access: "ok" };
  // Any other problem: don't let someone past the age check by accident.
  if (error || !data) throw new Error("Couldn't load your profile. Try again.");

  let access: Viewer["access"] = "ok";
  if (data.deactivated_at) access = "off";
  else if (data.is_under_13 === null) access = "ask-age";
  else if (data.is_under_13 && !data.parent_consent_at) access = "needs-consent";
  return { firstName, role, access };
}

// Officers and chapter leads may open /admin.
export async function canSeeAdmin() {
  if (isPreview()) return true;
  const { role } = await getViewer();
  return role === "officer" || role === "chapter_lead";
}
