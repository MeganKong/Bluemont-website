"use server";
// Owner: Megan. Officer actions on REAL data. Each checks the role here, and
// the database's privacy rules check again.
import { refresh } from "next/cache";
import { getMyRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

async function officerClient() {
  if ((await getMyRole()) !== "officer") throw new Error("Officers only");
  return createClient();
}

function done(error: { message: string } | null) {
  if (error) throw new Error("Couldn't save. Try again.");
  refresh();
}

export async function recordConsent(form: FormData) {
  const db = await officerClient();
  done((await db.rpc("record_parent_consent", { volunteer: field(form, "id") })).error);
}

export async function setActive(form: FormData) {
  const db = await officerClient();
  done((await db.rpc("set_account_active", { volunteer: field(form, "id"), active: field(form, "active") === "yes" })).error);
}

