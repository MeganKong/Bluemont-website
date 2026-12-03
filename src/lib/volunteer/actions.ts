"use server";
// Owner: Megan (shared). Saves the age answer for accounts made before the
// portal asked at sign-up. The database only accepts the answer once.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AgeState = { error?: string };

export async function saveAge(_prev: AgeState, formData: FormData): Promise<AgeState> {
  const under13 = String(formData.get("under13") ?? "");
  const parentEmail = String(formData.get("parentEmail") ?? "").trim();
  if (under13 !== "yes" && under13 !== "no") return { error: "Please pick one." };
  if (under13 === "yes" && !parentEmail.includes("@")) {
    return { error: "Please add a parent or guardian's email." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_my_age", {
    under_13: under13 === "yes",
    parent_email: parentEmail,
  });
  if (error) return { error: "Couldn't save your answer. Try again." };
  refresh();
  return {};
}
