// Firestore data shapes, ported as-is from web/src/App.tsx so the native app
// reads and writes the same documents as the existing web app.
import type { Timestamp } from 'firebase/firestore';

/** Firestore timestamps were stored inconsistently by the web app. */
export type FirestoreTime = Timestamp | string | number | null;

export type LatLng = [number, number];

export interface CharacterConfig {
  gender: 'male' | 'female' | 'other';
  hair: 'short' | 'long' | 'ponytail';
  top: 'tshirt' | 'hoodie' | 'shirt';
  bottom: 'shorts' | 'jeans' | 'training';
  socks: 'ankle' | 'long' | 'striped';
  shoes: 'sneakers' | 'dress' | 'sandals';
}

/** Collection: users/{uid} */
export interface UserData {
  uid: string;
  nickname: string;
  gender: string;
  crewIds: string[];
  total_indoor_dist: number;
  total_outdoor_dist: number;
  total_duration?: number;
  character_config?: CharacterConfig;
  /** Hex colour used for this runner on the map and tinting the 3D model. */
  avatar_color?: string;
  locationSharingSettings?: Record<string, string[]>;
  followers: string[];
  following: string[];
  isRunning?: boolean;
  activeRunStatus?: 'offline' | 'solo' | 'crew';
  isFirstLogin?: boolean;
  locationEnabled?: boolean;
  notificationsEnabled?: boolean;
  lastLocation?: LatLng | null;
  currentPace?: string;
  photoURL?: string;
  avatarType?: 'female' | 'male';
  profileImageUrl?: string;
}

export interface ActiveSession {
  id: string;
  /** Solo runs */
  uid?: string;
  nickname?: string;
  /** Group runs */
  hostId?: string;
  participants?: string[];
  crewId?: string;
  /** Solo runs: crews this run is shared with */
  sharedCrewIds?: string[];
  locationSharingSettings?: Record<string, string[]>;
  type: 'solo' | 'group';
  startTime: FirestoreTime;
  distance: number;
  pace: string;
  speed?: number;
  status: 'active' | 'finished' | 'paused' | 'running';
  location: LatLng | null;
}

export interface Room {
  id: string;
  name?: string;
  crewId: string;
  hostId: string;
  hostName: string;
  participants: string[];
  readyUids: string[];
  status: 'waiting' | 'active' | 'closed';
  createdAt: FirestoreTime;
  type: 'outdoor' | 'indoor';
  sessionId?: string;
}

export interface RunRecord {
  id: string;
  userId: string;
  type: 'Indoor' | 'Outdoor';
  distance: number;
  duration: number;
  avgPace: string;
  timestamp: FirestoreTime;
  imageUrl?: string;
}

export interface Crew {
  id: string;
  name: string;
  region: string;
  leaderUid: string;
  memberUids: string[];
  applicantUids: string[];
  profileImageUrl?: string;
}

export interface PostComment {
  authorNickname: string;
  text: string;
  timestamp: FirestoreTime;
}

export interface Post {
  id: string;
  visibility: 'social' | 'crew';
  crewId?: string;
  authorUid: string;
  authorNickname: string;
  content: string;
  imageUrl?: string;
  runData?: {
    distance: number;
    type: 'Indoor' | 'Outdoor';
  };
  likesCount: number;
  likedByUids?: string[];
  comments: PostComment[];
  timestamp: FirestoreTime;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  type: 'like' | 'comment' | 'follow' | 'crew_join_request' | 'kick';
  postId?: string;
  crewId?: string;
  crewName?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'read';
  timestamp: FirestoreTime;
  createdAt?: string;
}
