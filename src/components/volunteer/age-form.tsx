"use client";
// Owner: Megan (shared). Asks accounts made before the portal their age.
import { useActionState, useState } from "react";
import { saveAge, type AgeState } from "@/lib/volunteer/actions";
import { Button, Card, Chip, focusRing } from "./ui";

export function AgeForm() {
  const [state, save, saving] = useActionState<AgeState, FormData>(saveAge, {});
  const [under13, setUnder13] = useState("");

  return (
    <Card>
      <form action={save} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-extrabold">Are you under 13?</legend>
          <div className="flex flex-wrap gap-2">
            <Chip selected={under13 === "no"} onClick={() => setUnder13("no")}>
              No, I&apos;m 13 or older
            </Chip>
            <Chip selected={under13 === "yes"} onClick={() => setUnder13("yes")}>
              Yes
            </Chip>
          </div>
          <input type="hidden" name="under13" value={under13} />
        </fieldset>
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
        {state.error && (
          <p role="alert" className="text-sm font-bold text-portal-pink-ink">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={saving || !under13}>
          {saving ? "Saving…" : "Continue"}
        </Button>
      </form>
    </Card>
  );
}
