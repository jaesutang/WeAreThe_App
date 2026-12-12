import {
  collection,
  doc,
  documentId,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import type { Crew, UserData } from '@/types/models';

const toCrew = (id: string, data: object) => ({ ...(data as Omit<Crew, 'id'>), id }) as Crew;

/** Crews the signed-in user belongs to (live). */
export function useMyCrews() {
  const { user } = useAuth();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'crews'), where('memberUids', 'array-contains', user.uid));
    return onSnapshot(
      q,
      (snap) => {
        setCrews(snap.docs.map((d) => toCrew(d.id, d.data())));
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load crews', error);
        setLoading(false);
      },
    );
  }, [user]);

  return { crews, loading };
}

/** One crew (live); null once loaded if it does not exist (e.g. deleted). */
export function useCrew(crewId: string | undefined) {
  const [crew, setCrew] = useState<Crew | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!crewId) return;
    return onSnapshot(
      doc(db, 'crews', crewId),
      (snap) => {
        setCrew(snap.exists() ? toCrew(snap.id, snap.data()) : null);
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load crew', error);
        setLoading(false);
      },
    );
  }, [crewId]);

  return { crew, loading };
}

/**
 * Members of a crew with their live running status and last location, as the
 * web app's crew map reads them (users whose crewIds contain the crew).
 */
export function useCrewMembers(crewId: string | undefined) {
  const [members, setMembers] = useState<UserData[]>([]);

  useEffect(() => {
    if (!crewId) return;
    const q = query(collection(db, 'users'), where('crewIds', 'array-contains', crewId));
    return onSnapshot(
      q,
      (snap) => setMembers(snap.docs.map((d) => d.data() as UserData)),
      (error) => console.error('Failed to load crew members', error),
    );
  }, [crewId]);

  return members;
}

/** Profiles for a list of uids (e.g. join applicants), fetched once per change. */
export function useUsers(uids: string[]) {
  const [users, setUsers] = useState<UserData[]>([]);
  const key = [...uids].sort().join(',');

  useEffect(() => {
    const ids = key ? key.split(',') : [];
    if (ids.length === 0) {
      setUsers([]);
      return;
    }
    let cancelled = false;
    // Firestore "in" queries take at most 30 values.
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += 30) chunks.push(ids.slice(i, i + 30));
    Promise.all(
      chunks.map((chunk) => getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk)))),
    )
      .then((snaps) => {
        if (!cancelled) setUsers(snaps.flatMap((s) => s.docs.map((d) => d.data() as UserData)));
      })
      .catch((error) => console.error('Failed to load users', error));
    return () => {
      cancelled = true;
    };
  }, [key]);

  return users;
}

export const isRunningNow = (member: UserData) =>
  member.activeRunStatus === 'solo' || member.activeRunStatus === 'crew';

export interface CrewRunRecord {
  id: string;
  participants: string[];
  distance: number;
  /** Seconds */
  time: number;
  avgPace: string;
  timestamp: Timestamp | null;
}

/** Finished group runs of a crew (crew_run_records), newest first. */
export function useCrewRunRecords(crewId: string | undefined) {
  const [records, setRecords] = useState<CrewRunRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!crewId) return;
    const q = query(
      collection(db, 'crew_run_records'),
      where('crewId', '==', crewId),
      orderBy('timestamp', 'desc'),
      limit(50),
    );
    return onSnapshot(
      q,
      (snap) => {
        setRecords(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              participants: Array.isArray(data.participants) ? data.participants : [],
              distance: Number(data.distance) || 0,
              time: Number(data.time) || 0,
              avgPace: typeof data.avgPace === 'string' ? data.avgPace : '',
              timestamp: (data.timestamp ?? null) as Timestamp | null,
            };
          }),
        );
        setLoading(false);
      },
      (error) => {
        console.error('Failed to load crew run records', error);
        setLoading(false);
      },
    );
  }, [crewId]);

  return { records, loading };
}
