// Owner: Megan (shared). Loads saved progress on the server for every portal
// and admin screen.
import { getLive } from "@/lib/volunteer/live";
import { LiveSync } from "./live-sync";

export async function LiveData() {
  return <LiveSync data={await getLive()} />;
}
