// Owner: Megan (shared). "Preview mode" lets you click through /portal and
// /admin on your own computer without signing in:
//
//   PORTAL_PREVIEW=1 npm run dev
//
// It only works with "npm run dev". The live site is built in production mode,
// so it ignores this even if the setting were added there by mistake. Nobody
// is signed in during a preview, so the database hands out no real data.
export function isPreview() {
  return process.env.NODE_ENV === "development" && process.env.PORTAL_PREVIEW === "1";
}
