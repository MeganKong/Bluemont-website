// Owner: Megan (shared; built by Adhya). Where people go after signing in.
// The page guard (src/lib/supabase/proxy.ts), the sign-in form and the email
// links all use these, so everyone always lands on their own dashboard.
import type { Role } from "./types";

// Each person's own start page: officers and chapter leads get the portal's
// admin screens, everyone else the volunteer portal.
export function dashboardFor(role: Role | null) {
  return role === "officer" || role === "chapter_lead" ? "/admin" : "/portal";
}

// Old and new start pages. A "next" pointing at one of these is swapped for the
// person's own, so nobody has to pick one.
const startPages = ["/dashboard", "/officer", "/portal", "/admin"];

// Only go back to pages on our own site. "//evil.com" or "https://..." would
// let a trick link send people to another website after signing in.
export function safePath(path: string | null | undefined) {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\")
    ? path
    : null;
}

// After signing in: back to the page they were trying to open. Either
// dashboard is swapped for their own, so nobody has to pick one.
export function afterSignIn(role: Role | null, next: string | null | undefined) {
  const path = safePath(next);
  return path && !startPages.includes(path) ? path : dashboardFor(role);
}
