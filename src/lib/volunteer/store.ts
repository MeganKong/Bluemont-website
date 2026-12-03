"use client";
// Owner: Megan (shared). Where the PROTOTYPE keeps its state: this browser
// only (localStorage). Nothing is sent to the database. When the test database
// is ready, the screens will read and write Supabase instead.
import { useSyncExternalStore } from "react";
import { newVolunteer, sampleVolunteer, type State } from "./game";
import { withReminders } from "./social";

const key = "bluemont-portal-prototype";
let memory: State | undefined;
const listeners = new Set<() => void>();

function read(): State {
  if (memory) return memory;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved?.version === 3) return (memory = withReminders(saved));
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
  listeners.forEach((listener) => listener());
}

export const update = (change: (state: State) => State) => write(withReminders(change(read())));
export const startOver = () => write(withReminders(sampleVolunteer()));
export const startAsNew = () => write(newVolunteer());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// null while the page is first loading (the server can't see the browser).
export const useDemo = () => useSyncExternalStore(subscribe, read, () => null);
