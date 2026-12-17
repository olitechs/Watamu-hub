"use client";

import { useSyncExternalStore } from "react";

/**
 * Manual "Reduce motion" preference stored in localStorage. Shared with the
 * footer switch and read by useMotionPreference().
 */
export const MOTION_STORAGE_KEY = "watamu-hub:reduce-motion";

/** Low-end device thresholds that switch the site to static mode. */
const LOW_DEVICE_MEMORY_GB = 2;
const LOW_HARDWARE_CONCURRENCY = 2;

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: "change", listener: () => void) => void;
}

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
};

interface MotionSnapshot {
  /** False during SSR and the hydration pass — motion stays off until ready. */
  mounted: boolean;
  systemReduced: boolean;
  saveData: boolean;
  lowMemory: boolean;
  lowConcurrency: boolean;
  slowConnection: boolean;
  manualReduced: boolean;
}

export interface MotionPreference {
  /** Effective static mode: not ready, device/network request, or manual toggle. */
  reduced: boolean;
  /** True after the client has read the browser/device signals. */
  ready: boolean;
  /** Device, OS, Save-Data, memory or connection requests static mode. */
  autoReduced: boolean;
  systemReduced: boolean;
  saveData: boolean;
  lowMemory: boolean;
  lowConcurrency: boolean;
  slowConnection: boolean;
  manualReduced: boolean;
  setManualReduced: (value: boolean) => void;
  toggleManualReduced: () => void;
}

const SERVER_SNAPSHOT: MotionSnapshot = {
  mounted: false,
  systemReduced: false,
  saveData: false,
  lowMemory: false,
  lowConcurrency: false,
  slowConnection: false,
  manualReduced: false,
};

let snapshot: MotionSnapshot = SERVER_SNAPSHOT;
let started = false;
let fallbackManual: boolean | null = null;
const listeners = new Set<() => void>();

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as NavigatorWithHints).connection;
}

function readEnvironment() {
  if (typeof window === "undefined") {
    return {
      systemReduced: false,
      saveData: false,
      lowMemory: false,
      lowConcurrency: false,
      slowConnection: false,
    };
  }

  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const nav = navigator as NavigatorWithHints;
  const connection = nav.connection;
  const memory =
    typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
  const cores =
    typeof nav.hardwareConcurrency === "number"
      ? nav.hardwareConcurrency
      : null;
  const effectiveType = connection?.effectiveType;

  return {
    systemReduced: Boolean(media?.matches),
    saveData: Boolean(connection?.saveData),
    lowMemory: memory !== null && memory <= LOW_DEVICE_MEMORY_GB,
    lowConcurrency: cores !== null && cores <= LOW_HARDWARE_CONCURRENCY,
    slowConnection:
      effectiveType === "slow-2g" ||
      effectiveType === "2g" ||
      effectiveType === "3g",
  };
}

function readManual(): boolean {
  if (fallbackManual !== null) return fallbackManual;
  try {
    return window.localStorage.getItem(MOTION_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function writeManual(value: boolean) {
  fallbackManual = value;
  try {
    window.localStorage.setItem(MOTION_STORAGE_KEY, value ? "true" : "false");
  } catch {
    // Storage may be blocked (private mode / restricted context); keep the
    // session-only fallback above so the toggle still works.
  }
}

function isAutoReduced(s: MotionSnapshot): boolean {
  return (
    s.systemReduced ||
    s.saveData ||
    s.lowMemory ||
    s.lowConcurrency ||
    s.slowConnection
  );
}

function sameSnapshot(a: MotionSnapshot, b: MotionSnapshot): boolean {
  return (
    a.mounted === b.mounted &&
    a.systemReduced === b.systemReduced &&
    a.saveData === b.saveData &&
    a.lowMemory === b.lowMemory &&
    a.lowConcurrency === b.lowConcurrency &&
    a.slowConnection === b.slowConnection &&
    a.manualReduced === b.manualReduced
  );
}

function syncRootAttribute(s: MotionSnapshot) {
  if (typeof document === "undefined") return;
  const reduced = !s.mounted || isAutoReduced(s) || s.manualReduced;
  if (reduced) {
    document.documentElement.dataset.reduceMotion = "true";
  } else {
    delete document.documentElement.dataset.reduceMotion;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function refresh() {
  if (typeof window === "undefined") return;
  const next: MotionSnapshot = {
    mounted: true,
    ...readEnvironment(),
    manualReduced: readManual(),
  };
  if (sameSnapshot(snapshot, next)) {
    syncRootAttribute(next);
    return;
  }
  snapshot = next;
  syncRootAttribute(next);
  emit();
}

function handleStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== MOTION_STORAGE_KEY) return;
  // Another tab changed the preference; discard the in-memory fallback so the
  // fresh localStorage value wins.
  fallbackManual = null;
  refresh();
}

function ensureStarted() {
  if (started || typeof window === "undefined") return;
  started = true;

  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  media?.addEventListener?.("change", refresh);

  const connection = getConnection();
  connection?.addEventListener?.("change", refresh);

  window.addEventListener("storage", handleStorage);

  // Defer the first read so useSyncExternalStore can finish subscribing before
  // the notification arrives (hydration must match the server snapshot first).
  queueMicrotask(refresh);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  ensureStarted();
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): MotionSnapshot {
  return snapshot;
}

function getServerSnapshot(): MotionSnapshot {
  return SERVER_SNAPSHOT;
}

export function setManualReduced(value: boolean) {
  if (typeof window === "undefined") return;
  writeManual(value);
  refresh();
}

export function toggleManualReduced() {
  if (!snapshot.mounted || isAutoReduced(snapshot)) return;
  setManualReduced(!snapshot.manualReduced);
}

/**
 * Single source of truth for motion. Every motion component reads this hook;
 * the footer "Reduce motion" switch writes to it. Static mode is enabled by:
 * - system `prefers-reduced-motion`
 * - `navigator.connection.saveData` (the client view of the Save-Data header)
 * - low `deviceMemory` or `hardwareConcurrency`
 * - slow `effectiveType` (slow-2g / 2g / 3g)
 * - the manual toggle
 * - SSR / pre-hydration (so nothing animates before the preference is known)
 */
export function useMotionPreference(): MotionPreference {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const autoReduced = isAutoReduced(state);
  const reduced = !state.mounted || autoReduced || state.manualReduced;

  return {
    reduced,
    ready: state.mounted,
    autoReduced,
    systemReduced: state.systemReduced,
    saveData: state.saveData,
    lowMemory: state.lowMemory,
    lowConcurrency: state.lowConcurrency,
    slowConnection: state.slowConnection,
    manualReduced: state.manualReduced,
    setManualReduced,
    toggleManualReduced,
  };
}
