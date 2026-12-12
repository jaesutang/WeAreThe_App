import { useSyncExternalStore } from 'react';

import { RunTracker, type LocationSample, type RunSnapshot } from './tracker';

/**
 * App-wide state of the run in progress. It lives outside React because
 * background location updates arrive in a TaskManager task, not in a
 * component.
 */

let tracker = new RunTracker();
let snapshot: RunSnapshot = tracker.snapshot(Date.now());
const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | null = null;

function emit() {
  snapshot = tracker.snapshot(Date.now());
  listeners.forEach((listener) => listener());
}

function setTicker(on: boolean) {
  if (on && !ticker) ticker = setInterval(emit, 1000);
  if (!on && ticker) {
    clearInterval(ticker);
    ticker = null;
  }
}

export const runStore = {
  get: () => snapshot,

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  start() {
    tracker = new RunTracker();
    tracker.start(Date.now());
    setTicker(true);
    emit();
  },

  pause() {
    tracker.pause(Date.now());
    emit();
  },

  resume() {
    tracker.resume(Date.now());
    emit();
  },

  finish() {
    tracker.finish(Date.now());
    setTicker(false);
    emit();
  },

  /** Forget the run (after it was saved or discarded). */
  reset() {
    tracker = new RunTracker();
    setTicker(false);
    emit();
  },

  addSamples(samples: LocationSample[]) {
    if (samples.length === 0) return;
    for (const sample of samples) tracker.addSample(sample);
    emit();
  },
};

export function useRun(): RunSnapshot {
  return useSyncExternalStore(runStore.subscribe, runStore.get, runStore.get);
}
