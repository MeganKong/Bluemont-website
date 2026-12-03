"use client";
// Owner: Megan (shared). Hands the database's answer to the screens.
import { useEffect } from "react";
import type { Live } from "@/lib/volunteer/live";
import { setLive } from "@/lib/volunteer/store";

export function LiveSync({ data }: { data: Live | null }) {
  useEffect(() => setLive(data), [data]);
  return null;
}
