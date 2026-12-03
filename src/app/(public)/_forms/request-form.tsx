"use client";
// Owner: Nika. The plushie request form on the For shelters page. "use
// client" is needed to show "Sending...", errors and the thank-you note
// without leaving the page. Sending happens on the server (./actions.ts).
import Script from "next/script";
import { useActionState, useEffect } from "react";
import { Message } from "@/components/work/message";
import { addShelter } from "@/lib/volunteer/social";
import { update } from "@/lib/volunteer/store";
import { buttonNight, field, input, label } from "../_styles";
import { sendRequest, type FormState } from "./actions";
import { childAges, deliveryChoices, handmadeAnswers, orgTypes } from "./options";
import { RobotTrap } from "./robot-trap";

const formBox = "flex min-w-0 flex-[1_1_420px] flex-col gap-4 rounded-3xl border border-rule bg-card p-6 sm:p-10";

export function RequestForm() {
  const [state, send, sending] = useActionState<FormState, FormData>(sendRequest, {});
  const captcha = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  // Preview mode: show the request in the prototype's officer view.
  const preview = state.preview;
  useEffect(() => {
    if (preview) update((s) => addShelter(s, preview));
  }, [preview]);

  if (state.done) {
    return (
      <div className={formBox}>
        <Message kind="success">
          <p>Thank you! Your request was sent.</p>
          <p className="font-normal">
            We&apos;ll reply within 3 days. Plushies usually arrive in 3–4 weeks.
          </p>
          {state.preview && <p className="font-normal">Preview mode: nothing was saved to the real database.</p>}
        </Message>
      </div>
    );
  }

  return (
    <form action={send} className={formBox}>
      <fieldset disabled={sending} className="flex flex-col gap-4">
        <legend className="sr-only">Plushie request</legend>
        <div className={field}>
          <label htmlFor="s-org" className={label}>
            Organization
          </label>
          <input id="s-org" name="organization" required maxLength={200} className={input} />
        </div>
        <div className={field}>
          <label htmlFor="s-type" className={label}>
            Type of organization
          </label>
          <select id="s-type" name="orgType" required defaultValue="" className={input}>
            <option value="" disabled>
              Choose one
            </option>
            {orgTypes.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={field}>
            <label htmlFor="s-name" className={label}>
              Your name
            </label>
            <input id="s-name" name="name" autoComplete="name" required maxLength={100} className={input} />
          </div>
          <div className={field}>
            <label htmlFor="s-email" className={label}>
              Work email
            </label>
            <input
              id="s-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={200}
              className={input}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
        <div className={field}>
          <label htmlFor="s-role" className={label}>
            Your role
          </label>
          <input id="s-role" name="role" required maxLength={100} className={input} />
        </div>
        <div className={field}>
          <label htmlFor="s-phone" className={label}>
            Phone (optional)
          </label>
          <input id="s-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} className={input} />
        </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={field}>
            <label htmlFor="s-count" className={label}>
              About how many children?
            </label>
            <input
              id="s-count"
              name="children"
              type="number"
              min={1}
              max={10000}
              inputMode="numeric"
              required
              className={input}
            />
          </div>
          <div className={field}>
            <label htmlFor="s-ages" className={label}>
              Ages
            </label>
            <select id="s-ages" name="ages" className={input}>
              {childAges.map((ages) => (
                <option key={ages}>{ages}</option>
              ))}
            </select>
          </div>
        </div>
        <div className={field}>
          <label htmlFor="s-city" className={label}>
            City and state
          </label>
          <input id="s-city" name="city" required maxLength={100} className={input} />
          <small className="text-sm text-ink">Only our officers see this. It&apos;s never shown on the site.</small>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
        <div className={field}>
          <label htmlFor="s-handmade" className={label}>
            Do you accept handmade items?
          </label>
          <select id="s-handmade" name="handmade" required defaultValue="" className={input}>
            <option value="" disabled>
              Choose one
            </option>
            {handmadeAnswers.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </div>
        <div className={field}>
          <label htmlFor="s-delivery" className={label}>
            Delivery or pickup?
          </label>
          <select id="s-delivery" name="delivery" required defaultValue="" className={input}>
            <option value="" disabled>
              Choose one
            </option>
            {deliveryChoices.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </div>
        </div>
        <div className={field}>
          <label htmlFor="s-requirements" className={label}>
            Requirements (optional)
          </label>
          <textarea id="s-requirements" name="requirements" rows={3} maxLength={1000} placeholder="e.g. new items only, washable, no small parts" className={input} />
        </div>
        <div className={field}>
          <label htmlFor="s-date" className={label}>
            When do you need them? (optional)
          </label>
          <input id="s-date" name="neededBy" type="date" className={input} />
        </div>
        <div className={field}>
          <label htmlFor="s-notes" className={label}>
            Anything else?
          </label>
          <textarea id="s-notes" name="notes" rows={4} maxLength={2000} className={input} />
        </div>
        <RobotTrap />
        {captcha && (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
            <div className="cf-turnstile" data-sitekey={captcha} />
          </>
        )}
        {state.error && <Message kind="error">{state.error}</Message>}
        <button type="submit" className={`${buttonNight} self-start disabled:cursor-wait disabled:opacity-60`}>
          {sending ? "Sending..." : "Send request"}
        </button>
      </fieldset>
    </form>
  );
}
