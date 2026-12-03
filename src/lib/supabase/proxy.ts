// Owner: Megan (shared). Runs before every page load and keeps the person's
// Supabase sign-in fresh. Copied from Supabase's official Next.js guide.
// Also decides which pages need a sign-in (added by Adhya, assignment 1).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { dashboardFor } from "@/lib/destinations";
import { roleOf } from "@/lib/roles";
import { isPreview } from "@/lib/volunteer/preview";
import { untilBrowserCloses } from "./cookies";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, untilBrowserCloses(options)),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // Supabase's guide: run nothing between createServerClient and getClaims(),
  // or people get signed out at random.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  // Signed-in pages send signed-out visitors to sign in.
  const path = request.nextUrl.pathname;
  const needsSignIn = membersOnly.some((p) => path === p || path.startsWith(`${p}/`));
  // Preview mode (your computer only) lets you click through the new portal
  // without an account. See src/lib/volunteer/preview.ts.
  const previewing = isPreview() && /^\/(portal|admin)(\/|$)/.test(path);
  if (needsSignIn && !userId && !previewing) {
    // "next" tells the sign-in page where to go back to afterwards.
    return redirectKeepingCookies(`/sign-in?next=${encodeURIComponent(path)}`, request, supabaseResponse);
  }
  // The new-password page only works from the link in the reset email.
  if (path === "/reset-password" && !userId) {
    return redirectKeepingCookies("/sign-in?error=link", request, supabaseResponse);
  }
  // Switched-off accounts, and under 13s still waiting for a parent, only get
  // the portal (which explains why). This covers the older pages too.
  const inPortal = path === "/portal" || path.startsWith("/portal/");
  if (userId && needsSignIn && !inPortal) {
    const { data: me } = await supabase.from("profiles").select("is_under_13, parent_consent_at, deactivated_at").eq("id", userId).maybeSingle();
    if (me && (me.deactivated_at || (me.is_under_13 && !me.parent_consent_at))) {
      return redirectKeepingCookies("/portal", request, supabaseResponse);
    }
  }
  // Signed-in people skip the sign-in pages, and officers skip the old
  // volunteer dashboard, so everyone lands on their own start page.
  const officerOnDashboard = path === "/dashboard" && userId && (await roleOf(supabase, userId)) === "officer";
  if (userId && (path === "/sign-in" || path === "/sign-up" || officerOnDashboard)) {
    const home = dashboardFor(await roleOf(supabase, userId));
    return redirectKeepingCookies(home, request, supabaseResponse);
  }

  return supabaseResponse;
}

// The pages in src/app/(app). Add new signed-in pages here.
// Officer-only pages also check the role themselves, with <OfficersOnly>
// (see src/components/officers-only.tsx).
const membersOnly = ["/dashboard", "/lessons", "/kits", "/hours", "/news", "/check-ins", "/officer", "/portal", "/admin"];

// A redirect has to carry the refreshed sign-in cookies, or people get signed out.
function redirectKeepingCookies(path: string, request: NextRequest, from: NextResponse) {
  const response = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}
