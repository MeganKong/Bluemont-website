"use server";
// Owner: Nika (OK'd by Megan). These run on the server when someone sends the
// contact form or the plushie request form. Each one checks the answers,
// saves them for officers (the "Messages" officer page), and emails them to
// support@ once email is set up (see sendEmail below). The database's
// privacy rules check again (supabase/migrations/*_plushie_requests.sql).
import { createClient } from "@/lib/supabase/server";
import { emailsOn } from "@/lib/volunteer/config";
import { isPreview } from "@/lib/volunteer/preview";
import { childAges, contactTopics, deliveryChoices, handmadeAnswers, orgTypes } from "./options";

// What a form shows after sending: an error, or that it worked.
export type FormState = {
  error?: string;
  done?: boolean;
  // Preview mode only: the request, so the prototype's officer view can show it.
  preview?: { organization: string; type: string; children: number; ages: string; handmade: string; neededBy: string };
};

const tryAgain = "Something went wrong and it wasn't sent. Please try again, or email support@bluemont-inc.com.";

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function looksLikeEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Spam robots fill in every box, including a hidden "website" box that
// people never see. If it's filled in, pretend it worked and save nothing.
function isRobot(formData: FormData) {
  return field(formData, "website") !== "";
}

export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isRobot(formData)) return { done: true };
  const name = field(formData, "name");
  const email = field(formData, "email");
  const topic = field(formData, "topic");
  const message = field(formData, "message");

  if (!name || !email || !message) return { error: "Please fill in your name, email and message." };
  if (!looksLikeEmail(email)) return { error: "That email doesn't look right. Please check it." };
  if (!contactTopics.includes(topic)) return { error: "Please choose a topic." };
  if (name.length > 100) return { error: "Please keep your name under 100 characters." };
  if (message.length > 2000) return { error: "Your message is a bit long. Please keep it under 2,000 characters." };

  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({ name, email, topic, message });
  if (error) return { error: tryAgain };

  await sendEmail(`Contact form: ${topic}`, `From: ${name} <${email}>\n\n${message}`, email);
  return { done: true };
}

export async function sendRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isRobot(formData)) return { done: true };
  const organization = field(formData, "organization");
  const orgType = field(formData, "orgType");
  const name = field(formData, "name");
  const role = field(formData, "role");
  const email = field(formData, "email");
  const phone = field(formData, "phone");
  const children = Number(field(formData, "children"));
  const ages = field(formData, "ages");
  const city = field(formData, "city");
  const handmade = field(formData, "handmade");
  const requirements = field(formData, "requirements");
  const neededBy = field(formData, "neededBy");
  const delivery = field(formData, "delivery");
  const notes = field(formData, "notes");

  if (!organization || !name || !role || !email || !city) {
    return { error: "Please fill in your organization, name, role, email, and city and state." };
  }
  if (!looksLikeEmail(email)) return { error: "That email doesn't look right. Please check it." };
  if (!orgTypes.includes(orgType)) return { error: "Please choose the type of organization." };
  if (!Number.isInteger(children) || children < 1 || children > 10000) {
    return { error: "Please enter about how many children, as a number (like 25)." };
  }
  if (!childAges.includes(ages)) return { error: "Please choose the children's ages." };
  if (!handmadeAnswers.includes(handmade)) return { error: "Please tell us if you accept handmade items." };
  if (!deliveryChoices.includes(delivery)) return { error: "Please choose delivery or pickup." };
  if (neededBy && !/^\d{4}-\d{2}-\d{2}$/.test(neededBy)) return { error: "Please pick a date, or leave it empty." };
  if (organization.length > 200 || name.length > 100 || city.length > 100 || role.length > 100 || phone.length > 40) {
    return { error: "One of your answers is too long. Please shorten it." };
  }
  if (notes.length > 2000 || requirements.length > 1000) return { error: "Your note is a bit long. Please shorten it." };
  if (!(await passedCaptcha(formData))) return { error: "Please tick the \"I'm human\" box and try again." };

  // Preview mode never writes to the database.
  if (isPreview()) {
    return { done: true, preview: { organization, type: orgType, children, ages, handmade, neededBy } };
  }

  const supabase = await createClient();
  const basics = { organization, name, email, children, ages, city };
  let { error } = await supabase.from("plushie_requests").insert({
    ...basics,
    notes: notes || null,
    org_type: orgType,
    contact_role: role,
    phone: phone || null,
    handmade,
    requirements: requirements || null,
    needed_by: neededBy || null,
    delivery,
  });
  // Until the database update is applied there are no columns for the new
  // answers, so keep them in the note instead.
  if (error?.code === "PGRST204" || error?.code === "42703") {
    const all = [
      `Type: ${orgType}`, `Role: ${role}`, phone && `Phone: ${phone}`, `Handmade OK: ${handmade}`,
      requirements && `Requirements: ${requirements}`, neededBy && `Needed by: ${neededBy}`, `Delivery: ${delivery}`, notes,
    ].filter(Boolean).join("\n");
    if (all.length > 2000) return { error: "Your answers are a bit long. Please shorten them." };
    ({ error } = await supabase.from("plushie_requests").insert({ ...basics, notes: all }));
  }
  if (error) return { error: tryAgain };

  await sendEmail(
    `Plushie request: ${organization}`,
    `From: ${name}, ${role} <${email}> ${phone}\nOrganization: ${organization} (${orgType})\nChildren: ${children} (${ages})\nCity: ${city}\nHandmade OK: ${handmade}\nNeeded by: ${neededBy || "no date"}\nDelivery: ${delivery}\n\n${requirements}\n\n${notes}`,
    email,
  );
  // The confirmation to the shelter stays off until Megan turns emails on.
  if (emailsOn) {
    await sendEmail("We got your plushie request", "Thank you! We'll reply within 3 days.\n\nBluemont Children Foundation", "support@bluemont-inc.com", email);
  }
  return { done: true };
}

// Cloudflare Turnstile, a simple "are you human?" check. It switches on when
// both keys are set (see .env.example).
async function passedCaptcha(formData: FormData) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return true;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: field(formData, "cf-turnstile-response") }),
    });
    return (await response.json()).success === true;
  } catch {
    return false;
  }
}

// Emails a copy to support@ through Resend (resend.com). It stays off until
// Megan adds RESEND_API_KEY and FORM_EMAIL_FROM (an address on the verified
// bluemont-inc.com domain) in Vercel. The form is already saved by then, so
// if the email fails, nothing is lost.
async function sendEmail(subject: string, text: string, replyTo: string, to = "support@bluemont-inc.com") {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.FORM_EMAIL_FROM;
  if (!key || !from) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, reply_to: replyTo, subject, text }),
    });
  } catch {
    // Saved already; officers will see it on the Messages page.
  }
}
