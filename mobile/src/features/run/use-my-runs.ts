import { collection, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';

import { formatPace, ZERO_PACE } from './geo';

export interface MyRun {
  id: string;
  kind: 'outdoor' | 'indoor';
  distance: number;
  /** Seconds */
  duration: number;
  avgPace: string;
  timestamp: Timestamp | null;
}

/**
 * Normalises paces stored in older formats ("5:30", "5'3") to 5'30".
 * Ported from the web dashboard.
 */
function normalizePace(pace: unknown): string {
  if (typeof pace !== 'string' || !pace) return ZERO_PACE;
  if (/^\d+'\d{2}"$/.test(pace)) return pace;
  const parts = pace.split(/[:']/);
  if (parts.length >= 2) {
    const m = parts[0].trim() || '0';
    const s = (parts[1].replace(/[^0-9]/g, '') || '0').slice(0, 2).padStart(2, '0');
    return `${m}'${s}"`;
  }
  return pace;
}

/** The signed-in user's runs (users/{uid}/runs), newest first, plus totals. */
export function useMyRuns() {
  const { user } = useAuth();
  const [runs, setRuns] = useState<MyRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = query(collection(db, 'users', user.uid, 'runs'), orderBy('timestamp', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        setRuns(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              kind: String(data.type ?? 'outdoor').toLowerCase() === 'indoor' ? 'indoor' : 'outdoor',
              distance: Number(data.distance) || 0,
              duration: Number(data.duration ?? data.time) || 0,
              avgPace: normalizePace(data.avgPace ?? data.avgSpeed),
              timestamp: (data.timestamp ?? data.date ?? null) as Timestamp | null,
            };
          }),
        );
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load runs', error);
        setLoading(false);
      },
    );
  }, [user]);

  const totals = useMemo(() => {
    let outdoor = 0;
    let indoor = 0;
    let seconds = 0;
    for (const run of runs) {
      if (run.kind === 'outdoor') outdoor += run.distance;
      else indoor += run.distance;
      seconds += run.duration;
    }
    const total = outdoor + indoor;
    return {
      total,
      outdoor,
      indoor,
      avgDistance: runs.length > 0 ? total / runs.length : 0,
      avgPace: total > 0 ? formatPace(seconds / 60 / total) : ZERO_PACE,
    };
  }, [runs]);

  return { runs, totals, loading };
}

export function formatRunDate(ts: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const d = ts.toDate();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}
