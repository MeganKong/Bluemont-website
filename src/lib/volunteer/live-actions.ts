"use server";
// Owner: Megan (shared). Saves the quiz, steps and kits for real. Each one
// calls a database function that checks the rules and who is asking.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Result = { error?: string };

async function call(name: string, args: Record<string, unknown>): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(name, args);
  refresh();
  if (!error) return {};
  // P0001 is a message written in our own database functions.
  return { error: error.code === "P0001" ? error.message : "Couldn't save. Try again." };
}

export async function saveQuiz(skill: string, delivery: string) { return call("finish_my_quiz", { skill, delivery }); }
export async function saveStep(slug: string, step: number, photo?: string) { return call("complete_my_step", { project_slug: slug, step_number: step, photo: photo ?? null }); }
export async function saveKitRequest(delivery: string) { return call("request_my_kit", { delivery }); }
export async function saveKitAdvance(kit: string, from: string, photo?: string) { return call("advance_my_kit", { kit, from_status: from, photo: photo ?? null }); }
export async function saveHaveKit(slug: string) { return call("report_my_kit", { project_slug: slug }); }
export async function saveKitExtend(kit: string) { return call("extend_my_kit", { kit }); }
export async function saveOfficerKit(kit: string, action: string, newVolunteer?: string) {
  return call("officer_kit_action", { kit, action, new_volunteer: newVolunteer ?? null });
}

// ── Rewards, help and community ─────────────────────────────────────────
export async function saveRedeem(name: string) { return call("redeem_my_reward", { reward_name: name }); }
export async function saveRewardSent(id: string) { return call("officer_send_reward", { redemption: id }); }
export async function saveMessage(topic: string, body: string, photo?: string) { return call("send_my_message", { topic, body, photo: photo ?? null }); }
export async function saveCall() { return call("book_my_call", {}); }
export async function saveReply(thread: string, body: string) { return call("officer_reply", { thread, body }); }
export async function savePost(kind: "photo" | "question", title: string, photo?: string) { return call("submit_my_post", { kind, title, photo: photo ?? null }); }
export async function savePostReply(post: string, body: string) { return call("reply_to_post", { post, body }); }
export async function saveMark(post: string, mark: "cheer" | "save") { return call("toggle_my_mark", { post, mark }); }

// ── Direct changes. The database's privacy rules decide who may make them. ─
async function write(run: (db: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: unknown; data: unknown[] | null }>): Promise<Result> {
  const { error, data } = await run(await createClient());
  refresh();
  // No rows back means the rules refused the change.
  return error || !data?.length ? { error: "Couldn't save. Only officers can do some things." } : {};
}

export async function saveRead(ids: string[]) {
  if (!ids.length) return {};
  const supabase = await createClient();
  const { error } = await supabase.from("notification_reads").upsert(ids.map((id) => ({ notification_id: id })), { onConflict: "user_id,notification_id", ignoreDuplicates: true });
  refresh();
  return error ? { error: "Couldn't save. Try again." } : {};
}

export async function saveThreadClosed(id: string) { return write((db) => db.from("message_threads").update({ status: "closed" }).eq("id", id).select("id")); }
export async function saveCallDone(id: string) { return write((db) => db.from("help_call_requests").update({ status: "done" }).eq("id", id).select("id")); }
export async function saveReview(table: "community_posts" | "post_replies", id: string, status: "approved" | "hidden") {
  if (table !== "community_posts" && table !== "post_replies") return { error: "Couldn't save." };
  return write((db) => db.from(table).update({ status }).eq("id", id).select("id"));
}
export async function saveShelterStatus(id: string, status: string) { return write((db) => db.from("plushie_requests").update({ status: status.toLowerCase() }).eq("id", id).select("id")); }

export async function saveAnnouncement(note: { to: string; type: string; title: string; body: string; eventDate?: string; label: string; href: string }) {
  const supabase = await createClient();
  let chapter: string | null = null;
  let person: string | null = null;
  if (note.to.startsWith("person:")) person = note.to.slice(7);
  else if (note.to !== "all") {
    const { data } = await supabase.from("chapters").select("id").eq("name", note.to).maybeSingle();
    // Never widen a chapter message to everyone by accident.
    if (!data) return { error: "That chapter wasn't found." };
    chapter = data.id;
  }
  return write((db) => db.from("notifications").insert({
    user_id: person, chapter_id: chapter, type: note.type, title: note.title.trim(), body: note.body.trim(),
    event_date: note.eventDate ?? null, action_label: note.label, action_url: note.href,
  }).select("id"));
}
export async function removeAnnouncement(id: string) { return write((db) => db.from("notifications").delete().eq("id", id).select("id")); }

export async function saveMaterials(slug: string, materials: [string, string][]) {
  return write((db) => db.from("projects").update({ materials }).eq("slug", slug).select("id"));
}
export async function saveReward(name: string, cost: number, active: boolean) {
  if (!name.trim() || !Number.isInteger(cost) || cost < 1) return { error: "A reward needs a name and a whole number of points." };
  return write((db) => db.from("rewards").upsert({ name: name.trim().slice(0, 100), cost, active }, { onConflict: "name" }).select("id"));
}
export async function saveResource(title: string, kind: string, url: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return { error: "Please sign in again." };
  if (url && !url.startsWith("https://")) return { error: "The link needs to start with https://" };
  return write((db) => db.from("community_posts").insert({ author_id: data.claims.sub, kind: "resource", title: title.trim().slice(0, 120), tag: kind, url: url || null, status: "approved" }).select("id"));
}

// ── Challenges and mentoring ────────────────────────────────────────────
export async function saveJoin(challenge: string) { return call("join_challenge", { challenge }); }
export async function saveChallengeDone(entry: string) { return call("officer_complete_challenge", { entry }); }
export async function saveMentor(mentor: string, beginner: string) { return call("officer_award_mentor", { mentor, beginner }); }
export async function saveChallenge(title: string, description: string, endsOn: string) {
  if (!title.trim() || !description.trim() || !endsOn) return { error: "Fill in every box." };
  return write((db) => db.from("challenges").insert({ title: title.trim().slice(0, 80), description: description.trim().slice(0, 300), ends_on: endsOn }).select("id"));
}
export async function saveChallengeEnded(id: string) { return write((db) => db.from("challenges").update({ active: false }).eq("id", id).select("id")); }
