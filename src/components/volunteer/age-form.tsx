"use client";
// Owner: Megan (shared). Asks accounts made before the portal their age.
import { useActionState, useState } from "react";
import { saveAge, type AgeState } from "@/lib/volunteer/actions";
import { ageGroup, tooYoung } from "@/lib/volunteer/config";
import { Button, Card, focusRing } from "./ui";

export function AgeForm() {
  const [state, save, saving] = useActionState<AgeState, FormData>(saveAge, {});
  const [birthday, setBirthday] = useState("");
  const under13 = ageGroup(birthday);

  return (
    <Card>
      <form action={save} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          When is your birthday?
          <input
            type="date"
            name="birthday"
            required
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
            className={`min-h-12 rounded-xl border-[1.5px] border-portal-line px-3.5 text-base font-normal ${focusRing}`}
          />
          <span className="text-xs font-normal text-portal-muted">Only used to check your age. We don&apos;t save it.</span>
        </label>
        {under13 === "yes" && (
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Parent or guardian&apos;s email
            <input
              type="email"
              name="parentEmail"
              required
              maxLength={200}
              className={`min-h-12 rounded-xl border-[1.5px] border-portal-line px-3.5 text-base font-normal ${focusRing}`}
            />
          </label>
        )}
        {under13 === "too_young" && <p role="status" className="text-sm font-bold text-portal-pink-ink">{tooYoung}</p>}
        {state.error && (
          <p role="alert" className="text-sm font-bold text-portal-pink-ink">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={saving || !under13 || under13 === "too_young"}>
          {saving ? "Saving…" : "Continue"}
        </Button>
      </form>
    </Card>
  );
}
