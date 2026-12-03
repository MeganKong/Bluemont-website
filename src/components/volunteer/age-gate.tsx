// Owner: Megan (shared). Stops the portal until the age check is done
// (US law requires a parent's permission for children under 13).
import { signOut } from "@/app/(auth)/actions";
import { getViewer } from "@/lib/volunteer/me";
import { isPreview } from "@/lib/volunteer/preview";
import { AgeForm } from "./age-form";
import { Button, Card, heading, pageTitle } from "./ui";

export async function AgeGate({ children }: { children: React.ReactNode }) {
  if (isPreview()) return children;
  const { access } = await getViewer();
  if (access === "ok") return children;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-8">
      {access === "ask-age" && (
        <>
          <h1 className={pageTitle}>One quick question</h1>
          <AgeForm />
        </>
      )}
      {access === "needs-consent" && (
        <Card>
          <h1 className={`${heading} text-2xl`}>Waiting for a parent&apos;s OK</h1>
          <p className="text-portal-muted">
            Because you&apos;re under 13, an officer needs permission from your parent or guardian before you can start.
            Questions? Email support@bluemont-inc.com.
          </p>
        </Card>
      )}
      {access === "off" && (
        <Card>
          <h1 className={`${heading} text-2xl`}>This account is turned off</h1>
          <p className="text-portal-muted">Email support@bluemont-inc.com if you think that&apos;s a mistake.</p>
        </Card>
      )}
      <form action={signOut}>
        <Button type="submit" look="ghost">
          Sign out
        </Button>
      </form>
    </div>
  );
}
