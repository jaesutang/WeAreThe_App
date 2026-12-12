import {
  collection,
  deleteDoc,
  doc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { UserData } from '@/types/models';

import { runStore } from './run-store';
import type { RunSnapshot } from './tracker';

/**
 * Firestore side of a solo outdoor run, matching what the web app writes so
 * both apps (and crew maps) see the same data:
 *
 * - active_sessions/{uid}: live session shown on crew maps
 * - users/{uid}: isRunning, activeRunStatus, lastLocation, currentPace
 * - users/{uid}/runs/{id}: the saved run, plus running totals on users/{uid}
 */

const LIVE_UPDATE_INTERVAL_MS = 5000;

let stopLiveUpdates: (() => void) | null = null;

interface LiveSessionOptions {
  uid: string;
  /** users/{uid}; null if the user has no profile yet (writes to it are skipped). */
  userData: UserData | null;
  /** Crews allowed to see this run on their map. */
  sharedCrewIds: string[];
}

export async function beginLiveSession({ uid, userData, sharedCrewIds }: LiveSessionOptions) {
  await setDoc(doc(db, 'active_sessions', uid), {
    uid,
    nickname: userData?.nickname ?? null,
    sharedCrewIds,
    locationSharingSettings: userData?.locationSharingSettings ?? null,
    type: 'solo',
    startTime: serverTimestamp(),
    distance: 0,
    pace: "0'00\"",
    status: 'active',
    location: null,
  });

  // Crew maps (web and mobile) show users whose activeRunStatus is 'solo' or
  // 'crew' at users/{uid}.lastLocation, so only set those when sharing.
  const sharing = sharedCrewIds.length > 0;
  if (userData) {
    await updateDoc(doc(db, 'users', uid), {
      isRunning: true,
      activeRunStatus: sharing ? 'solo' : 'offline',
    });
  }

  let lastSentAt = 0;
  stopLiveUpdates?.();
  stopLiveUpdates = runStore.subscribe(() => {
    const run = runStore.get();
    const now = Date.now();
    if (!run.position || now - lastSentAt < LIVE_UPDATE_INTERVAL_MS) return;
    lastSentAt = now;

    const location: [number, number] = [run.position.lat, run.position.lng];
    // Fire-and-forget: a dropped update is replaced by the next one.
    updateDoc(doc(db, 'active_sessions', uid), {
      location,
      distance: run.distanceKm,
      pace: run.currentPace,
      status: run.status === 'paused' ? 'paused' : 'running',
    }).catch(() => {});
    if (userData && sharing) {
      updateDoc(doc(db, 'users', uid), {
        lastLocation: location,
        currentPace: run.currentPace,
      }).catch(() => {});
    }
  });
}

/** Stops live updates and removes the run from crew maps. */
export async function endLiveSession(uid: string, hasProfile: boolean) {
  stopLiveUpdates?.();
  stopLiveUpdates = null;
  await Promise.all([
    deleteDoc(doc(db, 'active_sessions', uid)).catch(() => {}),
    hasProfile
      ? updateDoc(doc(db, 'users', uid), { isRunning: false, activeRunStatus: 'offline' }).catch(
          () => {},
        )
      : Promise.resolve(),
  ]);
}

/** Saves a finished run and adds it to the user's totals. */
export async function saveRun(uid: string, hasProfile: boolean, run: RunSnapshot) {
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'users', uid, 'runs')), {
    userId: uid,
    type: 'outdoor',
    distance: run.distanceKm,
    duration: run.elapsedSec,
    avgPace: run.avgPace,
    routeCoordinates: run.route,
    timestamp: serverTimestamp(),
  });
  if (hasProfile) {
    batch.update(doc(db, 'users', uid), {
      total_outdoor_dist: increment(run.distanceKm),
      total_duration: increment(run.elapsedSec),
    });
  }
  await batch.commit();
}
