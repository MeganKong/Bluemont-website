"use client";
// Owner: Megan (built by Adhya, assignment 1). The sign-up form. Runs in the
// browser so it can show errors and "check your email" without a reload.
import { useActionState, useState } from "react";
import { chapterNames } from "@/lib/volunteer/config";
import { signUp, type FormState } from "../actions";
import { PasswordInput } from "../password-input";
import { Spinner } from "../spinner";
import { cardTitle, errorBox, hint, input, label, submitButton } from "../_styles";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, {} as FormState);
  // The parent email box only shows for volunteers under 13.
  const [under13, setUnder13] = useState("");

  if (state.sentTo) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <h2 className={cardTitle}>Check your email</h2>
        <p className="text-ink">
          We sent a link to <strong className="break-all text-navy">{state.sentTo}</strong>. Click
          it to finish creating your account. If you don&apos;t see it, check your spam folder.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <p role="alert" className={errorBox}>
          {state.error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="firstName" className={label}>
          First name
        </label>
        <input
          id="firstName"
          name="firstName"
          required
          maxLength={50}
          autoComplete="given-name"
          className={input}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="school" className={label}>
          School
        </label>
        <input id="school" name="school" required maxLength={100} autoComplete="organization" className={input} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="chapter" className={label}>
          Chapter
        </label>
        <select id="chapter" name="chapter" className={input}>
          <option value="">I&apos;m not in a chapter yet</option>
          {chapterNames.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={`${label} mb-1.5`}>Are you under 13?</legend>
        <div className="flex gap-6">
          {[
            ["no", "No, I'm 13 or older"],
            ["yes", "Yes"],
          ].map(([value, text]) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="under13"
                value={value}
                required
                checked={under13 === value}
                onChange={() => setUnder13(value)}
                className="size-5"
              />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      {under13 === "yes" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="parentEmail" className={label}>
            Parent or guardian&apos;s email
          </label>
          <input id="parentEmail" type="email" name="parentEmail" required maxLength={200} className={input} />
          <span className={hint}>An officer will ask them for permission before you can start.</span>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className={label}>
          Email
        </label>
        <input id="email" type="email" name="email" required autoComplete="email" className={input} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className={label}>
          Password
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={6}
          hintId="password-hint"
        />
        <span id="password-hint" className={hint}>
          At least 6 characters.
        </span>
      </div>

      <button type="submit" disabled={pending} className={`${submitButton} mt-1`}>
        {pending ? (
          <>
            <Spinner /> Creating account…
          </>
        ) : (
          "Create account"
        )}
      </button>
    </form>
  );
}
