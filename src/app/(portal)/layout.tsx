// Owner: Megan (shared). Wraps the volunteer portal (/portal) and officer
// dashboard (/admin) with their own fonts and background. These pages have no
// public header or footer; they use the portal navigation.
import { Fredoka, Nunito } from "next/font/google";
import { Suspense } from "react";
import { LiveData } from "@/components/volunteer/live-data";

const fredoka = Fredoka({ variable: "--font-fredoka", weight: ["500", "600"], subsets: ["latin"] });
const nunito = Nunito({ variable: "--font-nunito", weight: ["400", "600", "700", "800"], subsets: ["latin"] });

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${fredoka.variable} ${nunito.variable} flex min-h-dvh flex-1 flex-col bg-portal-bg font-portal text-portal-ink`}>
      <Suspense fallback={null}>
        <LiveData />
      </Suspense>
      {children}
    </div>
  );
}
