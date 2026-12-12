import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Crew, UserData } from '@/types/models';

/**
 * Crew writes, matching the web app so both apps keep the same data:
 * crews/{id}, crewNames/{lowercased name} (uniqueness), users/{uid}.crewIds,
 * and notifications for join requests and removals.
 */

export class CrewError extends Error {}

export async function createCrew(me: UserData, name: string, province: string, city: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new CrewError('크루 이름을 입력해 주세요.');

  const nameRef = doc(db, 'crewNames', trimmed.toLowerCase());
  if ((await getDoc(nameRef)).exists()) throw new CrewError('이미 사용 중인 크루 이름입니다.');

  const crewRef = doc(collection(db, 'crews'));
  const batch = writeBatch(db);
  batch.set(crewRef, {
    id: crewRef.id,
    name: trimmed,
    region: `${province} - ${city}`,
    leaderUid: me.uid,
    memberUids: [me.uid],
    applicantUids: [],
  });
  batch.set(nameRef, { crewId: crewRef.id });
  batch.update(doc(db, 'users', me.uid), { crewIds: arrayUnion(crewRef.id) });
  await batch.commit();
  return crewRef.id;
}

export async function applyToCrew(me: UserData, crew: Crew) {
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'notifications')), {
    type: 'crew_join_request',
    senderId: me.uid,
    senderName: me.nickname,
    recipientId: crew.leaderUid,
    crewId: crew.id,
    crewName: crew.name,
    status: 'pending',
    createdAt: new Date().toISOString(),
    timestamp: serverTimestamp(),
  });
  batch.update(doc(db, 'crews', crew.id), { applicantUids: arrayUnion(me.uid) });
  await batch.commit();
}

/** Leader accepts or rejects an applicant. */
export async function respondToApplicant(
  leaderUid: string,
  crew: Crew,
  applicantUid: string,
  accept: boolean,
) {
  // The web app shows requests as notifications; close those too.
  const requests = await getDocs(
    query(
      collection(db, 'notifications'),
      where('recipientId', '==', leaderUid),
      where('crewId', '==', crew.id),
      where('senderId', '==', applicantUid),
    ),
  ).catch(() => null);

  const batch = writeBatch(db);
  if (accept) {
    batch.update(doc(db, 'crews', crew.id), {
      memberUids: arrayUnion(applicantUid),
      applicantUids: arrayRemove(applicantUid),
    });
    batch.update(doc(db, 'users', applicantUid), { crewIds: arrayUnion(crew.id) });
  } else {
    batch.update(doc(db, 'crews', crew.id), { applicantUids: arrayRemove(applicantUid) });
  }
  requests?.docs
    .filter((d) => d.data().type === 'crew_join_request' && d.data().status === 'pending')
    .forEach((d) => batch.update(d.ref, { status: accept ? 'accepted' : 'rejected' }));
  await batch.commit();
}

export async function removeMember(leader: UserData, crew: Crew, memberUid: string) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', memberUid), { crewIds: arrayRemove(crew.id) });
  batch.update(doc(db, 'crews', crew.id), { memberUids: arrayRemove(memberUid) });
  await batch.commit();
  await addDoc(collection(db, 'notifications'), {
    recipientId: memberUid,
    senderId: leader.uid,
    senderName: leader.nickname,
    type: 'kick',
    crewId: crew.id,
    crewName: crew.name,
    status: 'pending',
    timestamp: serverTimestamp(),
  }).catch(() => {});
}

/** A leader can only leave when they are the last member; the crew is then deleted. */
export function leaveBlockedReason(me: string, crew: Crew): string | null {
  if (crew.leaderUid === me && crew.memberUids.length > 1) {
    return '다른 멤버가 있는 크루의 크루장은 탈퇴할 수 없습니다. 멤버를 모두 내보낸 뒤 탈퇴해 주세요.';
  }
  return null;
}

export async function leaveCrew(me: string, crew: Crew) {
  const blocked = leaveBlockedReason(me, crew);
  if (blocked) throw new CrewError(blocked);

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', me), { crewIds: arrayRemove(crew.id) });
  if (crew.leaderUid === me) {
    batch.delete(doc(db, 'crews', crew.id));
    batch.delete(doc(db, 'crewNames', crew.name.toLowerCase()));
  } else {
    batch.update(doc(db, 'crews', crew.id), { memberUids: arrayRemove(me) });
  }
  await batch.commit();
}
