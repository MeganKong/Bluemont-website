"use client";
// Owner: Megan (shared). Where the portal's state comes from. Signed in: it
// all comes from the database (see live.ts). Preview mode: everything is
// practice, kept in this browser.
import { useMemo, useSyncExternalStore } from "react";
import { newVolunteer, sampleVolunteer, type State } from "./game";
import type { Live } from "./live";
import type { Result } from "./live-actions";
import { withReminders } from "./social";

const key = "bluemont-portal-prototype";
let memory: State | undefined;
let live: Live | null | undefined; // undefined until the server has told us
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

function read(): State {
  if (memory) return memory;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved?.version === 5) return (memory = withReminders(saved));
  } catch {
    // Private window or blocked storage: keep it in memory instead.
  }
  return (memory = withReminders(sampleVolunteer()));
}

function write(next: State) {
  memory = next;
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Still works until the page is closed.
  }
  changed();
}

export const update = (change: (state: State) => State) => write(withReminders(change(read())));
export const startOver = () => write(withReminders(sampleVolunteer()));
export const startAsNew = () => write(newVolunteer());

export function setLive(next: Live | null) {
  live = next;
  changed();
}

// Saves to the database when signed in, otherwise changes the practice data.
// Answers false if the save was refused.
export async function perform(practice: (state: State) => State, save: () => Promise<Result>) {
  if (!live) {
    update(practice);
    return true;
  }
  try {
    const { error } = await save();
    if (!error) return true;
    window.alert(error);
  } catch {
    window.alert("Couldn't save. Check your connection and try again.");
  }
  return false;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useLive = () => useSyncExternalStore(subscribe, () => live, () => undefined);

// null while the page is first loading.
export function useDemo(): State | null {
  const practice = useSyncExternalStore(subscribe, read, () => null);
  const real = useLive();
  return useMemo(() => {
    if (!practice || real === undefined) return null;
    if (!real) return practice;
    const { skill, delivery, ledger, steps, activeDays, badges, kits, notes, read, threads, calls, posts, redemptions, shelters } = real;
    return { ...practice, skill, delivery, ledger, steps, activeDays, badges, kits, notes, read, threads, calls, posts, redemptions, shelters, photos: 0, joinedChallenge: false };
  }, [practice, real]);
}
