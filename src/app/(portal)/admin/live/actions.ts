"use server";
// Owner: Megan. Officer actions on REAL data. Each checks the role here, and
// the database's privacy rules check again.
import { refresh } from "next/cache";
import { getMyRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { chapterNames } from "@/lib/volunteer/config";

const statuses = ["new", "contacted", "scheduled", "delivered", "declined"];
const noteTypes = ["drop_off", "fundraiser", "event", "message"];
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

async function officerClient() {
  if ((await getMyRole()) !== "officer") throw new Error("Officers only");
  return createClient();
}

function done(error: { message: string } | null) {
  if (error) throw new Error("Couldn't save. Try again.");
  refresh();
}

export async function setRequestStatus(form: FormData) {
  const status = field(form, "status");
  if (!statuses.includes(status)) return;
  const db = await officerClient();
  done((await db.from("plushie_requests").update({ status }).eq("id", field(form, "id"))).error);
}

export async function recordConsent(form: FormData) {
  const db = await officerClient();
  done((await db.rpc("record_parent_consent", { volunteer: field(form, "id") })).error);
}

export async function setActive(form: FormData) {
  const db = await officerClient();
  done((await db.rpc("set_account_active", { volunteer: field(form, "id"), active: field(form, "active") === "yes" })).error);
}

export async function sendNotice(form: FormData) {
  const type = field(form, "type");
  const title = field(form, "title");
  const body = field(form, "body");
  const chapter = field(form, "chapter");
  if (!noteTypes.includes(type) || !title || title.length > 120 || !body || body.length > 1000) return;
  const db = await officerClient();
  let chapterId: string | null = null;
  if (chapterNames.includes(chapter)) {
    const { data, error } = await db.from("chapters").select("id").eq("name", chapter).single();
    if (error) return done(error);
    chapterId = data.id;
  }
  done((await db.from("notifications").insert({ type, title, body, chapter_id: chapterId })).error);
}
