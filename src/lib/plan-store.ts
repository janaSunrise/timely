import { useSyncExternalStore } from "react";

import { examplePlan, type Plan } from "@/lib/plan";

const STORAGE_KEY = "timely:plan:v1";
const CLOCK_INTERVAL = 15_000;

let plan: Plan | null = null;
const planListeners = new Set<() => void>();

/** The saved plan, or null while rendering on the server. */
export function usePlan(): Plan | null {
  return useSyncExternalStore(subscribeToPlan, readPlan, () => null);
}

export function updatePlan(change: (plan: Plan) => Plan) {
  plan = change(readPlan());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Storage can be full or blocked. The plan still works until the tab closes.
  }
  planListeners.forEach((notify) => notify());
}

function readPlan(): Plan {
  plan ??= loadPlan() ?? examplePlan(Date.now());
  return plan;
}

function loadPlan(): Plan | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    // Plans saved before sharing existed have no id.
    return saved && { id: crypto.randomUUID(), ...saved };
  } catch {
    return null;
  }
}

function subscribeToPlan(notify: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    plan = null;
    notify();
  };
  planListeners.add(notify);
  window.addEventListener("storage", handleStorage);
  return () => {
    planListeners.delete(notify);
    window.removeEventListener("storage", handleStorage);
  };
}

let now = 0;

/** The current time, or null while rendering on the server. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribeToClock, readClock, () => null);
}

function readClock() {
  now ||= Date.now();
  return now;
}

function subscribeToClock(notify: () => void) {
  const timer = setInterval(() => {
    now = Date.now();
    notify();
  }, CLOCK_INTERVAL);
  return () => clearInterval(timer);
}
