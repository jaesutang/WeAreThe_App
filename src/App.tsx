/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext, useRef, useMemo } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  NavLink, 
  Navigate, 
  useNavigate,
  Link,
  useLocation,
  useParams,
  useSearchParams
} from 'react-router-dom';
import { 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  collection, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp, 
  increment,
  getDoc,
  where,
  limit,
  getDocs,
  writeBatch,
  arrayUnion,
  arrayRemove,
  Timestamp
} from 'firebase/firestore';
import { 
  LayoutDashboard, 
  Users, 
  UserCircle, 
  Dumbbell, 
  Map as MapIcon, 
  LogOut, 
  Plus, 
  QrCode, 
  Scan, 
  Play, 
  Square, 
  Pause,
  Save,
  CheckCircle2,
  ChevronRight,
  User as UserIcon,
  Mars,
  Venus,
  Heart,
  MessageCircle,
  Search,
  X,
  Bell,
  Check,
  Share2,
  Globe,
  History,
  Activity,
  Zap,
  BarChart3,
  Trash2,
  ChevronLeft,
  Shield,
  UserPlus,
  UserMinus,
  MessageSquare,
  Camera,
  RotateCcw,
  Settings,
  Edit2,
  AlertTriangle,
  Navigation
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { MapContainer, TileLayer, Polyline, useMap, Circle, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Toaster, toast } from 'sonner';

import { auth, db, storage, loginWithGoogle, logout, OperationType, handleFirestoreError } from './firebase';
import { ref, uploadString, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': MyModelViewerProps;
    }
  }
}

interface MyModelViewerProps extends React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> {
  src?: string;
  alt?: string;
  'auto-rotate'?: boolean;
  'camera-controls'?: boolean;
  'environment-image'?: string;
  'shadow-intensity'?: string;
  'shadow-softness'?: string;
  'exposure'?: string;
  'autoplay'?: boolean;
  'animation-name'?: string;
}

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial } from '@react-three/drei';

// --- Utilities ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const ConfirmModal = ({ isOpen, message, onConfirm, onCancel, confirmText = "확인", cancelText = "취소", isDestructive = true }: { isOpen: boolean, message: string, onConfirm: () => void, onCancel: () => void, confirmText?: string, cancelText?: string, isDestructive?: boolean }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[999] bg-black/60 flex flex-col justify-center items-center p-6 backdrop-blur-sm">
      <div className="bg-neutral-800 rounded-3xl p-6 w-full max-w-sm border border-white/10 shadow-2xl">
        <p className="text-white font-bold text-lg mb-6 text-center leading-relaxed whitespace-pre-line">{message}</p>
        <div className="flex gap-4">
          <button onClick={(e) => { e.stopPropagation(); onCancel(); }} className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-2xl text-white font-bold transition-colors">{cancelText}</button>
          <button onClick={(e) => { e.stopPropagation(); onConfirm(); }} className={`flex-1 py-3 rounded-2xl text-white font-bold transition-colors ${isDestructive ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'}`}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
};

const sendRunNotification = async (user: any, userData: any, crewIds: string[], type: 'start' | 'finish') => {
  if (!user || !crewIds || crewIds.length === 0) return;
  const name = userData?.nickname || user.displayName || 'Runner';
  const message = type === 'start' 
    ? `[${name}]님이 런닝을 시작했습니다!` 
    : `[${name}]님이 런닝을 종료했습니다.`;
    
  for (const crewId of crewIds) {
    if (!crewId) continue;
    const visibleToUids = userData?.locationSharingSettings?.[crewId] || null;
    await addDoc(collection(db, 'notifications'), {
      senderId: user.uid,
      senderName: name,
      crewId: crewId,
      visibleToUids: visibleToUids,
      message: message,
      timestamp: serverTimestamp()
    }).catch(err => console.error("Error sending notification:", err));
  }
};

/// --- Constants ---
const REGIONS: Record<string, string[]> = {
  "서울": ["강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구", "노원구", "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구", "성동구", "성북구", "송파구", "양천구", "영등포구", "용산구", "은평구", "종로구", "중구", "중랑구"],
  "부산": ["중구", "서구", "동구", "영도구", "부산진구", "동래구", "남구", "북구", "해운대구", "사하구", "금정구", "강서구", "연제구", "수영구", "사상구", "기장군"],
  "대구": ["중구", "동구", "서구", "남구", "북구", "수성구", "달서구", "달성군", "군위군"],
  "인천": ["중구", "동구", "미추홀구", "연수구", "남동구", "부평구", "계양구", "서구", "강화군", "옹진군"],
  "광주": ["동구", "서구", "남구", "북구", "광산구"],
  "대전": ["동구", "중구", "서구", "유성구", "대덕구"],
  "울산": ["중구", "남구", "동구", "북구", "울주군"],
  "세종": ["세종시"],
  "경기": ["수원시", "성남시", "의정부시", "안양시", "부천시", "광명시", "평택시", "동두천시", "안산시", "고양시", "과천시", "구리시", "남양주시", "오산시", "시흥시", "군포시", "의왕시", "하남시", "용인시", "파주시", "이천시", "안성시", "김포시", "화성시", "광주시", "양주시", "포천시", "여주시", "연천군", "가평군", "양평군"],
  "강원": ["춘천시", "원주시", "강릉시", "동해시", "태백시", "속초시", "삼척시", "홍천군", "횡성군", "영월군", "평창군", "정선군", "철원군", "화천군", "양구군", "인제군", "고성군", "양양군"],
  "충북": ["청주시", "충주시", "제천시", "보은군", "옥천군", "영동군", "증평군", "진천군", "괴산군", "음성군", "단양군"],
  "충남": ["천안시", "공주시", "보령시", "아산시", "서산시", "논산시", "계룡시", "당진시", "금산군", "부여군", "서천군", "청양군", "홍성군", "예산군", "태안군"],
  "전북": ["전주시", "군산시", "익산시", "정읍시", "남원시", "김제시", "완주군", "진안군", "무주군", "장수군", "임실군", "순창군", "고창군", "부안군"],
  "전남": ["목포시", "여수시", "순천시", "나주시", "광양시", "담양군", "곡성군", "구례군", "고흥군", "보성군", "화순군", "장흥군", "강진군", "해남군", "영암군", "무안군", "함평군", "영광군", "장성군", "완도군", "진도군", "신안군"],
  "경북": ["포항시", "경주시", "김천시", "안동시", "구미시", "영주시", "상주시", "영천시", "문경시", "경산시", "의성군", "청송군", "영양군", "영덕군", "청도군", "고령군", "성주군", "칠곡군", "예천군", "봉화군", "울진군", "울릉군"],
  "경남": ["창원시", "진주시", "통영시", "사천시", "김해시", "밀양시", "거제시", "양산시", "의령군", "함안군", "창녕군", "고성군", "남해군", "하동군", "산청군", "함양군", "거창군", "합천군"],
  "제주": ["제주시", "서귀포시"]
};

// --- Types ---
interface UserData {
  uid: string;
  nickname: string;
  gender: string;
  crewIds: string[];
  total_indoor_dist: number;
  total_outdoor_dist: number;
  total_duration?: number;
  character_config?: {
    gender: 'male' | 'female' | 'other';
    hair: 'short' | 'long' | 'ponytail';
    top: 'tshirt' | 'hoodie' | 'shirt';
    bottom: 'shorts' | 'jeans' | 'training';
    socks: 'ankle' | 'long' | 'striped';
    shoes: 'sneakers' | 'dress' | 'sandals';
  };
  locationSharingSettings?: Record<string, string[]>;
  followers: string[];
  following: string[];
  isRunning?: boolean;
  activeRunStatus?: 'offline' | 'solo' | 'crew';
  isFirstLogin?: boolean;
  locationEnabled?: boolean;
  notificationsEnabled?: boolean;
  lastLocation?: [number, number] | null;
  currentPace?: string;
  photoURL?: string;
  avatarType?: 'female' | 'male';
  profileImageUrl?: string;
}

interface ActiveSession {
  id: string;
  uid?: string; // For solo
  nickname?: string; // Added for display
  hostId?: string; // For group
  participants?: string[]; // For group
  crewId?: string;
  sharedCrewIds?: string[]; // For solo selective sharing
  locationSharingSettings?: Record<string, string[]>;
  type: 'solo' | 'group';
  startTime: any;
  distance: number;
  pace: string;
  speed?: number;
  status: 'active' | 'finished' | 'paused' | 'running';
  location: [number, number] | null;
}

interface Room {
  id: string;
  name?: string;
  crewId: string;
  hostId: string;
  hostName: string;
  participants: string[];
  readyUids: string[];
  status: 'waiting' | 'active' | 'closed';
  createdAt: any;
  type: 'outdoor' | 'indoor';
  sessionId?: string;
}

interface RunRecord {
  id: string;
  userId: string;
  type: 'Indoor' | 'Outdoor';
  distance: number;
  duration: number;
  avgPace: string;
  timestamp: any;
  imageUrl?: string;
}

interface Crew {
  id: string;
  name: string;
  region: string;
  leaderUid: string;
  memberUids: string[];
  applicantUids: string[];
  profileImageUrl?: string;
}

interface Post {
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
  comments: {
    authorNickname: string;
    text: string;
    timestamp: any;
  }[];
  timestamp: any;
}

interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  type: 'like' | 'comment' | 'follow' | 'crew_join_request' | 'kick';
  postId?: string;
  crewId?: string;
  crewName?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'read';
  timestamp: any;
  createdAt?: string;
}

// --- Context ---
interface AuthContextType {
  user: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  isAuthReady: boolean;
  loginAsTestUser: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isAuthReady: false,
  loginAsTestUser: () => {},
  logout: async () => {},
});

const useAuth = () => useContext(AuthContext);

// --- Components ---

const LoadingScreen = () => (
  <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-50">
    <motion.div 
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      className="w-12 h-12 border-4 border-neutral-200 border-t-neutral-900 rounded-full"
    />
    <p className="mt-4 text-neutral-500 font-medium">피트니스 허브를 불러오는 중...</p>
  </div>
);

const LoginScreen = () => {
  const { loginAsTestUser } = useAuth();
  
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-900 text-white p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md text-center"
      >
        <div className="mb-8 flex justify-center">
          <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-xl rotate-3">
            <Dumbbell className="w-10 h-10 text-neutral-900" />
          </div>
        </div>
        <h1 className="text-4xl font-bold mb-2 tracking-tight">피트니스 & 소셜 허브</h1>
        <p className="text-neutral-400 mb-12">기록을 남기고, 성장하고, 크루원들과 연결되세요.</p>
        
        <div className="space-y-4">
          <button 
            onClick={loginWithGoogle}
            className="w-full bg-white text-neutral-900 font-semibold py-4 px-6 rounded-xl flex items-center justify-center gap-3 hover:bg-neutral-100 transition-colors shadow-lg"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
            Google로 계속하기
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const BottomNav = () => (
  <nav className="fixed bottom-0 left-0 right-0 bg-neutral-900/80 backdrop-blur-xl border-t border-white/10 px-4 py-2 flex justify-around items-center z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.5)]">
    <NavButton to="/" icon={<LayoutDashboard size={24} />} label="Home" />
    <NavButton to="/crew" icon={<Users size={24} />} label="Crew" />
    <NavButton to="/personal" icon={<Activity size={24} />} label="Personal" />
    <NavButton to="/character" icon={<UserCircle size={24} />} label="CHARACTER" />
  </nav>
);

const NavButton = ({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) => (
  <NavLink 
    to={to} 
    className={({ isActive }) => cn(
      "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
      isActive ? "text-neutral-900" : "text-neutral-400 hover:text-neutral-600"
    )}
  >
    {icon}
    <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
  </NavLink>
);

const NotificationBell = ({ className, variant = 'fab' }: { className?: string, variant?: 'fab' | 'icon' }) => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const unreadCount = notifications.filter(n => n.status === 'pending').length;

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Notification[];
      setNotifications(notifs);
    }, (error) => {
      console.error("Error fetching notifications:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const handleNotificationClick = async (notif: Notification) => {
    if (notif.type === 'crew_join_request') return; // Handled by buttons

    if (notif.status === 'pending') {
      try {
        await updateDoc(doc(db, 'notifications', notif.id), { status: 'read' });
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }

    setIsPanelOpen(false);

    if (notif.type === 'follow') {
      navigate('/social');
    } else if (notif.type === 'like' || notif.type === 'comment') {
      navigate('/social');
      setTimeout(() => {
        const element = document.getElementById(`post-${notif.postId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    }
  };

  const handleCrewRequest = async (notif: Notification, action: 'accept' | 'reject') => {
    try {
      const batch = writeBatch(db);
      if (action === 'accept') {
        // Add to crew members
        batch.update(doc(db, 'crews', notif.crewId!), {
          memberUids: arrayUnion(notif.senderId),
          applicantUids: arrayRemove(notif.senderId)
        });
        // Add crew to user's crewIds
        batch.update(doc(db, 'users', notif.senderId), {
          crewIds: arrayUnion(notif.crewId)
        });
        // Update notification status
        batch.update(doc(db, 'notifications', notif.id), {
          status: 'accepted'
        });
        await batch.commit();
        alert("가입을 수락했습니다.");
      } else {
        // Remove from applicants even if rejected
        batch.update(doc(db, 'crews', notif.crewId!), {
          applicantUids: arrayRemove(notif.senderId)
        });
        batch.update(doc(db, 'notifications', notif.id), {
          status: 'rejected'
        });
        await batch.commit();
        alert("가입을 거절했습니다.");
      }
    } catch (error) {
      console.error("Error handling crew request:", error);
      alert("처리에 실패했습니다.");
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsPanelOpen(true)}
        className={cn(
          variant === 'fab' 
            ? "w-14 h-14 bg-neutral-900 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-105 transition-transform border-4 border-white relative"
            : "p-3 bg-white/5 rounded-2xl text-white hover:bg-white/10 transition-colors relative",
          className
        )}
      >
        <Bell size={variant === 'fab' ? 24 : 20} />
        {unreadCount > 0 && (
          <span className={cn(
            "absolute bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white",
            variant === 'fab' ? "-top-1 -right-1 w-6 h-6" : "top-2 right-2 w-4 h-4 border-neutral-900"
          )}>
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isPanelOpen && (
          <>
            {/* Transparent backdrop for click-outside-to-close */}
            <div 
              className="fixed inset-0 z-[110]" 
              onClick={() => setIsPanelOpen(false)} 
            />
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="fixed top-20 right-4 w-80 md:w-96 max-w-[calc(100vw-2rem)] bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl z-[120] flex flex-col overflow-hidden"
            >
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-neutral-900">
                <h2 className="text-sm font-bold tracking-tight text-white uppercase tracking-widest">알림</h2>
                <button onClick={() => setIsPanelOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg text-neutral-500 transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[60vh] custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-neutral-500 font-medium">새로운 알림이 없습니다.</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      onClick={() => handleNotificationClick(notif)}
                      className={cn(
                        "p-3 rounded-xl border transition-all cursor-pointer",
                        notif.status !== 'pending' 
                          ? "bg-white/5 border-transparent opacity-50" 
                          : "bg-white/10 border-white/5 shadow-lg"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-7 h-7 bg-blue-500 rounded-lg flex items-center justify-center text-white text-[10px] font-bold">
                          {notif.senderName ? notif.senderName[0].toUpperCase() : '?'}
                        </div>
                        <p className="text-xs font-bold text-white">{notif.senderName}</p>
                      </div>
                      <p className="text-xs text-neutral-300 leading-relaxed">
                        {notif.type === 'like' ? 'liked your post' : 
                         notif.type === 'comment' ? 'commented on your post' :
                         notif.type === 'follow' ? 'started following you' : 
                         notif.type === 'kick' ? 'removed you from the crew' : 
                         notif.type === 'crew_join_request' ? `${notif.senderName}님이 ${notif.crewName} 크루 가입을 요청했습니다.` : 'interacted with you'}
                      </p>
                      
                      {notif.type === 'crew_join_request' && notif.status === 'pending' && (
                        <div className="flex gap-2 mt-3">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleCrewRequest(notif, 'accept'); }}
                            className="flex-1 bg-blue-500 text-white text-[10px] font-bold py-2 rounded-lg hover:bg-blue-600 transition-all active:scale-95"
                          >
                            수락
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleCrewRequest(notif, 'reject'); }}
                            className="flex-1 bg-white/10 text-white text-[10px] font-bold py-2 rounded-lg hover:bg-white/20 transition-all active:scale-95"
                          >
                            거절
                          </button>
                        </div>
                      )}

                      <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest mt-2">
                        {notif.timestamp?.toDate ? notif.timestamp.toDate().toLocaleTimeString() : 'Just now'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

// --- Screens ---

const OnboardingScreen = () => {
  const { user, logout } = useAuth();
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!nickname) return setError('닉네임을 입력해주세요');
    
    // Validation: Only English letters, numbers, and special characters allowed. NO Korean.
    const nicknameRegex = /^[a-zA-Z0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]+$/;
    if (!nicknameRegex.test(nickname)) {
      return setError('닉네임은 영어, 숫자, 기호만 사용할 수 있습니다.');
    }

    setLoading(true);
    setError('');

    try {
      // Check uniqueness via 'nicknames' collection
      const nicknameRef = doc(db, 'nicknames', nickname.toLowerCase());
      const nicknameSnap = await getDoc(nicknameRef);
      
      if (nicknameSnap.exists()) {
        setLoading(false);
        return setError('이미 사용 중인 닉네임입니다.');
      }

      const batch = writeBatch(db);
      
      // Create user profile
      const userRef = doc(db, 'users', user.uid);
      const userData: UserData = {
        uid: user.uid,
        nickname,
        gender,
        crewIds: [],
        total_indoor_dist: 0,
        total_outdoor_dist: 0,
        character_config: {
          gender: 'male',
          hair: 'short',
          top: 'tshirt',
          bottom: 'shorts',
          socks: 'ankle',
          shoes: 'sneakers'
        },
        followers: [],
        following: [],
        isRunning: false,
        activeRunStatus: 'offline',
        isFirstLogin: true,
        locationEnabled: true,
        notificationsEnabled: true,
        photoURL: user.photoURL || undefined,
        lastLocation: null,
        avatarType: 'female',
        profileImageUrl: "/image_16c4ba.jpg" // Initial placeholder until saved in Character tab
      };
      batch.set(userRef, userData);
      
      // Reserve nickname
      batch.set(nicknameRef, { uid: user.uid });
      
      await batch.commit();
    } catch (err) {
      console.error(err);
      setError('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-8 flex flex-col justify-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold tracking-tight mb-2">환영합니다!</h1>
        <p className="text-neutral-500 mb-8">피트니스 프로필을 설정해볼까요?</p>

        <form onSubmit={handleOnboarding} className="space-y-6">
          <div className="flex justify-end mb-4">
            <button 
              type="button"
              onClick={logout}
              className="text-xs font-bold text-neutral-400 hover:text-red-500 uppercase tracking-widest flex items-center gap-1"
            >
              <LogOut size={14} /> 로그아웃
            </button>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Nickname</label>
            <input 
              type="text" 
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. FitnessPro123"
              className="w-full bg-neutral-50 border border-neutral-200 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
            />
            <p className="text-[10px] text-neutral-400 mt-2 uppercase font-bold tracking-widest">영어, 숫자, 기호만 사용 가능합니다</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Gender</label>
            <div className="grid grid-cols-2 gap-3">
              {(['Male', 'Female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={cn(
                    "py-3 rounded-xl border-2 font-bold text-sm transition-all",
                    gender === g ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-100 bg-neutral-50 text-neutral-400"
                  )}
                >
                  {g === 'Male' ? '남성' : '여성'}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-neutral-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-neutral-800 transition-all disabled:opacity-50"
          >
            {loading ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" /> : "시작하기"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const AVATAR_SHEET = "/image_16c4ba.jpg";

const customParts = [
  { id: 'gender', label: '성별', options: [{value: 'male', label: '남성'}, {value: 'female', label: '여성'}, {value: 'other', label: '기타'}] },
  { id: 'hair', label: '헤어', options: [{value: 'short', label: '짧은 머리'}, {value: 'long', label: '긴 머리'}, {value: 'ponytail', label: '포니테일'}] },
  { id: 'top', label: '상의', options: [{value: 'tshirt', label: '티셔츠'}, {value: 'hoodie', label: '후드티'}, {value: 'shirt', label: '셔츠'}] },
  { id: 'bottom', label: '하의', options: [{value: 'shorts', label: '반바지'}, {value: 'jeans', label: '청바지'}, {value: 'training', label: '트레이닝 복'}] },
  { id: 'socks', label: '양말', options: [{value: 'ankle', label: '발목 양말'}, {value: 'long', label: '긴 양말'}, {value: 'striped', label: '줄무늬 양말'}] },
  { id: 'shoes', label: '신발', options: [{value: 'sneakers', label: '운동화'}, {value: 'dress', label: '구두'}, {value: 'sandals', label: '샌들'}] },
];

const CharacterScreen = () => {
  const { user, userData } = useAuth();
  const [saving, setSaving] = useState(false);
  const defaultCustomization = {
    gender: 'male',
    hair: 'short',
    top: 'tshirt',
    bottom: 'shorts',
    socks: 'ankle',
    shoes: 'sneakers',
  };

  const [customization, setCustomization] = useState<Record<string, string>>(defaultCustomization);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (userData?.character_config && !isInitialized) {
      const config = { ...defaultCustomization, ...userData.character_config } as Record<string, any>;
      delete config.shape;
      delete config.avatarShape;
      setCustomization(config as Record<string, string>);
      setIsInitialized(true);
    }
  }, [userData?.character_config, isInitialized]);

  const handleSelectOption = (categoryId: string, option: string) => {
    setCustomization(prev => ({
      ...prev,
      [categoryId]: option
    }));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        character_config: customization
      });
      toast.success("캐릭터 커스텀이 저장되었습니다!");
    } catch (error) {
      console.error("Error saving avatar:", error);
      toast.error("저장 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col pb-[120px]">
      {/* 3D Character Viewer Area (Top) */}
      <div className="h-[45vh] bg-neutral-800 relative rounded-b-[40px] overflow-hidden shadow-2xl border-b border-white/10 shrink-0">
        <model-viewer
          src="https://cdn.jsdelivr.net/gh/jaesutang/We-are-the-Asset@main/man_anim.glb"
          alt="3D Character"
          auto-rotate
          camera-controls
          autoplay
          environment-image="neutral"
          style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
        />
        <div className="absolute top-12 left-6 right-6">
          <h1 className="text-3xl font-black text-white tracking-tighter drop-shadow-lg">Character</h1>
          <p className="text-white/70 font-bold uppercase tracking-widest text-xs drop-shadow-md">Customize your look</p>
        </div>
      </div>

      {/* Customization Options (Bottom, Scrollable) */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
        {customParts.map(part => (
          <div key={part.id}>
            <h3 className="text-white/50 text-xs font-bold mb-3 tracking-widest uppercase">{part.label}</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {part.options.map(option => {
                const isSelected = customization[part.id] === option.value;
                return (
                  <button
                    key={option.value}
                    onClick={() => handleSelectOption(part.id, option.value)}
                    className={cn(
                      "whitespace-nowrap px-6 py-3 rounded-2xl font-bold transition-all text-sm",
                      isSelected
                        ? "bg-[#ff6600] text-white shadow-[0_0_20px_rgba(255,102,0,0.3)]"
                        : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Save Button */}
      <div className="fixed bottom-[90px] left-6 right-6 z-10 pointer-events-none">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-5 bg-white text-neutral-900 rounded-[28px] font-black text-lg tracking-tighter shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 pointer-events-auto"
        >
          {saving ? "저장 중..." : "적용하기 (Apply)"}
        </button>
      </div>
    </div>
  );
};

const RunSummaryScreen = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { distance, time, avgPace, type } = location.state || { distance: 0, time: 0, avgPace: "0'00\"", type: 'outdoor' };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSave = async () => {
    if (!user) return;
    try {
      const runData = {
        userId: user.uid,
        timestamp: serverTimestamp(),
        distance: distance,
        duration: time,
        avgPace: avgPace,
        type: type
      };
      
      const batch = writeBatch(db);
      const runRef = doc(collection(db, 'users', user.uid, 'runs'));
      batch.set(runRef, runData);

      // Update user stats
      const userRef = doc(db, 'users', user.uid);
      
      batch.update(userRef, {
        total_outdoor_dist: increment(type === 'outdoor' ? distance : 0),
        total_indoor_dist: increment(type === 'indoor' ? distance : 0),
        total_duration: increment(time),
        isRunning: false,
        activeRunStatus: 'offline'
      });

      // Cleanup active session
      batch.delete(doc(db, 'active_sessions', user.uid));

      await batch.commit();
      toast.success("러닝 기록이 저장되었습니다!");
      navigate('/');
    } catch (error) {
      console.error("Error saving run:", error);
      toast.error("기록 저장에 실패했습니다.");
    }
  };

  const handleCancel = async () => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), { 
          isRunning: false,
          activeRunStatus: 'offline'
        });
        await deleteDoc(doc(db, 'active_sessions', user.uid));
      } catch (e) {}
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex flex-col items-center justify-center p-8">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md space-y-12 text-center"
      >
        <div className="space-y-2">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-[0.3em]">러닝 요약</p>
          <h1 className="text-4xl font-black tracking-tighter">수고하셨습니다!</h1>
        </div>

        <div className="grid grid-cols-1 gap-10">
          <div>
            <p className="text-7xl font-black tracking-tighter leading-none">{distance.toFixed(2)}</p>
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-[0.2em] mt-2">Kilometers</p>
          </div>
          
          <div className="flex justify-around">
            <div>
              <p className="text-3xl font-black tracking-tighter">{formatTime(time)}</p>
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] mt-1">Time</p>
            </div>
            <div>
              <p className="text-3xl font-black tracking-tighter">{avgPace}</p>
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.2em] mt-1">Avg Pace</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 w-full">
          <button 
            onClick={handleSave}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-5 rounded-2xl transition-colors text-lg uppercase tracking-widest"
          >
            저장 (Save)
          </button>
          <button 
            onClick={handleCancel}
            className="w-full bg-neutral-800 hover:bg-neutral-700 text-neutral-400 font-black py-5 rounded-2xl transition-colors text-lg uppercase tracking-widest"
          >
            취소 (Cancel)
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const OnboardingModal = ({ isOpen, onClose, user }: { isOpen: boolean, onClose: () => void, user: FirebaseUser }) => {
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleStart = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        isFirstLogin: false,
        locationEnabled,
        notificationsEnabled
      });
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[500] bg-black/80 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-neutral-900 border border-white/10 rounded-3xl p-6 w-full max-w-sm"
      >
        <h2 className="text-2xl font-bold text-white mb-2">Welcome to RUN</h2>
        <p className="text-neutral-400 mb-6 text-sm">Please set your initial permissions to get started.</p>

        <div className="space-y-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-bold">Location Service</p>
              <p className="text-neutral-500 text-xs">Required for outdoor tracking</p>
            </div>
            <button 
              onClick={() => setLocationEnabled(!locationEnabled)}
              className={`w-12 h-6 rounded-full transition-colors relative ${locationEnabled ? 'bg-green-500' : 'bg-neutral-700'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${locationEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-bold">Crew Notifications</p>
              <p className="text-neutral-500 text-xs">Get cheers and updates</p>
            </div>
            <button 
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`w-12 h-6 rounded-full transition-colors relative ${notificationsEnabled ? 'bg-green-500' : 'bg-neutral-700'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${notificationsEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>
        </div>

        <button 
          onClick={handleStart}
          disabled={saving}
          className="w-full bg-white text-neutral-900 font-bold py-4 rounded-xl"
        >
          {saving ? 'Saving...' : 'Start'}
        </button>
      </motion.div>
    </div>
  );
};

const SettingsModal = ({ isOpen, onClose, userData, user }: { isOpen: boolean, onClose: () => void, userData: UserData, user: FirebaseUser }) => {
  const [locationEnabled, setLocationEnabled] = useState(userData.locationEnabled ?? true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(userData.notificationsEnabled ?? true);
  const [wiping, setWiping] = useState(false);
  const [showConfirmWipe, setShowConfirmWipe] = useState(false);

  if (!isOpen) return null;

  const toggleLocation = async () => {
    const newVal = !locationEnabled;
    setLocationEnabled(newVal);
    await updateDoc(doc(db, 'users', user.uid), { locationEnabled: newVal });
  };

  const toggleNotifications = async () => {
    const newVal = !notificationsEnabled;
    setNotificationsEnabled(newVal);
    await updateDoc(doc(db, 'users', user.uid), { notificationsEnabled: newVal });
  };

  const handleWipeData = async () => {
    setWiping(true);
    try {
      // Fetch all runs
      const q = query(collection(db, 'users', user.uid, 'runs'));
      const snap = await getDocs(q);
      
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      
      // Reset user stats
      batch.update(doc(db, 'users', user.uid), {
        total_outdoor_dist: 0,
        total_indoor_dist: 0,
        total_duration: 0
      });

      await batch.commit();
      toast.success("모든 기록이 초기화되었습니다.");
      setShowConfirmWipe(false);
      onClose();
    } catch (e) {
      console.error(e);
      toast.error("초기화에 실패했습니다.");
    } finally {
      setWiping(false);
    }
  };

  if (showConfirmWipe) {
    return (
      <div className="fixed inset-0 z-[600] bg-black/90 flex items-center justify-center p-6">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-neutral-900 border border-red-500/30 p-6 rounded-3xl w-full max-w-sm"
        >
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-white text-center mb-2">경고</h2>
          <p className="text-neutral-400 text-center mb-6 text-sm">
            모든 런닝 기록과 누적 통계가 삭제됩니다.<br/>이 작업은 되돌릴 수 없습니다.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowConfirmWipe(false)}
              disabled={wiping}
              className="flex-1 py-3 rounded-xl bg-neutral-800 text-white font-bold hover:bg-neutral-700 transition-colors disabled:opacity-50"
            >
              취소
            </button>
            <button
              onClick={handleWipeData}
              disabled={wiping}
              className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-400 transition-colors disabled:opacity-50"
            >
              {wiping ? '삭제 중...' : '계속 진행'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[500] bg-black/80 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-neutral-900 border border-white/10 rounded-3xl p-6 w-full max-w-sm relative"
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-neutral-400 hover:text-white">
          <X size={24} />
        </button>
        <h2 className="text-2xl font-bold text-white mb-6">Settings</h2>

        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-white font-bold">Location Service</p>
              <button 
                onClick={toggleLocation}
                className={`w-12 h-6 rounded-full transition-colors relative ${locationEnabled ? 'bg-green-500' : 'bg-neutral-700'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${locationEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            {!locationEnabled && (
              <p className="text-amber-400 text-xs font-medium">위치를 끄면 실외런닝을 할 수 없습니다.</p>
            )}
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-white font-bold">Crew Notifications</p>
              <button 
                onClick={toggleNotifications}
                className={`w-12 h-6 rounded-full transition-colors relative ${notificationsEnabled ? 'bg-green-500' : 'bg-neutral-700'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${notificationsEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            {!notificationsEnabled && (
              <p className="text-amber-400 text-xs font-medium">알림을 끄면 크루원들의 활동, 응원을 알림으로 받지 못합니다.</p>
            )}
          </div>

          <div className="pt-4 border-t border-white/10">
            <button
              onClick={() => setShowConfirmWipe(true)}
              disabled={wiping}
              className="w-full py-4 rounded-xl bg-red-500/10 text-red-500 font-bold hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
            >
              모든 런닝 기록 초기화
            </button>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest text-center mt-2 font-bold">
              Danger Zone
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const Dashboard = () => {
  const { user, userData, logout } = useAuth();
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [allRuns, setAllRuns] = useState<RunRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [stats, setStats] = useState({
    totalDist: 0,
    outdoorDist: 0,
    indoorDist: 0,
    avgPace: "0'00\""
  });

  const normalizePaceDisplay = (pace: any) => {
    if (typeof pace !== 'string' || !pace) return "0'00\"";
    if (pace.match(/^\d+'\d{2}"$/)) return pace;
    const parts = pace.split(/[:']/);
    if (parts.length >= 2) {
      const m = parts[0].trim();
      const s = parts[1].replace(/[^0-9]/g, '').trim();
      return `${m || 0}'${(s || '0').slice(0, 2).padStart(2, '0')}"`;
    }
    return pace;
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    const qAll = query(collection(db, 'users', user.uid, 'runs'), orderBy('timestamp', 'desc'));
    
    const unsub = onSnapshot(qAll, (snapAll) => {
      // Delete forced 1km/3km records as requested
      snapAll.docs.forEach(async (d) => {
        const dist = d.data().distance;
        if (dist === 1 || dist === 3) {
          await deleteDoc(d.ref).catch(e => console.error("Delete failed", e));
        }
      });

      const allRunsData = snapAll.docs
        .map(d => ({ 
        id: d.id, 
        ...d.data(),
        distance: d.data().distance || 0,
        time: d.data().duration || d.data().time || 0,
        avgPace: normalizePaceDisplay(d.data().avgPace || d.data().avgSpeed),
        type: d.data().type || 'Outdoor',
        date: d.data().timestamp || d.data().date
      }));

      const formattedRuns = allRunsData.map(r => ({
        id: r.id,
        userId: user.uid,
        type: r.type,
        distance: r.distance,
        duration: r.time,
        avgPace: r.avgPace,
        timestamp: r.date
      }));

      setAllRuns(formattedRuns);

      let totalOutdoor = 0;
      let totalIndoor = 0;
      let totalDuration = 0;

      allRunsData.forEach(r => {
        let runTime = r.time || 0;
        const dist = r.distance || 0;

        if (r.type === 'Outdoor' || r.type === 'outdoor') totalOutdoor += dist;
        else totalIndoor += dist;
        totalDuration += runTime;
      });

      const totalDist = totalOutdoor + totalIndoor;
      
      let paceStr = "0'00\"";
      if (totalDist > 0) {
        // TRUE MATH: (Total Seconds) / (Total Kilometers)
        const totalSecondsPerKm = totalDuration / totalDist;
        const mins = Math.floor(totalSecondsPerKm / 60);
        const secs = Math.round(totalSecondsPerKm % 60);
        paceStr = `${mins}'${secs.toString().padStart(2, '0')}"`;
      }

      setStats({
        totalDist,
        outdoorDist: totalOutdoor,
        indoorDist: totalIndoor,
        avgPace: paceStr
      });

      setLoading(false);
    }, (error) => {
      console.error("Error fetching dashboard data:", error);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  useEffect(() => {
    setRuns(allRuns.slice(0, page * 5));
    setHasMore(allRuns.length > page * 5);
  }, [page, allRuns]);

  if (!userData || !user) return null;

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col pb-32 md:pb-24">
      {userData.isFirstLogin && (
        <OnboardingModal isOpen={true} onClose={() => {}} user={user} />
      )}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} userData={userData} user={user} />

      {/* Top Header */}
      <header className="h-16 bg-neutral-900 flex items-center justify-between px-6 border-b border-white/5 z-20">
        <div className="flex items-center gap-2">
          <span className="text-white font-black text-xl tracking-tighter italic">RUN</span>
          <span className="text-white/40 font-bold text-sm tracking-widest uppercase ml-2">{userData.nickname || "Hayoung"}</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setIsSettingsOpen(true)} className="text-white/40 hover:text-white transition-colors">
            <Settings size={20} />
          </button>
          <button onClick={logout} className="text-white/40 hover:text-white transition-colors">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Top Section: 3D HERO + Stats */}
      <div className="flex flex-col md:flex-row items-center w-full px-6 pt-12 pb-12 md:h-[600px] border-b border-white/5 bg-gradient-to-b from-neutral-900 to-black relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#ff6600]/10 rounded-full blur-[120px] pointer-events-none" />
        
        {/* Left Half: 3D Character Hero */}
        <div className="w-full md:w-1/2 flex justify-center items-center mb-10 md:mb-0">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="w-64 h-64 md:w-80 md:h-80 rounded-[48px] border-4 border-[#ff6600] overflow-hidden shadow-[0_0_60px_#ff660044] bg-neutral-800 flex items-center justify-center relative">
              <model-viewer
                src="https://cdn.jsdelivr.net/gh/jaesutang/We-are-the-Asset@main/man_anim.glb"
                alt="3D PoC Model"
                auto-rotate
                camera-controls
                autoplay
                environment-image="neutral"
                style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
              />
              {/* Glossy reflection overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none opacity-50" />
            </div>
            
            <div className="absolute -bottom-4 right-4 bg-[#ff6600] text-black text-[10px] font-black px-6 py-2 rounded-full uppercase tracking-[0.2em] shadow-2xl flex items-center gap-2">
              <CheckCircle2 size={12} />
              3D POC ACTIVE
            </div>
          </motion.div>
        </div>

        {/* Right Half: User Stats */}
        <div className="flex flex-col items-start justify-center text-left w-full md:w-1/2 p-4 md:p-12 relative z-10">
          <div className="space-y-8 md:space-y-12 w-full">
            <div className="text-left w-full">
              <div className="flex items-center justify-start gap-4 mb-3">
                <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter leading-none italic uppercase">
                  {userData.nickname || "Runner"}
                </h1>
              </div>
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.4em] mb-8">Verified 3D Athlete Protocol</p>
            </div>

            <div className="space-y-6 md:space-y-8 text-left w-full">
              <div className="text-left w-full">
                <p className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                  {stats.totalDist.toFixed(2)} <span className="text-xl md:text-2xl font-bold tracking-tight text-neutral-500">km</span>
                </p>
                <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">토탈 거리 (Total Distance)</p>
              </div>

              <div className="space-y-4 md:space-y-6 text-left w-full">
                <div className="text-left w-full">
                  <p className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                    {stats.outdoorDist.toFixed(2)} <span className="text-base md:text-lg font-bold tracking-tight text-neutral-500">km</span>
                  </p>
                  <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">실외 총주행거리 (Outdoor)</p>
                </div>
                <div className="text-left w-full">
                  <p className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                    {stats.indoorDist.toFixed(2)} <span className="text-base md:text-lg font-bold tracking-tight text-neutral-500">km</span>
                  </p>
                  <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">실내 총주행거리 (Indoor)</p>
                </div>
              </div>

              <div className="text-left w-full">
                <p className="text-4xl md:text-5xl font-black text-blue-400 tracking-tighter leading-none mb-2 text-left w-full">
                  {stats.avgPace}
                </p>
                <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">평균 페이스 (Avg Pace) /km</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: History List */}
      <div className="flex-1 p-8 overflow-y-auto custom-scrollbar pb-32 md:pb-24">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black text-white uppercase tracking-tighter">최근 활동 기록</h3>
          <History className="text-neutral-600" size={20} />
        </div>
        
        <div className="space-y-2">
          {loading && runs.length === 0 ? (
            <div className="flex justify-center py-12">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full" />
            </div>
          ) : runs.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-3xl border border-dashed border-white/10">
              <p className="text-neutral-500 font-medium italic">아직 활동 기록이 없습니다.</p>
            </div>
          ) : (
            runs.map((run) => (
              <motion.div 
                key={run.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-6 border-b border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all px-2"
              >
                <div className="flex flex-col items-start">
                  <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-[0.2em] mb-1">
                    {run.timestamp?.toDate ? run.timestamp.toDate().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\. /g, '.') : '2026.04.10'}
                  </p>
                  <p className="text-sm font-black text-white uppercase tracking-tight">{run.type} Run</p>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-xl font-black text-white tracking-tighter">{(run.distance || 0).toFixed(2)} <span className="text-xs text-neutral-500 font-bold uppercase ml-1">km</span></p>
                  </div>
                  <div className="text-right w-20">
                    <p className="text-xl font-black text-blue-400 tracking-tighter">{run.avgPace}</p>
                  </div>
                </div>
              </motion.div>
            ))
          )}

          {hasMore && (
            <button 
              onClick={() => setPage(prev => prev + 1)}
              className="w-full py-4 text-[10px] font-black text-neutral-500 uppercase tracking-[0.3em] hover:text-white transition-colors border-t border-white/5 mt-4"
            >
              {loading ? "불러오는 중..." : "더 보기"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, icon, color }: { label: string, value: string, icon: React.ReactNode, color: string }) => (
  <div className={cn("p-4 rounded-2xl border border-neutral-100", color)}>
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{label}</span>
    </div>
    <p className="text-xl font-bold tracking-tight text-neutral-900">{value}</p>
  </div>
);

const CrewListScreen = () => {
  const { user } = useAuth();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'crews'),
      where('memberUids', 'array-contains', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setCrews(snap.docs.map(d => ({ id: d.id, ...d.data() } as Crew)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <Routes>
      <Route index element={
        <div className="min-h-screen bg-neutral-900">
          <div className="bg-neutral-800/50 backdrop-blur-xl p-8 pt-12 rounded-b-[40px] shadow-2xl flex justify-between items-end border-b border-white/5">
            <div>
              <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">MY CREWS</p>
              <h1 className="text-4xl font-bold tracking-tight">Crews</h1>
            </div>
            <div className="flex gap-3 mb-1">
              <button onClick={() => setShowCreateModal(true)} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors">
                <Plus size={24} />
              </button>
              <button onClick={() => setShowSearchModal(true)} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors">
                <Search size={24} />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {loading ? (
              <div className="flex justify-center py-12">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full" />
              </div>
            ) : crews.length === 0 ? (
              <div className="bg-white/5 rounded-[32px] p-12 text-center border border-white/5">
                <div className="w-20 h-20 bg-neutral-800 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/10">
                  <Shield size={40} className="text-neutral-700" />
                </div>
                <p className="text-neutral-400 font-medium">가입된 크루가 없습니다.</p>
                <p className="text-xs text-neutral-500 mt-2">검색을 통해 크루에 가입하거나 직접 만들어보세요!</p>
              </div>
            ) : (
              crews.map(crew => (
                <Link 
                  key={crew.id}
                  to={`/crew/${crew.id}`}
                  className="bg-white/5 p-6 rounded-[32px] border border-white/5 flex items-center justify-between cursor-pointer group hover:bg-white/10 transition-all"
                >
                  <div className="flex items-center gap-4">
                    {crew.profileImageUrl ? (
                      <img src={crew.profileImageUrl} alt={crew.name} className="w-14 h-14 rounded-2xl object-cover border border-white/10" />
                    ) : (
                      <div className="w-14 h-14 bg-neutral-800 rounded-2xl flex items-center justify-center text-white border border-white/10 group-hover:bg-blue-500 transition-colors">
                        <Users size={24} />
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-white">{crew.name}</h3>
                      <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">{crew.region}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-white">{crew.memberUids.length}</p>
                  </div>
                </Link>
              ))
            )}
          </div>

          {showCreateModal && <CreateCrewModal onClose={() => setShowCreateModal(false)} />}
          {showSearchModal && <SearchCrewModal onClose={() => setShowSearchModal(false)} />}
        </div>
      } />
      <Route path=":id" element={<CrewDetailViewWrapper />} />
      <Route path=":id/settings" element={<CrewSettingsScreen />} />
      <Route path=":id/location-settings" element={<CrewLocationSharingSettingsScreen />} />
    </Routes>
  );
};

const CrewLocationSharingSettingsScreen = () => {
  const { id: crewId } = useParams();
  const { user, userData } = useAuth();
  const [crew, setCrew] = useState<Crew | null>(null);
  const [members, setMembers] = useState<UserData[]>([]);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!crewId) return;
    const unsub = onSnapshot(doc(db, 'crews', crewId), (snap) => {
      if (snap.exists()) {
        setCrew({ id: snap.id, ...snap.data() } as Crew);
      }
    });
    return () => unsub();
  }, [crewId]);

  useEffect(() => {
    if (!crew || crew.memberUids.length === 0) {
      setLoading(false);
      return;
    }
    const fetchMembers = async () => {
      const q = query(collection(db, 'users'), where('uid', 'in', crew.memberUids));
      const snap = await getDocs(q);
      const fetchedMembers = snap.docs.map(doc => doc.data() as UserData);
      setMembers(fetchedMembers.filter(m => m.uid !== user?.uid)); // Exclude self
      setLoading(false);
    };
    fetchMembers();
  }, [crew, user]);

  useEffect(() => {
    if (userData?.locationSharingSettings && crewId) {
      // Initialize with previous settings if they exist
      setSelectedUids(userData.locationSharingSettings[crewId] || []);
    } else if (members.length > 0 && selectedUids.length === 0) {
      // By default, share with all members
      setSelectedUids(members.map(m => m.uid));
    }
  }, [userData, crewId, members.length]); // Intentionally omitting selectedUids to avoid reset loop

  const toggleMember = (uid: string) => {
    setSelectedUids(prev => 
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const handleSave = async () => {
    if (!user || !crewId) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        [`locationSharingSettings.${crewId}`]: selectedUids
      });
      toast.success('설정이 저장되었습니다.');
      navigate(-1);
    } catch (err) {
      console.error(err);
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="fixed inset-0 bg-neutral-900 z-[200] flex justify-center items-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full" />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-neutral-900 z-[200] flex flex-col">
      <div className="p-8 pt-12 flex items-center justify-between bg-neutral-800/50 backdrop-blur-xl border-b border-white/5 sticky top-0">
        <div className="flex items-center gap-4 relative z-50 pointer-events-auto">
          <button onClick={(e) => { e.stopPropagation(); navigate(-1); }} className="p-3 bg-white/5 rounded-2xl text-white relative z-50 pointer-events-auto">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">공유할 멤버 선택</h1>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{crew?.name}</p>
          </div>
        </div>
        <button 
          onClick={(e) => { e.stopPropagation(); handleSave(); }}
          disabled={saving}
          className="px-6 py-3 bg-blue-500 rounded-2xl text-white font-bold disabled:opacity-50 relative z-50 pointer-events-auto"
        >
          {saving ? '저장 중...' : '저장'}
        </button>
      </div>

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        <div className="bg-blue-500/10 p-6 rounded-[32px] border border-blue-500/20 mb-6">
          <p className="text-sm text-neutral-400 leading-relaxed">
            이 크루에서 개인 러닝을 시작할 때, 아래에서 선택한 멤버들에게만 내 실시간 위치가 보여집니다.
          </p>
        </div>

        <div className="flex justify-between items-center px-2 py-4">
          <span className="font-bold text-white">전체 선택</span>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setSelectedUids(selectedUids.length === members.length ? [] : members.map(m => m.uid));
            }}
            className="text-blue-400 font-bold text-sm relative z-50 pointer-events-auto"
          >
            {selectedUids.length === members.length ? '해제' : '선택'}
          </button>
        </div>

        {members.map(member => (
          <button 
            key={member.uid}
            onClick={(e) => {
              e.stopPropagation();
              toggleMember(member.uid);
            }}
            className={cn(
              "w-full p-4 rounded-2xl border transition-all flex items-center justify-between relative z-50 pointer-events-auto",
              selectedUids.includes(member.uid) 
                ? "bg-blue-500/10 border-blue-500/50" 
                : "bg-white/5 border-white/5 hover:bg-white/10"
            )}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-neutral-800 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                {member.nickname[0].toUpperCase()}
              </div>
              <div className="text-left">
                <p className="font-bold text-white">{member.nickname}</p>
                <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest mt-0.5">{member.gender}</p>
              </div>
            </div>
            <div className={cn(
              "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
              selectedUids.includes(member.uid) ? "border-blue-500 bg-blue-500" : "border-neutral-600"
            )}>
              {selectedUids.includes(member.uid) && <Check size={14} className="text-white" />}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

const CrewSettingsScreen = () => {
  const { id } = useParams();
  const { user, userData } = useAuth();
  const [crew, setCrew] = useState<Crew | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, 'crews', id), (snap) => {
      if (snap.exists()) {
        setCrew({ id: snap.id, ...snap.data() } as Crew);
      }
    });
    return () => unsub();
  }, [id]);

  const handleLeaveCrewRequest = () => {
    if (!user || !crew || !userData) return;
    const isLeader = crew.leaderUid === user.uid;
    const isOnlyMember = crew.memberUids.length === 1;

    if (isLeader && !isOnlyMember) {
      toast.error('크루에 다른 멤버가 있는 경우 크루장은 탈퇴할 수 없습니다. 멤버를 모두 강퇴하거나 새 크루장에게 위임한 후 탈퇴해주세요.');
      return;
    }
    setShowConfirm(true);
  };

  const handleLeaveCrewConfirm = async () => {
    if (!user || !crew || !userData) return;
    
    const isLeader = crew.leaderUid === user.uid;
    const isOnlyMember = crew.memberUids.length === 1;

    setShowConfirm(false);

    try {
      const batch = writeBatch(db);
      
      if (isLeader && isOnlyMember) {
        batch.delete(doc(db, 'crews', crew.id));
        batch.delete(doc(db, 'crewNames', crew.name.toLowerCase()));
        batch.update(doc(db, 'users', user.uid), {
          crewIds: arrayRemove(crew.id)
        });
      } else {
        batch.update(doc(db, 'users', user.uid), {
          crewIds: arrayRemove(crew.id)
        });
        batch.update(doc(db, 'crews', crew.id), {
          memberUids: arrayRemove(user.uid)
        });
      }
      
      await batch.commit();
      toast.success(isLeader && isOnlyMember ? '크루가 삭제되었습니다.' : '크루를 탈퇴했습니다.');
      navigate('/crew');
    } catch (err) {
      console.error(err);
      toast.error('탈퇴 중 오류가 발생했습니다.');
    }
  };

  if (!crew) return null;

  return (
    <div className="fixed inset-0 bg-neutral-900 z-[150] flex flex-col">
      <ConfirmModal 
        isOpen={showConfirm}
        message={(crew.leaderUid === user?.uid && crew.memberUids.length === 1) ? '크루에 남은 멤버가 없습니다. 탈퇴 시 크루가 즉시 삭제됩니다. 정말 탈퇴하시겠습니까?' : '정말 이 크루를 탈퇴하시겠습니까?'}
        onConfirm={handleLeaveCrewConfirm}
        onCancel={() => setShowConfirm(false)}
      />
      <div className="p-8 pt-12 flex items-center justify-between bg-neutral-800/50 backdrop-blur-xl border-b border-white/5 sticky top-0">
        <div className="flex items-center gap-4 relative z-50 pointer-events-auto">
          <button onClick={(e) => { e.stopPropagation(); navigate(-1); }} className="p-3 bg-white/5 rounded-2xl text-white relative z-50 pointer-events-auto">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">크루 설정</h1>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{crew.name}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/crew/${crew.id}/location-settings`);
          }}
          className="w-full p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors z-50 relative pointer-events-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center">
              <Shield size={20} />
            </div>
            <div className="text-left">
              <p className="font-bold text-white">위치 공유 설정</p>
              <p className="text-xs text-neutral-400">내 위치를 볼 수 있는 크루원 선택</p>
            </div>
          </div>
          <ChevronRight className="text-neutral-500" size={20} />
        </button>

        <button 
          onClick={(e) => { e.stopPropagation(); handleLeaveCrewRequest(); }}
          className="w-full p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-between hover:bg-red-500/20 transition-colors relative z-50 pointer-events-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/20 text-red-500 rounded-xl flex items-center justify-center">
              <LogOut size={20} />
            </div>
            <div className="text-left">
              <p className="font-bold text-red-500">크루 탈퇴하기</p>
              <p className="text-xs text-red-400/70">
                {crew.leaderUid === user?.uid && crew.memberUids.length === 1 
                  ? '마지막 멤버입니다. 탈퇴 시 크루가 삭제됩니다.' 
                  : '이 크루에서 나갑니다'}
              </p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

const CrewDetailViewWrapper = () => {
  const { id } = useParams();
  const [crew, setCrew] = useState<Crew | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    console.log("Subscribing to crew:", id);
    const unsub = onSnapshot(doc(db, 'crews', id), (snap) => {
      if (snap.exists()) {
        console.log("Received crew snapshot update:", snap.id);
        setCrew({ id: snap.id, ...snap.data() } as Crew);
      }
    }, (error) => {
      console.error("Crew snapshot error:", error);
    });
    return () => unsub();
  }, [id]);

  if (!crew) return null;
  return <CrewDetailView crew={crew} onBack={() => navigate('/crew')} />;
};

interface O_CrewRunRecord {
  id: string;
  crewId: string;
  hostId: string;
  participants: string[];
  timestamp: any;
  distance: number;
  time: number;
  avgPace: string;
}

const CrewRunRecordCard = ({ record, members }: { record: O_CrewRunRecord, members: UserData[] }) => {
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const participantNames = record.participants.map(uid => {
    const member = members.find(m => m.uid === uid);
    return member ? member.nickname : 'Unknown';
  }).join(', ');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 rounded-3xl border border-white/10 shadow-sm overflow-hidden mb-6"
    >
      <div className="p-4 border-b border-white/5 flex justify-between items-center bg-black/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center">
            <Users className="text-white" size={20} />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm">크루 러닝 완료!</h3>
            <p className="text-white/50 text-[10px] tracking-wider uppercase font-bold">
              {record.timestamp?.toDate ? record.timestamp.toDate().toLocaleDateString() : 'Just now'}
            </p>
          </div>
        </div>
      </div>
      
      <div className="p-6">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex flex-col items-center justify-center">
              <span className="text-white/50 text-xs font-bold mb-1">DISTANCE</span>
              <span className="text-xl font-extrabold text-white">{record.distance.toFixed(2)} km</span>
            </div>
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex flex-col items-center justify-center">
              <span className="text-white/50 text-xs font-bold mb-1">PACE</span>
              <span className="text-xl font-extrabold text-blue-400">{record.avgPace}</span>
            </div>
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex flex-col items-center justify-center">
              <span className="text-white/50 text-xs font-bold mb-1">TIME</span>
              <span className="text-xl font-extrabold text-white">{formatTime(record.time)}</span>
            </div>
          </div>
          
          <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
            <span className="text-white/50 text-xs font-bold mb-2 block">참가 크루원</span>
            <p className="text-white text-sm font-medium">{participantNames || '참가자 없음'}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const CrewFeedView = ({ crewId, members }: { crewId: string, members: UserData[] }) => {
  const [records, setRecords] = useState<O_CrewRunRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'crew_run_records'),
      where('crewId', '==', crewId),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snap) => {
      setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() } as O_CrewRunRecord)));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching crew run records:", error);
      setLoading(false);
    });

    return () => unsub();
  }, [crewId]);

  if (loading) return (
    <div className="flex justify-center p-12">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
    </div>
  );

  if (records.length === 0) return (
    <div className="p-12 text-center py-20">
      <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-inner">
        <MapIcon className="text-white/20" size={40} />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">아직 등록된 크루 러닝 기록이 없습니다.</h3>
      <p className="text-white/50 text-sm font-medium">크루 방을 만들고 함께 러닝을 시작해보세요!</p>
    </div>
  );

  return (
    <div className="space-y-6 px-6">
      {records.map(record => (
        <CrewRunRecordCard key={record.id} record={record} members={members} />
      ))}
    </div>
  );
};

function MapAutoResize() {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);
  return null;
}

const CrewMapBackground = ({ crewId }: { crewId: string }) => {
  const { user, userData } = useAuth();
  const [activeMembers, setActiveMembers] = useState<UserData[]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([37.5665, 126.9780]);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const [initialFitDone, setInitialFitDone] = useState(false);

  const isRunning = (member: UserData) => member.activeRunStatus === 'solo' || member.activeRunStatus === 'crew';

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setMapCenter([pos.coords.latitude, pos.coords.longitude]),
        () => setMapCenter([37.5665, 126.9780]),
        { timeout: 5000, enableHighAccuracy: true }
      );
    } else {
      setMapCenter([37.5665, 126.9780]);
    }

    const q = query(
      collection(db, 'users'),
      where('crewIds', 'array-contains', crewId)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setActiveMembers(snap.docs.map(doc => doc.data() as UserData));
    });
    return () => unsubscribe();
  }, [crewId]);

  useEffect(() => {
    const handleRecenter = (e: any) => {
      if (mapInstance && e.detail.location) {
        mapInstance.flyTo(e.detail.location, 18, { duration: 1 });
      }
    };
    window.addEventListener('recenter-map', handleRecenter);
    return () => window.removeEventListener('recenter-map', handleRecenter);
  }, [mapInstance]);

  return (
    <div className="absolute inset-0 z-0 bg-neutral-900 pointer-events-auto">
      {mapCenter && (
        <MapContainer 
          center={mapCenter} 
          zoom={15} 
          className="w-full h-full absolute inset-0 z-0"
          zoomControl={false}
          ref={setMapInstance}
        >
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
            attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains="abcd"
            maxZoom={20}
          />
          <MapAutoResize />
          <MapController activeMembers={activeMembers} mapCenter={mapCenter} initialFitDone={initialFitDone} setInitialFitDone={setInitialFitDone} />
          
          <Marker 
            position={mapCenter}
            icon={L.divIcon({
              className: 'custom-marker',
              html: `
                      <div class="flex flex-col items-center drop-shadow-md">
                        <div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">
                          <span class="col-start-1 row-start-1 text-[12px] font-bold text-white whitespace-nowrap ${userData?.currentPace && userData.currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${userData?.nickname || 'Me'}</span>
                          ${userData?.currentPace && userData.currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-white whitespace-nowrap animate-pop-2">${userData.currentPace}/km</span>` : ''}
                        </div>
                      </div>`,
               iconSize: [80, 40],
               iconAnchor: [40, 40]
            })}
          />
          
          {activeMembers.filter(m => m.uid !== user?.uid && isRunning(m)).map(member => (
            member.lastLocation && (
              <Marker 
                key={member.uid}
                position={member.lastLocation as [number, number]}
                eventHandlers={{
                  click: () => {
                    if (mapInstance && isRunning(member)) {
                      mapInstance.flyTo(member.lastLocation as [number, number], 18, { duration: 1 });
                    }
                  }
                }}
                icon={L.divIcon({
                  className: 'custom-marker',
                  html: `
                    <div class="flex flex-col items-center drop-shadow-md">
                      <div class="relative bg-white px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-white text-neutral-900">
                        <span class="col-start-1 row-start-1 text-[12px] font-bold whitespace-nowrap ${member.currentPace && member.currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${member.nickname}</span>
                        ${member.currentPace && member.currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-blue-600 whitespace-nowrap animate-pop-2">${member.currentPace}/km</span>` : ''}
                      </div>
                    </div>
                  `,
                  iconSize: [80, 40],
                  iconAnchor: [40, 40]
                })}
              />
            )
          ))}
        </MapContainer>
      )}
      <button 
        onClick={() => {
          if (mapInstance && mapCenter) mapInstance.setView(mapCenter, 18);
        }}
        className="absolute bottom-32 right-6 z-[10] p-4 bg-blue-500 text-white rounded-full shadow-2xl hover:bg-blue-600 transition-all active:scale-95"
      >
        <Navigation size={24} />
      </button>
      <button 
        onClick={() => window.dispatchEvent(new CustomEvent('open-crew-records'))}
        className="absolute bottom-52 right-6 z-[10] p-4 bg-orange-500 text-white rounded-full shadow-2xl hover:bg-orange-600 transition-all active:scale-95 pointer-events-auto"
      >
        <History size={24} />
      </button>
    </div>
  );
};

const CrewDetailView = ({ crew, onBack }: { crew: Crew, onBack: () => void }) => {
  const { user, userData } = useAuth();
  const [members, setMembers] = useState<UserData[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedMemberUid, setSelectedMemberUid] = useState<string | null>(null);
  const [showMemberList, setShowMemberList] = useState(false);
  const [memberToKick, setMemberToKick] = useState<UserData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const isLeader = user?.uid === crew.leaderUid;

  useEffect(() => {
    const handleOpenRecords = () => setShowRecords(true);
    window.addEventListener('open-crew-records', handleOpenRecords);
    return () => window.removeEventListener('open-crew-records', handleOpenRecords);
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isLeader || !storage) {
      if (!storage) toast.error("스토리지 비활성화됨");
      return;
    }

    // 4. Check File Size (Max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_SIZE) {
      toast.error("이미지 크기가 너무 큽니다. 5MB 이하의 파일을 선택해주세요.");
      if (e.target) e.target.value = '';
      return;
    }

    setUploadingImage(true);
    const toastId = toast.loading("이미지를 처리 중입니다...");
    console.log("Starting upload for crew:", crew.id);

    try {
      // Image Compression
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
          const img = new Image();
          img.src = event.target?.result as string;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 400; // Smaller for base64 storage
            const MAX_HEIGHT = 400;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            // Resolve as Base64 Data URL instead of Blob
            resolve(canvas.toDataURL('image/jpeg', 0.6));
          };
          img.onerror = reject;
        };
        reader.onerror = reject;
      });

      toast.loading("데이터를 저장 중 입니다...", { id: toastId });
      
      console.log("Updating Firestore with Data URL...");
      await updateDoc(doc(db, 'crews', crew.id), {
        profileImageUrl: dataUrl
      });
      
      toast.success("크루 프로필 이미지가 업데이트되었습니다.", { id: toastId });
    } catch (error: any) {
      console.error("Upload process error:", error);
      toast.error("이미지 저장에 실패했습니다. 다시 시도해주세요.", { id: toastId });
    } finally {
      console.log("Resetting uploading state");
      setUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleImageClick = () => {
    if (isLeader) {
      fileInputRef.current?.click();
    } else if (crew.profileImageUrl) {
      setShowImageModal(true);
    }
  };

  useEffect(() => {
    console.log("Crew data updated in DetailView:", crew.id, crew.profileImageUrl);
  }, [crew]);

  useEffect(() => {
    const fetchMembers = async () => {
      const q = query(collection(db, 'users'), where('uid', 'in', crew.memberUids));
      const snap = await getDocs(q);
      setMembers(snap.docs.map(d => d.data() as UserData));
    };
    fetchMembers();

    const qSessions = query(collection(db, 'active_sessions'), where('uid', 'in', crew.memberUids));
    const unsubSessions = onSnapshot(qSessions, (snap) => {
      // Use snap.docs directly for the most accurate state representation
      // Hard filter: Only include sessions that actually exist in the latest snapshot
      const sessions = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActiveSession));
      
      // Aggressive filtering: If the current user just finished, force remove them from local state
      // even if the snapshot hasn't updated yet (though snap.docs should be accurate)
      const filteredSessions = sessions.filter(s => {
        if (user && s.uid === user.uid && userData && !userData.isRunning) return false;
        if (s.type === 'solo' && s.uid !== user?.uid && s.locationSharingSettings?.[crew.id]) {
          if (!s.locationSharingSettings[crew.id].includes(user?.uid)) {
            return false;
          }
        }
        return true;
      });
      
      setActiveSessions(filteredSessions);
    }, (error) => {
      console.error("Error listening to active sessions:", error);
    });

    return () => unsubSessions();
  }, [crew, user, userData]);

  const isRunning = (member: UserData) => member.activeRunStatus === 'solo' || member.activeRunStatus === 'crew';

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col relative overflow-hidden pointer-events-auto">
      {/* Map Background Layer */}
      <CrewMapBackground crewId={crew.id} />

      {/* UI Layer */}
      <div className="relative z-10 flex flex-col h-full pointer-events-none">
        
        {/* Header */}
        <div className="p-8 pt-12 flex items-center justify-between bg-neutral-900/50 backdrop-blur-xl border-b border-white/10 pointer-events-auto">
          <div className="flex items-center gap-4 relative z-30 pointer-events-auto">
            <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="p-3 bg-white/5 rounded-2xl text-white">
              <ChevronLeft size={24} />
            </button>
            <div className="flex items-center gap-4">
              <div 
                className="relative w-16 h-16 rounded-full overflow-hidden bg-neutral-800 border-2 border-white/10 cursor-pointer group flex-shrink-0"
                onClick={handleImageClick}
              >
                {crew.profileImageUrl ? (
                  <img src={crew.profileImageUrl} alt={crew.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-500">
                    <Users size={24} />
                  </div>
                )}
                
                {isLeader && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Edit2 size={20} className="text-white" />
                  </div>
                )}
                
                {uploadingImage && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleImageUpload}
              />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{crew.name}</h1>
                <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{crew.region}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 relative z-50 pointer-events-auto">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowMemberList(true);
              }} 
              className="p-3 bg-white/5 rounded-2xl text-white hover:bg-white/10 transition-colors"
            >
              <Users size={24} />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/crew/${crew.id}/settings`);
              }} 
              className="p-3 bg-white/5 rounded-2xl text-white hover:bg-white/10 transition-colors"
            >
              <Settings size={24} />
            </button>
          </div>
        </div>
        
        {/* Horizontal Member List */}
        <div className="w-full pointer-events-auto px-6 pt-4 z-40">
          <div className="flex gap-3 overflow-x-auto no-scrollbar py-2">
            {members.map(member => (
              <div 
                key={member.uid} 
                onClick={() => {
                  if (member.lastLocation && isRunning(member)) {
                    window.dispatchEvent(new CustomEvent('recenter-map', { detail: { location: member.lastLocation } }));
                  }
                }}
                className="bg-neutral-900/80 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-2 cursor-pointer shadow-lg whitespace-nowrap active:scale-95 transition-all"
              >
                <div className={cn(
                  "w-2 h-2 rounded-full flex-shrink-0",
                  isRunning(member) ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]" : "bg-neutral-600"
                )} />
                <span className="text-sm font-bold text-white">{member.nickname}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Member List Dropdown */}
        <AnimatePresence>
          {showMemberList && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute top-32 right-6 w-64 bg-neutral-900/90 backdrop-blur-xl border border-white/10 rounded-3xl p-4 pointer-events-auto z-50 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-white font-bold tracking-wider text-sm">CREW MEMBERS</h3>
                <button onClick={() => setShowMemberList(false)} className="text-white/50 hover:text-white">
                  <X size={20} />
                </button>
              </div>
              <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto no-scrollbar">
                {members.map(member => (
                  <div 
                    key={member.uid} 
                    onClick={() => {
                      setSelectedMemberUid(member.uid);
                      setShowMemberList(false);
                    }}
                    className="bg-white/5 px-4 py-3 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 active:scale-95 transition-all"
                  >
                    <span className="text-sm font-bold text-white flex-1 truncate">{member.nickname}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filler to push controls to bottom */}
        <div className="flex-1" />

        {/* Fixed Bottom Controls */}
        <div className="fixed bottom-0 left-0 right-0 p-8 pb-10 bg-gradient-to-t from-neutral-900 via-neutral-900/80 to-transparent pointer-events-none z-40">
          <div className="max-w-md mx-auto pointer-events-auto">
            <button 
              onClick={() => setShowStartMenu(true)}
              className="w-full bg-blue-500 text-white font-bold py-5 rounded-[32px] flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(59,130,246,0.5)] active:scale-95 transition-all"
            >
              <Play size={24} fill="white" /> Start
            </button>
          </div>
        </div>

      </div>

      {/* Image Modal */}
      <AnimatePresence>
        {showImageModal && crew.profileImageUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4 pointer-events-auto"
            onClick={() => setShowImageModal(false)}
          >
            <motion.img 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={crew.profileImageUrl} 
              alt={crew.name} 
              className="max-w-full max-h-[80vh] rounded-2xl object-contain"
            />
            <button 
              className="absolute top-6 right-6 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors"
              onClick={() => setShowImageModal(false)}
            >
              <X size={24} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start Menu Overlay */}
      <AnimatePresence>
        {showStartMenu && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowStartMenu(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] pointer-events-auto"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 left-0 right-0 bg-neutral-900 rounded-t-[40px] p-8 z-[110] border-t border-white/10 pointer-events-auto"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />
              <h2 className="text-2xl font-bold tracking-tight mb-6 text-center">Select Run Type</h2>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  className="p-8 rounded-[32px] bg-white/5 border border-white/5 flex flex-col items-center gap-4 group hover:bg-white/10 transition-all opacity-50 cursor-not-allowed"
                >
                  <div className="w-16 h-16 bg-orange-500/20 text-orange-400 rounded-3xl flex items-center justify-center">
                    <Dumbbell size={32} />
                  </div>
                  <div className="text-center">
                    <p className="font-bold">Indoor</p>
                    <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mt-1">TBD</p>
                  </div>
                </button>
                <button 
                  onClick={() => {
                    setShowStartMenu(false);
                    navigate(`/lobby/list?crewId=${crew.id}`);
                  }}
                  className="p-8 rounded-[32px] bg-white/5 border border-white/5 flex flex-col items-center gap-4 group hover:bg-white/10 transition-all"
                >
                  <div className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-3xl flex items-center justify-center">
                    <Globe size={32} />
                  </div>
                  <div className="text-center">
                    <p className="font-bold">Outdoor</p>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-1">Multiplayer</p>
                  </div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {selectedMemberUid && (
        <div className="pointer-events-auto">
          <ProfileModal 
            uid={selectedMemberUid} 
            onClose={() => setSelectedMemberUid(null)} 
            crewContext={crew}
          />
        </div>
      )}

      {/* Records Overlay */}
      <AnimatePresence>
        {showRecords && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            className="fixed inset-0 bg-neutral-900 z-[200] pointer-events-auto flex flex-col"
          >
            <div className="p-6 pt-12 flex justify-between items-center bg-neutral-900 sticky top-0 z-10 border-b border-white/10">
              <h2 className="text-2xl font-bold text-white">Crew Records</h2>
              <button 
                onClick={() => setShowRecords(false)}
                className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pb-10 bg-neutral-900">
              <CrewFeedView crewId={crew.id} members={members} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CreateRoomModal = ({ isOpen, onClose, onCreate }: { isOpen: boolean, onClose: () => void, onCreate: (name: string) => void }) => {
  const [roomName, setRoomName] = useState('');
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-neutral-900 w-full max-w-sm rounded-[32px] p-6 border border-white/10"
      >
        <h3 className="text-xl font-bold text-white mb-4">방 만들기</h3>
        <input 
          type="text" 
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="방 이름을 입력하세요"
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white placeholder-neutral-500 mb-6 focus:outline-none focus:border-blue-500 transition-colors"
        />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-4 font-bold text-neutral-400 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors">취소</button>
          <button 
            onClick={() => {
              if (!roomName.trim()) {
                toast.error("방 이름을 입력해주세요.");
                return;
              }
              onCreate(roomName);
            }} 
            className="flex-1 py-4 font-bold text-white bg-blue-500 rounded-2xl hover:bg-blue-600 transition-colors"
          >
            만들기
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CrewRunLobbyScreen = () => {
  const [searchParams] = useSearchParams();
  const crewId = searchParams.get('crewId');
  const { user, userData } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!crewId) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'rooms'),
      where('crewId', '==', crewId),
      where('status', '==', 'waiting')
    );
    const unsub = onSnapshot(q, (snap) => {
      const fetchedRooms = snap.docs.map(d => ({ id: d.id, ...d.data() } as Room));
      setRooms(prev => Array.isArray(prev) ? fetchedRooms : fetchedRooms);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching rooms:", error);
      setLoading(false);
    });
    return () => unsub();
  }, [crewId]);

  const handleCreateRoom = async (roomName: string) => {
    setCreating(true);
    try {
      const roomRef = await addDoc(collection(db, 'rooms'), {
        name: roomName,
        crewId: crewId || "unknown_crew",
        hostId: user?.uid || "guest_uid",
        hostName: userData?.nickname || "Runner",
        status: 'waiting',
        participants: [user?.uid || "guest_uid"],
        readyUids: [],
        createdAt: new Date().toISOString(),
        type: 'outdoor'
      });
      setShowCreateModal(false);
      navigate(`/lobby/${roomRef.id}`);
    } catch (error) {
      console.error("Error creating room:", error);
      alert("방 생성에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRoom = (e: React.MouseEvent, roomId: string) => {
    e.stopPropagation();
    setRoomToDelete(roomId);
  };

  const confirmDeleteRoom = async () => {
    if (!roomToDelete) return;
    const roomId = roomToDelete;
    setRoomToDelete(null);
    try {
      await deleteDoc(doc(db, 'rooms', roomId));
      toast.success("방이 삭제되었습니다.");
    } catch (error) {
      console.error("Error deleting room:", error);
      toast.error("삭제에 실패했습니다.");
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900">
      <ConfirmModal 
        isOpen={!!roomToDelete}
        message="정말 이 러닝 방을 삭제하시겠습니까?"
        onConfirm={confirmDeleteRoom}
        onCancel={() => setRoomToDelete(null)}
      />
      <CreateRoomModal 
        isOpen={showCreateModal} 
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateRoom}
      />
      <div className="p-8 pt-12 flex items-center justify-between bg-neutral-800/50 backdrop-blur-xl border-b border-white/5 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-3 bg-white/5 rounded-2xl text-white hover:bg-white/10 transition-all">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Active Rooms</h1>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Join a group run</p>
          </div>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          disabled={creating}
          className="p-3 bg-blue-500 rounded-2xl text-white hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
        >
          {creating ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full" />
          ) : (
            <Plus size={24} />
          )}
        </button>
      </div>

      <div className="p-6 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <motion.div 
              animate={{ rotate: 360 }} 
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }} 
              className="w-10 h-10 border-4 border-white/10 border-t-blue-500 rounded-full" 
            />
            <p className="text-neutral-500 font-bold text-[10px] uppercase tracking-widest">Fetching Rooms...</p>
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-20 bg-white/5 rounded-[40px] border border-dashed border-white/10">
            <Globe className="mx-auto text-neutral-700 mb-4" size={48} />
            <p className="text-neutral-500 font-medium">생성된 방이 없습니다.</p>
            <p className="text-xs text-neutral-600 mt-2">새로운 방을 만들어 크루원들과 함께 달려보세요!</p>
          </div>
        ) : (
          rooms.map(room => (
            <div 
              key={room.id}
              onClick={() => navigate(`/lobby/${room.id}`)}
              className="w-full bg-white/5 p-6 rounded-[32px] border border-white/5 flex items-center justify-between hover:bg-white/10 transition-all text-left group cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-neutral-800 rounded-2xl flex items-center justify-center text-white border border-white/10 group-hover:border-blue-500/50 transition-all overflow-hidden">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${room.hostId}`} alt="Host" className="w-[120%] h-[120%] object-cover pt-1" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{room.name || `${room.hostName || 'Runner'}'s Room`}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      "text-[8px] font-black uppercase px-2 py-0.5 rounded-full",
                      (room.type || 'outdoor') === 'outdoor' ? "bg-blue-500/20 text-blue-400" : "bg-orange-500/20 text-orange-400"
                    )}>
                      {room.type || 'outdoor'}
                    </span>
                    <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">
                      {(room.participants?.length || 0)} Participants
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {room.hostId === user?.uid && (
                  <button 
                    onClick={(e) => handleDeleteRoom(e, room.id)}
                    className="p-3 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                <div className="p-3 bg-white/5 rounded-2xl text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-all">
                  <ChevronRight size={24} />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const LobbyRoomScreen = () => {
  const { roomId } = useParams();
  const { user, userData } = useAuth();
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<UserData[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!roomId || !user) return;
    const unsub = onSnapshot(doc(db, 'rooms', roomId), async (snap) => {
      if (!snap.exists()) {
        navigate('/crew');
        return;
      }
      const roomData = { id: snap.id, ...snap.data() } as Room;
      setRoom(roomData);

      if (user?.uid && roomData.participants && !roomData.participants.includes(user.uid)) {
        await updateDoc(doc(db, 'rooms', roomId), {
          participants: arrayUnion(user.uid)
        });
      }

      if (roomData.participants && roomData.participants.length > 0) {
        const usersQ = query(collection(db, 'users'), where('uid', 'in', roomData.participants));
        const usersSnap = await getDocs(usersQ);
        setParticipants(usersSnap.docs.map(d => d.data() as UserData));
      }

      if (roomData.status === 'active' && roomData.sessionId) {
        navigate(`/run/group/${roomData.sessionId}`);
      }
    });
    return () => unsub();
  }, [roomId, user]);

  const toggleReady = async () => {
    if (userData?.locationEnabled === false) {
      toast.error("위치 권한이 필요합니다.");
      return;
    }
    if (!room || !user) return;
    const isReady = room.readyUids.includes(user.uid);
    await updateDoc(doc(db, 'rooms', room.id), {
      readyUids: isReady ? arrayRemove(user.uid) : arrayUnion(user.uid)
    });
  };

  const startRun = async () => {
    if (userData?.locationEnabled === false) {
      toast.error("위치 권한이 필요합니다.");
      return;
    }
    if (!room || !user || room.hostId !== user.uid) return;
    
    const sessionRef = await addDoc(collection(db, 'active_sessions'), {
      crewId: room.crewId,
      hostId: room.hostId,
      participants: room.participants,
      type: 'group',
      startTime: serverTimestamp(),
      distance: 0,
      pace: '0:00',
      status: 'active',
      location: null
    });

    await updateDoc(doc(db, 'rooms', room.id), {
      status: 'active',
      sessionId: sessionRef.id
    });
  };

  const [showConfirm, setShowConfirm] = useState(false);

  const deleteRoom = async () => {
    if (!room) return;
    setShowConfirm(true);
  };

  const confirmDeleteRoom = async () => {
    if (!room) return;
    setShowConfirm(false);
    try {
      await deleteDoc(doc(db, 'rooms', room.id));
      toast.success("방이 삭제되었습니다.");
      navigate(-1);
    } catch (error) {
      console.error("Error deleting room:", error);
      toast.error("삭제에 실패했습니다.");
    }
  };

  if (!room) return <LoadingScreen />;

  const isHost = room.hostId === user?.uid;
  const isReady = room.readyUids?.includes(user?.uid || '') || false;
  const participantsCount = room.participants?.length || 0;
  const readyCount = room.readyUids?.length || 0;
  const allReady = participantsCount > 1 && readyCount === participantsCount - 1;

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col">
      <ConfirmModal 
        isOpen={showConfirm}
        message="정말 이 러닝 방을 삭제하시겠습니까?"
        onConfirm={confirmDeleteRoom}
        onCancel={() => setShowConfirm(false)}
      />
      <div className="p-8 pt-12 flex items-center justify-between bg-neutral-800/50 backdrop-blur-xl border-b border-white/5 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-3 bg-white/5 rounded-2xl text-white">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Lobby</h1>
            <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">{room.hostName || 'Runner'}'s Room</p>
          </div>
        </div>
        <div className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-full text-xs font-bold uppercase tracking-widest">
          {room.type || 'outdoor'}
        </div>
        {isHost && (
          <button 
            onClick={deleteRoom}
            className="p-3 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all ml-2"
          >
            <Trash2 size={24} />
          </button>
        )}
      </div>

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        <h2 className="text-sm font-bold text-neutral-500 uppercase tracking-widest px-2">Participants</h2>
        {participants.map(p => (
          <div key={p.uid} className="bg-white/5 p-4 rounded-[24px] border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-neutral-800 rounded-xl flex items-center justify-center text-white border border-white/10 overflow-hidden">
                {p.profileImageUrl || p.photoURL ? (
                  <img src={p.profileImageUrl || p.photoURL} alt={p.nickname} className="w-[120%] h-[120%] object-cover pt-1" />
                ) : (
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.uid}`} alt={p.nickname} className="w-[120%] h-[120%] object-cover pt-1" />
                )}
              </div>
              <div>
                <p className="font-bold">{p.nickname || 'Runner'}</p>
                <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">
                  {p.uid === room.hostId ? 'Host' : 'Member'}
                </p>
              </div>
            </div>
            {p.uid !== room.hostId && (
              <div className={cn(
                "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest",
                room.readyUids?.includes(p.uid) ? "bg-green-500/20 text-green-400" : "bg-neutral-800 text-neutral-500"
              )}>
                {room.readyUids?.includes(p.uid) ? 'Ready' : 'Waiting'}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-8 bg-neutral-900 border-t border-white/5">
        {isHost ? (
          <button 
            onClick={startRun}
            disabled={!allReady && participantsCount > 1}
            className={cn(
              "w-full py-6 rounded-[32px] font-bold text-lg transition-all shadow-2xl",
              (allReady || participantsCount === 1) ? "bg-blue-500 text-white shadow-blue-500/20" : "bg-neutral-800 text-neutral-500 cursor-not-allowed"
            )}
          >
            Start
          </button>
        ) : (
          <button 
            onClick={toggleReady}
            className={cn(
              "w-full py-6 rounded-[32px] font-bold text-lg transition-all shadow-2xl",
              isReady ? "bg-neutral-800 text-white" : "bg-green-500 text-white shadow-green-500/20"
            )}
          >
            {isReady ? '준비 취소' : '러닝 준비'}
          </button>
        )}
      </div>
    </div>
  );
};

const ActiveGroupMapScreen = () => {
  const { sessionId } = useParams();
  const { user, userData } = useAuth();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [crew, setCrew] = useState<Crew | null>(null);
  const [participants, setParticipants] = useState<UserData[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [distance, setDistance] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentPace, setCurrentPace] = useState("0'00\"");
  const [avgPace, setAvgPace] = useState("0'00\"");
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const navigate = useNavigate();
  const isFinishingRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<any>(null);
  const lastDistanceRef = useRef(0);
  const lastValidPosRef = useRef<{lat: number, lng: number, timestamp: number} | null>(null);
  const isAutoPausedRef = useRef(false);
  const zeroSpeedStartTimeRef = useRef<number | null>(null);
  const locationHistoryRef = useRef<{lat: number, lng: number, timestamp: number}[]>([]);
  const latestPaceRef = useRef("0'00\"");

  const formatPace = (paceDecimal: number) => {
    if (!isFinite(paceDecimal) || paceDecimal === 0 || paceDecimal > 60) return "0'00\"";
    const min = Math.floor(paceDecimal);
    const sec = Math.round((paceDecimal - min) * 60);
    return `${min}'${sec.toString().padStart(2, '0')}"`;
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          console.error(err);
          setCurrentLocation([37.5665, 126.9780]);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    
    const unsub = onSnapshot(doc(db, 'active_sessions', sessionId), async (snap) => {
      if (!snap.exists()) {
        if (!isFinishingRef.current) navigate('/crew');
        return;
      }
      const data = { id: snap.id, ...snap.data() } as ActiveSession;
      setSession(data);
      setIsPaused(data.status === 'paused');
      isPausedRef.current = data.status === 'paused';

      if (data.crewId) {
        const crewDoc = await getDoc(doc(db, 'crews', data.crewId));
        if (crewDoc.exists()) {
          setCrew({ id: crewDoc.id, ...crewDoc.data() } as Crew);
        }
      }

      const usersQ = query(collection(db, 'users'), where('uid', 'in', data.participants));
      const usersSnap = await getDocs(usersQ);
      setParticipants(usersSnap.docs.map(d => d.data() as UserData));
    });
    return () => unsub();
  }, [sessionId]);

  const startTracking = () => {
    setIsRunning(true);
    setElapsedTime(1);
    zeroSpeedStartTimeRef.current = null;

    if (user) {
      updateDoc(doc(db, 'users', user.uid), { 
        isRunning: true,
        activeRunStatus: 'crew'
      });
      // Run Start Notification
      if (session?.crewId) {
        sendRunNotification(user, userData, [session.crewId], 'start');
      }
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        if (isFinishingRef.current) return;
        if (pos.coords.accuracy > 40) return; // Loosened GPS Accuracy Filter

        const { latitude, longitude } = pos.coords;
        const currentTimestamp = pos.timestamp;
        
        let speed = pos.coords.speed;
        if (speed === null) {
          if (lastValidPosRef.current) {
            const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
            const timeStr = (currentTimestamp - lastValidPosRef.current.timestamp) / 1000;
            speed = timeStr > 0 ? dist / timeStr : 0;
          } else {
            speed = 0;
          }
        }

        setCurrentLocation([latitude, longitude]);

        // Update lastLocation in users collection for real-time map
        if (user) {
          updateDoc(doc(db, 'users', user.uid), {
            lastLocation: [latitude, longitude],
            currentPace: latestPaceRef.current
          }).catch(() => {});
        }

        if (isPausedRef.current) {
          isAutoPausedRef.current = true;
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
          return;
        }

        if (speed !== null && speed < 0.5) {
          if (!zeroSpeedStartTimeRef.current) {
            zeroSpeedStartTimeRef.current = Date.now();
          } else if (Date.now() - zeroSpeedStartTimeRef.current >= 2000) {
            isAutoPausedRef.current = true;
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
            return;
          }
        } else {
          zeroSpeedStartTimeRef.current = null;
          isAutoPausedRef.current = false;
        }

        if (!lastValidPosRef.current) {
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          return;
        }

        const lastPos = lastValidPosRef.current;
        const timeElapsedSec = (currentTimestamp - lastPos.timestamp) / 1000;

        // Time-Throttled Accumulation (Smoothing)
        if (timeElapsedSec >= 3) {
          const dKm = calculateDistance(lastPos.lat, lastPos.lng, latitude, longitude);
          const dMeters = dKm * 1000;
          const velocity = dMeters / timeElapsedSec;

          // Time & Speed Outlier Rejection (The "Usain Bolt" Filter)
          if (velocity <= 8 && velocity >= 0.3) {
            setDistance(prevDist => {
              const nextDist = prevDist + dKm;
              lastDistanceRef.current = nextDist;
              return nextDist;
            });
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          }
        }

        // Rolling Average Pace Calculation
        locationHistoryRef.current.push({ lat: latitude, lng: longitude, timestamp: currentTimestamp });
        locationHistoryRef.current = locationHistoryRef.current.filter(
          p => currentTimestamp - p.timestamp <= 10000 // 10-second rolling window
        );

        if (session && user && session.hostId === user.uid) {
          try {
            await updateDoc(doc(db, 'active_sessions', session.id), {
              location: [latitude, longitude],
              speed: speed || 0
            });
          } catch (err) {}
        }
      },
      (err) => console.error(err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );
  };

  const lastIntervalDistanceRef = useRef(0);

  useEffect(() => {
    if (isRunning && !isPaused) {
      timerRef.current = setInterval(() => {
        if (isFinishingRef.current) {
          clearInterval(timerRef.current);
          return;
        }
        if (isAutoPausedRef.current) return;
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (elapsedTime > 0 && elapsedTime % 10 === 0 && !isPaused && !isFinishingRef.current) {
      if (lastDistanceRef.current > 0) {
        const avgPaceVal = (elapsedTime / 60) / lastDistanceRef.current;
        setAvgPace(formatPace(avgPaceVal));
      } else {
        setAvgPace("0'00\"");
      }
      if (locationHistoryRef.current.length >= 2) {
        const oldest = locationHistoryRef.current[0];
        const newest = locationHistoryRef.current[locationHistoryRef.current.length - 1];
        const distKm = calculateDistance(oldest.lat, oldest.lng, newest.lat, newest.lng);
        const timeSec = (newest.timestamp - oldest.timestamp) / 1000;
        if (timeSec > 0 && distKm > 0) {
          const rollingSpeedMps = (distKm * 1000) / timeSec;
          if (rollingSpeedMps >= 0.5) {
            const paceStr = formatPace((1000 / rollingSpeedMps) / 60);
            setCurrentPace(paceStr);
            latestPaceRef.current = paceStr;
          } else {
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
          }
        } else {
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
        }
      } else {
        setCurrentPace("0'00\"");
        latestPaceRef.current = "0'00\"";
      }
    }
  }, [elapsedTime, isPaused]);

  useEffect(() => {
    if (countdown === null) return;
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          startTracking();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownInterval);
  }, [countdown]);

  useEffect(() => {
    setCountdown(3);

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      
      // CRITICAL: Cleanup function to reset status if component unmounts unexpectedly
      if (user && !isFinishingRef.current) {
        updateDoc(doc(db, 'users', user.uid), { 
          isRunning: false,
          activeRunStatus: 'offline' 
        }).catch(err => console.error("Cleanup error:", err));
      }
    };
  }, []);

  const handleFinish = async () => {
    if (user && session) {
      isFinishingRef.current = true;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (timerRef.current) clearInterval(timerRef.current);

      try {
        if (session.hostId === user.uid) {
          if (session.crewId) {
            await addDoc(collection(db, 'crew_run_records'), {
              crewId: session.crewId,
              hostId: session.hostId,
              participants: session.participants || [],
              timestamp: serverTimestamp(),
              distance: distance,
              time: elapsedTime,
              avgPace: avgPace
            });
          }
          await deleteDoc(doc(db, 'active_sessions', session.id));
        } else {
          await updateDoc(doc(db, 'active_sessions', session.id), {
            participants: arrayRemove(user.uid)
          }).catch(() => {});
        }
        // Strict Cleanup: Turn off the light when stopping
        await updateDoc(doc(db, 'users', user.uid), { 
          isRunning: false,
          activeRunStatus: 'offline'
        });

        // Run Finish Notification
        if (session?.crewId) {
          sendRunNotification(user, userData, [session.crewId], 'finish');
        }

        navigate('/run/summary', { 
          state: { 
            distance: distance, 
            time: elapsedTime, 
            avgPace: avgPace,
            type: 'outdoor'
          } 
        });
      } catch (error) {
        navigate('/crew');
      }
    } else {
      navigate('/crew');
    }
  };

  if (!session) return <LoadingScreen />;

  return (
    <div className="fixed inset-0 bg-neutral-900 z-[300] flex flex-col">
      {/* Countdown Overlay */}
      <AnimatePresence>
        {countdown !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] flex items-center justify-center bg-black/80"
          >
            <motion.span
              key={countdown}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-9xl text-white font-bold"
            >
              {countdown}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-6 bg-neutral-800/80 backdrop-blur-xl border-b border-white/5 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Group Run</h2>
          <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Live Sync Active</p>
        </div>
        <button 
          onClick={handleFinish}
          className="p-4 bg-red-500 text-white rounded-2xl shadow-lg shadow-red-500/20"
        >
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 relative">
        <MapContainer 
          center={currentLocation || session.location || [37.5665, 126.9780]} 
          zoom={18} 
          className="w-full h-full absolute inset-0 z-0"
          zoomControl={false}
        >
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains="abcd"
            maxZoom={20}
          />
          <MapAutoResize />
          {(currentLocation || session.location) && (
            <Marker 
              position={(currentLocation || session.location) as [number, number]} 
              icon={L.divIcon({
                className: 'custom-marker',
                html: `
                       <div class="flex flex-col items-center drop-shadow-md">
                         <div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">
                           <span class="col-start-1 row-start-1 text-[12px] font-bold text-white whitespace-nowrap ${currentPace && currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${userData?.nickname || 'Me'}</span>
                           ${currentPace && currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-white whitespace-nowrap animate-pop-2">${currentPace}/km</span>` : ''}
                         </div>
                       </div>`,
                iconSize: [80, 40],
                iconAnchor: [40, 40]
              })}
            />
          )}
          <MapUpdater center={currentLocation || session.location || null} isRunning={isRunning} />
        </MapContainer>

        {/* TIMER - Top Center */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <span className="text-white font-extrabold text-5xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wider">
            {formatTimer(elapsedTime)}
          </span>
        </div>

        {/* STATS - Below Timer, Left Aligned, Smaller Font for Mobile */}
        <div className="absolute top-24 left-4 flex flex-col gap-2 z-50 pointer-events-none">
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            DISTANCE {distance ? distance.toFixed(2) : '0.00'} km
          </span>
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            CURRENT PACE {currentPace || "0'00\""} /km
          </span>
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            AVG PACE {avgPace || "0'00\""} /km
          </span>
        </div>

        {/* Control Buttons - Symbol HUD Controls at Bottom Center */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center gap-12">
          {isRunning && !isPaused ? (
            <button 
              onClick={async () => {
                if (session) {
                  await updateDoc(doc(db, 'active_sessions', session.id), { status: 'paused' });
                }
              }}
              className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
            >
              <Pause size={64} fill="currentColor" stroke="none" />
            </button>
          ) : isRunning && isPaused ? (
            <>
              <button 
                onClick={async () => {
                  if (session) {
                    await updateDoc(doc(db, 'active_sessions', session.id), { status: 'running' });
                  }
                }}
                className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
              >
                <Play size={64} fill="currentColor" stroke="none" />
              </button>
              <button 
                onClick={handleFinish}
                className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
              >
                <Square size={64} fill="currentColor" stroke="none" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

const ActiveSoloRunScreen = () => {
  const location = useLocation();
  const sharedCrewIds = location.state?.sharedCrewIds || [];
  const { user, userData } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [distance, setDistance] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentPace, setCurrentPace] = useState("0'00\"");
  const [avgPace, setAvgPace] = useState("0'00\"");
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [activeMembers, setActiveMembers] = useState<UserData[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!userData?.crewIds || userData.crewIds.length === 0) return;
    const q = query(
      collection(db, 'users'),
      where('crewIds', 'array-contains-any', userData.crewIds.slice(0, 10))
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setActiveMembers(snap.docs.map(doc => doc.data() as UserData));
    });
    return () => unsubscribe();
  }, [userData?.crewIds]);
  const isFinishingRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<any>(null);
  const lastDistanceRef = useRef(0);
  const lastValidPosRef = useRef<{lat: number, lng: number, timestamp: number} | null>(null);
  const isAutoPausedRef = useRef(false);
  const zeroSpeedStartTimeRef = useRef<number | null>(null);
  const locationHistoryRef = useRef<{lat: number, lng: number, timestamp: number}[]>([]);
  const latestPaceRef = useRef("0'00\"");

  const formatPace = (paceDecimal: number) => {
    if (!isFinite(paceDecimal) || paceDecimal === 0 || paceDecimal > 60) return "0'00\"";
    const min = Math.floor(paceDecimal);
    const sec = Math.round((paceDecimal - min) * 60);
    return `${min}'${sec.toString().padStart(2, '0')}"`;
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          console.error(err);
          setCurrentLocation([37.5665, 126.9780]);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  useEffect(() => {
    if (countdown === null) return;
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          startRun();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownInterval);
  }, [countdown]);

  const handleStart = () => {
    setCountdown(3);
  };

  const startRun = () => {
    setIsRunning(true);
    setElapsedTime(1);
    zeroSpeedStartTimeRef.current = null;
    
    if (user) {
      setDoc(doc(db, 'active_sessions', user.uid), {
        uid: user.uid,
        sharedCrewIds,
        locationSharingSettings: userData?.locationSharingSettings || null,
        type: 'solo',
        startTime: serverTimestamp(),
        distance: 0,
        pace: '0:00',
        status: 'active',
        location: null
      });
      
      const updates: any = { isRunning: true };
      // ONLY IF the user has allowed sharing, set activeRunStatus to 'solo'
      if (userData?.notificationsEnabled) {
        updates.activeRunStatus = 'solo';
        // IMMEDIATELY after, create a new document in the notifications collection
        sendRunNotification(user, userData, sharedCrewIds, 'start');
      }
      updateDoc(doc(db, 'users', user.uid), updates);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (isFinishingRef.current) return;
        if (pos.coords.accuracy > 40) return; // Loosened GPS Accuracy Filter

        const { latitude, longitude } = pos.coords;
        const currentTimestamp = pos.timestamp;
        
        let speed = pos.coords.speed;
        if (speed === null) {
          if (lastValidPosRef.current) {
            const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
            const timeStr = (currentTimestamp - lastValidPosRef.current.timestamp) / 1000;
            speed = timeStr > 0 ? dist / timeStr : 0;
          } else {
            speed = 0;
          }
        }

        setCurrentLocation([latitude, longitude]);

        // Update lastLocation in users collection for real-time map
        if (user) {
          updateDoc(doc(db, 'users', user.uid), {
            lastLocation: [latitude, longitude],
            currentPace: latestPaceRef.current
          }).catch(() => {});
        }

        if (isPaused) {
          isAutoPausedRef.current = true;
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
          return;
        }

        if (speed !== null && speed < 0.5) {
          if (!zeroSpeedStartTimeRef.current) {
            zeroSpeedStartTimeRef.current = Date.now();
          } else if (Date.now() - zeroSpeedStartTimeRef.current >= 2000) {
            isAutoPausedRef.current = true;
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
            return;
          }
        } else {
          zeroSpeedStartTimeRef.current = null;
          isAutoPausedRef.current = false;
        }

        if (!lastValidPosRef.current) {
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          return;
        }

        const lastPos = lastValidPosRef.current;
        const timeElapsedSec = (currentTimestamp - lastPos.timestamp) / 1000;

        // Time-Throttled Accumulation (Smoothing)
        if (timeElapsedSec >= 3) {
          const dKm = calculateDistance(lastPos.lat, lastPos.lng, latitude, longitude);
          const dMeters = dKm * 1000;
          const velocity = dMeters / timeElapsedSec;

          // Time & Speed Outlier Rejection (The "Usain Bolt" Filter)
          if (velocity <= 8 && velocity >= 0.3) {
            setDistance(prevDist => {
              const nextDist = prevDist + dKm;
              lastDistanceRef.current = nextDist;
              return nextDist;
            });
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          }
        }

        // Rolling Average Pace Calculation
        locationHistoryRef.current.push({ lat: latitude, lng: longitude, timestamp: currentTimestamp });
        locationHistoryRef.current = locationHistoryRef.current.filter(
          p => currentTimestamp - p.timestamp <= 10000 // 10-second rolling window
        );

        if (user) {
          updateDoc(doc(db, 'active_sessions', user.uid), {
            location: [latitude, longitude]
          }).catch(() => {});
        }
      },
      (err) => console.error(err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );
  };

  const handleFinish = async () => {
    if (user) {
      isFinishingRef.current = true;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (timerRef.current) clearInterval(timerRef.current);

      // Strict Cleanup: Turn off the light when stopping
      await updateDoc(doc(db, 'users', user.uid), { 
        isRunning: false,
        activeRunStatus: 'offline' 
      });

      // Run Finish Notification
      if (userData?.notificationsEnabled) {
        sendRunNotification(user, userData, sharedCrewIds, 'finish');
      }

      navigate('/run/summary', { 
        state: { 
          distance: distance, 
          time: elapsedTime, 
          avgPace: avgPace,
          type: 'outdoor'
        } 
      });
    } else {
      navigate('/personal');
    }
  };

  const lastIntervalDistanceRef = useRef(0);

  useEffect(() => {
    if (isRunning && !isPaused) {
      timerRef.current = setInterval(() => {
        if (isFinishingRef.current) {
          clearInterval(timerRef.current);
          return;
        }
        if (isAutoPausedRef.current) return;
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (elapsedTime > 0 && elapsedTime % 10 === 0 && !isPaused && !isFinishingRef.current) {
      if (lastDistanceRef.current > 0) {
        const avgPaceVal = (elapsedTime / 60) / lastDistanceRef.current;
        setAvgPace(formatPace(avgPaceVal));
      } else {
        setAvgPace("0'00\"");
      }
      if (locationHistoryRef.current.length >= 2) {
        const oldest = locationHistoryRef.current[0];
        const newest = locationHistoryRef.current[locationHistoryRef.current.length - 1];
        const distKm = calculateDistance(oldest.lat, oldest.lng, newest.lat, newest.lng);
        const timeSec = (newest.timestamp - oldest.timestamp) / 1000;
        if (timeSec > 0 && distKm > 0) {
          const rollingSpeedMps = (distKm * 1000) / timeSec;
          if (rollingSpeedMps >= 0.5) {
            const paceStr = formatPace((1000 / rollingSpeedMps) / 60);
            setCurrentPace(paceStr);
            latestPaceRef.current = paceStr;
          } else {
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
          }
        } else {
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
        }
      } else {
        setCurrentPace("0'00\"");
        latestPaceRef.current = "0'00\"";
      }
    }
  }, [elapsedTime, isPaused]);

  useEffect(() => {
    handleStart();
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      
      // CRITICAL: Cleanup function to reset status if component unmounts unexpectedly
      if (user && !isFinishingRef.current) {
        updateDoc(doc(db, 'users', user.uid), { 
          isRunning: false,
          activeRunStatus: 'offline' 
        }).catch(err => console.error("Cleanup error:", err));
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-neutral-900 z-[300] flex flex-col">
      {/* Countdown Overlay */}
      <AnimatePresence>
        {countdown !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] flex items-center justify-center bg-black/80"
          >
            <motion.span
              key={countdown}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-9xl text-white font-bold"
            >
              {countdown}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 relative">
        <MapContainer 
          center={currentLocation || [37.5665, 126.9780]} 
          zoom={18} 
          className="w-full h-full absolute inset-0 z-0"
          zoomControl={false}
        >
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains="abcd"
            maxZoom={20}
          />
          <MapAutoResize />
          {currentLocation && (
            <Marker 
              position={currentLocation} 
              icon={L.divIcon({
                className: 'custom-marker',
                html: `
                       <div class="flex flex-col items-center drop-shadow-md">
                         <div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">
                           <span class="col-start-1 row-start-1 text-[12px] font-bold text-white whitespace-nowrap ${currentPace && currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${userData?.nickname || 'Me'}</span>
                           ${currentPace && currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-white whitespace-nowrap animate-pop-2">${currentPace}/km</span>` : ''}
                         </div>
                       </div>`,
                iconSize: [80, 40],
                iconAnchor: [40, 40]
              })}
            />
          )}
          
          {activeMembers.filter(m => m.uid !== user?.uid && (m.activeRunStatus === 'solo' || m.activeRunStatus === 'crew')).map(member => (
            member.lastLocation && (
              <Marker 
                key={member.uid}
                position={member.lastLocation as [number, number]}
                icon={L.divIcon({
                  className: 'custom-marker',
                  html: `
                    <div class="flex flex-col items-center drop-shadow-md">
                      <div class="relative bg-white px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-white text-neutral-900">
                        <span class="col-start-1 row-start-1 text-[12px] font-bold whitespace-nowrap ${member.currentPace && member.currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${member.nickname}</span>
                        ${member.currentPace && member.currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-blue-600 whitespace-nowrap animate-pop-2">${member.currentPace}/km</span>` : ''}
                      </div>
                    </div>
                  `,
                  iconSize: [80, 40],
                  iconAnchor: [40, 40]
                })}
              />
            )
          ))}

          <MapUpdater center={currentLocation} isRunning={isRunning} />
        </MapContainer>

        {/* Top Left: Session Info */}
        <div className="absolute top-10 left-8 z-50 pointer-events-none">
          <div className="text-white font-bold tracking-tight" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
            <p className="text-xs uppercase tracking-[0.2em]">Solo Run</p>
            <p className="text-[8px] text-white/60 uppercase tracking-[0.1em]">
              {sharedCrewIds.length > 0 ? `Sharing with ${sharedCrewIds.length} crews` : 'Private Session'}
            </p>
          </div>
        </div>

        {/* TIMER - Top Center */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <span className="text-white font-extrabold text-5xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wider">
            {formatTimer(elapsedTime)}
          </span>
        </div>

        {/* STATS - Below Timer, Left Aligned, Smaller Font for Mobile */}
        <div className="absolute top-24 left-4 flex flex-col gap-2 z-50 pointer-events-none">
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            DISTANCE {distance ? distance.toFixed(2) : '0.00'} km
          </span>
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            CURRENT PACE {currentPace || "0'00\""} /km
          </span>
          <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
            AVG PACE {avgPace || "0'00\""} /km
          </span>
        </div>

        {/* Control Buttons - Symbol HUD Controls at Bottom Center */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center gap-12">
          {isRunning && !isPaused ? (
            <button 
              onClick={() => setIsPaused(true)}
              className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
            >
              <Pause size={64} fill="currentColor" stroke="none" />
            </button>
          ) : isRunning && isPaused ? (
            <>
              <button 
                onClick={() => setIsPaused(false)}
                className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
              >
                <Play size={64} fill="currentColor" stroke="none" />
              </button>
              <button 
                onClick={handleFinish}
                className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
              >
                <Square size={56} fill="currentColor" stroke="none" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

const PersonalRunScreen = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col">
      <div className="p-8 pt-12 bg-neutral-800/50 backdrop-blur-xl border-b border-white/5">
        <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">SOLO TRAINING</p>
        <h1 className="text-4xl font-bold tracking-tight">개인러닝</h1>
      </div>

      <div className="flex-1 p-6 flex flex-col gap-4">
        <button 
          onClick={() => navigate('/run/indoor')}
          className="flex-1 bg-white/5 rounded-[40px] border border-white/5 flex flex-col items-center justify-center gap-6 group hover:bg-white/10 transition-all"
        >
          <div className="w-24 h-24 bg-orange-500/20 text-orange-400 rounded-[32px] flex items-center justify-center">
            <Dumbbell size={48} />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-2">Indoor Run</h3>
            <p className="text-neutral-500 text-sm font-medium">실내 러닝</p>
          </div>
        </button>

        <button 
          onClick={() => navigate('/personal/setup')}
          className="flex-1 bg-white/5 rounded-[40px] border border-white/5 flex flex-col items-center justify-center gap-6 group hover:bg-white/10 transition-all"
        >
          <div className="w-24 h-24 bg-blue-500/20 text-blue-400 rounded-[32px] flex items-center justify-center">
            <Globe size={48} />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-2">Outdoor Run</h3>
            <p className="text-neutral-500 text-sm font-medium">GPS 기반 솔로 러닝</p>
          </div>
        </button>
      </div>

      <Routes>
        <Route path="setup" element={<LocationSharingSetupScreen />} />
      </Routes>
    </div>
  );
};

const LocationSharingSetupScreen = () => {
  const { user, userData } = useAuth();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [selectedCrews, setSelectedCrews] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'crews'), where('memberUids', 'array-contains', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setCrews(snap.docs.map(d => ({ id: d.id, ...d.data() } as Crew)));
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const toggleCrew = (id: string) => {
    setSelectedCrews(prev => 
      prev.includes(id) ? prev.filter(cid => cid !== id) : [...prev, id]
    );
  };

  const startSoloRun = () => {
    if (userData?.locationEnabled === false) {
      toast.error("위치 권한이 필요합니다.");
      return;
    }
    navigate('/run/solo', { state: { sharedCrewIds: selectedCrews } });
  };

  return (
    <motion.div 
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      className="fixed inset-0 bg-neutral-900 z-[200] flex flex-col"
    >
      <div className="p-8 pt-12 flex items-center gap-4 bg-neutral-800/50 backdrop-blur-xl border-b border-white/5">
        <button onClick={() => navigate(-1)} className="p-3 bg-white/5 rounded-2xl text-white">
          <ChevronLeft size={24} />
        </button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">공유 설정</h1>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">내 위치를 볼 수 있는 크루원 선택</p>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        <div className="bg-blue-500/10 p-6 rounded-[32px] border border-blue-500/20">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center text-white">
              <Shield size={20} />
            </div>
            <h3 className="font-bold text-blue-400">선택적 공유</h3>
          </div>
          <p className="text-sm text-neutral-400 leading-relaxed">
            아래에서 선택한 크루에게만 실시간 위치가 공유됩니다. 아무도 선택하지 않으면 비공개로 개인 러닝이 진행됩니다.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-neutral-500 uppercase tracking-widest px-2">내 크루</h2>
          {loading ? (
            <div className="flex justify-center py-12">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full" />
            </div>
          ) : crews.length === 0 ? (
            <p className="text-center py-12 text-neutral-600 text-sm font-medium">가입된 크루가 없습니다.</p>
          ) : (
            crews.map(crew => (
              <button 
                key={crew.id}
                onClick={() => toggleCrew(crew.id)}
                className={cn(
                  "w-full p-6 rounded-[32px] border transition-all flex items-center justify-between",
                  selectedCrews.includes(crew.id) 
                    ? "bg-blue-500/10 border-blue-500/50" 
                    : "bg-white/5 border-white/5 hover:bg-white/10"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                    selectedCrews.includes(crew.id) ? "bg-blue-500 text-white" : "bg-neutral-800 text-neutral-500"
                  )}>
                    <Users size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold">{crew.name}</p>
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest mt-0.5">{crew.region}</p>
                  </div>
                </div>
                <div className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                  selectedCrews.includes(crew.id) ? "bg-blue-500 border-blue-500" : "border-neutral-700"
                )}>
                  {selectedCrews.includes(crew.id) && <Check size={14} className="text-white" />}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="p-8 bg-neutral-900 border-t border-white/5">
        <button 
          onClick={startSoloRun}
          className="w-full bg-blue-500 text-white py-6 rounded-[32px] font-bold text-lg shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all"
        >
          <Play size={24} fill="white" /> Start
        </button>
      </div>
    </motion.div>
  );
};

const MapController = ({ activeMembers, mapCenter, initialFitDone, setInitialFitDone }: any) => {
  const map = useMap();
  
  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    if (activeMembers.length > 0 && !initialFitDone) {
      const validLocations = activeMembers
        .filter((m: any) => m.lastLocation)
        .map((m: any) => m.lastLocation as [number, number]);
      
      if (validLocations.length > 0) {
        const bounds = L.latLngBounds(validLocations);
        if (mapCenter) bounds.extend(mapCenter);
        map.fitBounds(bounds, { padding: [50, 50] });
        setInitialFitDone(true);
      }
    }
  }, [activeMembers, initialFitDone, mapCenter, map, setInitialFitDone]);

  return null;
};

const CrewMapScreen = ({ crewId, onClose }: { crewId: string, onClose: () => void }) => {
  const { user, userData } = useAuth();
  const [activeMembers, setActiveMembers] = useState<UserData[]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([37.5665, 126.9780]);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const [initialFitDone, setInitialFitDone] = useState(false);

  useEffect(() => {
    // 1. Fix the Blank Screen (Map Initialization)
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          console.error("Error getting current position:", err);
          setMapCenter([37.5665, 126.9780]);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setMapCenter([37.5665, 126.9780]);
    }

    // 2. Real-time Multi-User Sync Logic
    const q = query(
      collection(db, 'users'),
      where('crewIds', 'array-contains', crewId)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const members = snap.docs.map(doc => doc.data() as UserData);
      setActiveMembers(members);
    }, (error) => {
      console.error("Error syncing crew locations:", error);
    });

    return () => unsubscribe();
  }, [crewId]);

  const handleRecenter = () => {
    if (mapInstance && mapCenter) {
      mapInstance.setView(mapCenter, 18);
    }
  };

  return (
    <div className="fixed inset-0 bg-neutral-900 z-[150] flex flex-col w-full h-full">
      <div className="p-6 bg-neutral-900/80 backdrop-blur-md text-white flex justify-between items-center border-b border-white/5">
        <h2 className="text-xl font-bold tracking-tight">Live Crew Map</h2>
        <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
          <X size={24} />
        </button>
      </div>
      
      <div className="flex-1 relative">
        {mapCenter && (
          <MapContainer 
            center={mapCenter} 
            zoom={15} 
            className="w-full h-full absolute inset-0 z-0"
            zoomControl={false}
            ref={setMapInstance}
          >
            <TileLayer 
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              subdomains="abcd"
              maxZoom={20}
            />
            <MapAutoResize />
            
            <MapController 
              activeMembers={activeMembers} 
              mapCenter={mapCenter} 
              initialFitDone={initialFitDone} 
              setInitialFitDone={setInitialFitDone} 
            />

            {/* Local User Marker */}
            <Marker 
              position={mapCenter}
              icon={L.divIcon({
                className: 'custom-marker',
                html: `
                       <div class="flex flex-col items-center drop-shadow-md">
                         <div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">
                           <span class="col-start-1 row-start-1 text-[12px] font-bold text-white whitespace-nowrap ${userData?.currentPace && userData.currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${userData?.nickname || 'Me'}</span>
                           ${userData?.currentPace && userData.currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-white whitespace-nowrap animate-pop-2">${userData.currentPace}/km</span>` : ''}
                         </div>
                       </div>`,
                iconSize: [80, 40],
                iconAnchor: [40, 40]
              })}
            />

            {/* Other Crew Members */}
            {activeMembers.filter(m => m.uid !== user?.uid && (m.activeRunStatus === 'solo' || m.activeRunStatus === 'crew')).map(member => (
              member.lastLocation && (
                <Marker 
                  key={member.uid}
                  position={member.lastLocation as [number, number]}
                  eventHandlers={{
                    click: () => {
                      if (mapInstance && member.activeRunStatus && ['solo', 'crew'].includes(member.activeRunStatus)) {
                        mapInstance.flyTo(member.lastLocation as [number, number], 18, { duration: 1 });
                      }
                    }
                  }}
                  icon={L.divIcon({
                    className: 'custom-marker',
                    html: `
                      <div class="flex flex-col items-center drop-shadow-md">
                        <div class="relative bg-white px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-white text-neutral-900">
                          <span class="col-start-1 row-start-1 text-[12px] font-bold whitespace-nowrap ${member.currentPace && member.currentPace !== "0'00\"" ? 'animate-pop-1' : ''}">${member.nickname}</span>
                          ${member.currentPace && member.currentPace !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-blue-600 whitespace-nowrap animate-pop-2">${member.currentPace}/km</span>` : ''}
                        </div>
                      </div>
                    `,
                    iconSize: [80, 40],
                    iconAnchor: [40, 40]
                  })}
                />
              )
            ))}
          </MapContainer>
        )}

        {/* Re-center Button */}
        <button 
          onClick={handleRecenter}
          className="absolute bottom-8 right-8 z-[100] p-4 bg-blue-500 text-white rounded-full shadow-2xl hover:bg-blue-600 transition-all active:scale-95"
        >
          <Navigation size={24} />
        </button>
      </div>
    </div>
  );
};

const CreateCrewModal = ({ onClose }: { onClose: () => void }) => {
  const { userData } = useAuth();
  const [name, setName] = useState('');
  const [province, setProvince] = useState('서울');
  const [city, setCity] = useState(REGIONS['서울'][0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData) return;
    if (!name || !province || !city) return setError('Please fill in all fields.');

    setLoading(true);
    setError('');

    try {
      const crewNameRef = doc(db, 'crewNames', name.toLowerCase());
      const crewNameSnap = await getDoc(crewNameRef);
      if (crewNameSnap.exists()) {
        setLoading(false);
        return setError('This crew name is already taken.');
      }

      const batch = writeBatch(db);
      const crewRef = doc(collection(db, 'crews'));
      const combinedRegion = `${province} - ${city}`;
      
      const crewData: Crew = {
        id: crewRef.id,
        name,
        region: combinedRegion,
        leaderUid: userData.uid,
        memberUids: [userData.uid],
        applicantUids: []
      };

      batch.set(crewRef, crewData);
      batch.set(crewNameRef, { crewId: crewRef.id });
      batch.update(doc(db, 'users', userData.uid), { 
        crewIds: arrayUnion(crewRef.id) 
      });

      await batch.commit();
      toast.success('크루가 성공적으로 생성되었습니다!');
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('크루 생성에 실패했습니다.');
      setError('Failed to create crew.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        className="bg-neutral-900 w-full max-w-md rounded-[32px] p-8 border border-white/10 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold tracking-tight text-white">크루 생성</h3>
          <button onClick={onClose} className="p-2 text-neutral-500 hover:text-white transition-colors"><X size={24} /></button>
        </div>

        <form onSubmit={handleCreate} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-neutral-500 mb-2">크루 이름</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 서울 러너스"
              className="w-full bg-neutral-800 border border-neutral-700 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-neutral-500 transition-all"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-neutral-500 mb-2">시/도</label>
              <div className="relative">
                <select 
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setCity(REGIONS[e.target.value][0]);
                  }}
                  className="w-full bg-neutral-800 border border-neutral-700 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white text-sm appearance-none cursor-pointer hover:bg-neutral-750 transition-colors"
                >
                  {Object.keys(REGIONS).map(p => (
                    <option key={p} value={p} className="bg-neutral-900 text-white">{p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-neutral-500 mb-2">시/군/구</label>
              <div className="relative">
                <select 
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-neutral-800 border border-neutral-700 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white text-sm appearance-none cursor-pointer hover:bg-neutral-750 transition-colors"
                >
                  {REGIONS[province].map(c => (
                    <option key={c} value={c} className="bg-neutral-900 text-white">{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-white text-neutral-900 font-bold py-4 rounded-2xl disabled:opacity-50 hover:bg-blue-500 hover:text-white transition-all active:scale-95 shadow-lg shadow-white/5"
          >
            {loading ? "Creating..." : "Create Crew"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const SearchCrewModal = ({ onClose }: { onClose: () => void }) => {
  const { userData } = useAuth();
  const [search, setSearch] = useState('');
  const [allCrews, setAllCrews] = useState<Crew[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllCrews = async () => {
      try {
        const q = query(collection(db, 'crews'), limit(50));
        const snap = await getDocs(q);
        setAllCrews(snap.docs.map(d => ({ id: d.id, ...d.data() as any } as Crew)));
      } catch (err) {
        console.error(err);
        toast.error('크루 목록을 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };
    fetchAllCrews();
  }, []);

  const filteredCrews = allCrews.filter(crew => 
    crew.name.toLowerCase().includes(search.toLowerCase()) ||
    crew.region.toLowerCase().includes(search.toLowerCase())
  );

  const applyToCrew = async (crew: Crew) => {
    if (!userData) return;
    try {
      const batch = writeBatch(db);
      // Create notification
      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        type: 'crew_join_request',
        senderId: userData.uid,
        senderName: userData.nickname,
        recipientId: crew.leaderUid,
        crewId: crew.id,
        crewName: crew.name,
        status: 'pending',
        createdAt: new Date().toISOString(),
        timestamp: serverTimestamp()
      });
      // Add to applicantUids in crew
      batch.update(doc(db, 'crews', crew.id), {
        applicantUids: arrayUnion(userData.uid)
      });
      await batch.commit();
      alert('가입 신청이 완료되었습니다. 크루장의 수락을 기다려주세요.');
      onClose();
    } catch (err) {
      console.error(err);
      alert('가입 신청에 실패했습니다.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        className="bg-neutral-900 w-full max-w-md rounded-[32px] p-8 max-h-[80vh] flex flex-col border border-white/10 shadow-2xl"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold tracking-tight text-white">Find Crew</h3>
          <button onClick={onClose} className="p-2 text-neutral-500 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" size={20} />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="이름 또는 지역으로 검색..."
              className="w-full bg-neutral-800 border border-white/5 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-neutral-500 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {loading ? (
            <div className="flex justify-center py-8">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full" />
            </div>
          ) : filteredCrews.length === 0 ? (
            <p className="text-center py-8 text-neutral-500 font-medium">검색된 크루가 없습니다.</p>
          ) : (
            filteredCrews.map(c => (
              <div key={c.id} className="p-5 bg-white/5 rounded-2xl border border-white/5 flex justify-between items-center hover:bg-white/10 transition-all group">
                <div className="flex items-center gap-4">
                  {c.profileImageUrl ? (
                    <img src={c.profileImageUrl} alt={c.name} className="w-12 h-12 rounded-xl object-cover border border-white/10" />
                  ) : (
                    <div className="w-12 h-12 bg-neutral-800 rounded-xl flex items-center justify-center text-neutral-500 border border-white/10">
                      <Users size={20} />
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-white group-hover:text-blue-400 transition-colors">{c.name}</p>
                    <p className="text-[10px] uppercase font-bold text-neutral-500 tracking-widest mt-1">{c.region} • {c.memberUids.length}</p>
                  </div>
                </div>
                <button 
                  onClick={() => applyToCrew(c)}
                  disabled={c.applicantUids?.includes(userData?.uid || '') || c.memberUids.includes(userData?.uid || '')}
                  className="bg-white text-neutral-900 text-xs font-bold px-5 py-2.5 rounded-xl disabled:opacity-30 hover:bg-blue-500 hover:text-white transition-all active:scale-95"
                >
                  {c.memberUids.includes(userData?.uid || '') ? "가입됨" : c.applicantUids?.includes(userData?.uid || '') ? "신청 중" : "가입 신청"}
                </button>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

const ApplicantRow: React.FC<{ uid: string; crewId: string }> = ({ uid, crewId }) => {
  const [applicant, setApplicant] = useState<UserData | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'users', uid)).then(snap => {
      if (snap.exists()) setApplicant(snap.data() as UserData);
    });
  }, [uid]);

  const handleAction = async (accept: boolean) => {
    try {
      const batch = writeBatch(db);
      const crewRef = doc(db, 'crews', crewId);
      
      if (accept) {
        batch.update(crewRef, {
          applicantUids: arrayRemove(uid),
          memberUids: arrayUnion(uid)
        });
        batch.update(doc(db, 'users', uid), { 
          crewIds: arrayUnion(crewId) 
        });
      } else {
        batch.update(crewRef, {
          applicantUids: arrayRemove(uid)
        });
      }
      
      await batch.commit();
    } catch (err) {
      console.error(err);
    }
  };

  if (!applicant) return null;

  return (
    <div className="p-4 bg-white rounded-2xl border border-neutral-100 flex justify-between items-center shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-neutral-100 rounded-full flex items-center justify-center font-bold text-neutral-600">
          {applicant.nickname[0].toUpperCase()}
        </div>
        <div>
          <p className="font-bold text-sm">{applicant.nickname}</p>
          <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest">{applicant.gender}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={() => handleAction(true)} className="p-2 bg-green-50 text-green-600 rounded-xl"><Check size={18} /></button>
        <button onClick={() => handleAction(false)} className="p-2 bg-red-50 text-red-600 rounded-xl"><X size={18} /></button>
      </div>
    </div>
  );
};

const CreatePostSection = ({ crewId }: { crewId: string }) => {
  const { userData } = useAuth();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePost = async () => {
    if (!content || !userData) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'posts'), {
        crewId,
        authorUid: userData.uid,
        authorNickname: userData.nickname,
        content,
        likesCount: 0,
        likedByUids: [],
        comments: [],
        timestamp: serverTimestamp()
      });
      setContent('');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-4 rounded-3xl border border-neutral-100 shadow-sm">
      <textarea 
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="무슨 생각을 하고 계신가요?"
        className="w-full bg-neutral-50 p-4 rounded-2xl focus:outline-none resize-none h-24 text-sm"
      />
      <div className="flex justify-end mt-3">
        <button 
          onClick={handlePost}
          disabled={loading || !content}
          className="bg-neutral-900 text-white font-bold px-6 py-2 rounded-xl text-sm disabled:opacity-50"
        >
          {loading ? "Posting..." : "Post"}
        </button>
      </div>
    </div>
  );
};

const PostCard: React.FC<{ 
  post: Post; 
  onCommentClick?: () => void; 
  onProfileClick?: (uid: string) => void;
  hideComments?: boolean 
}> = ({ post, onCommentClick, onProfileClick, hideComments }) => {
  const { user, userData } = useAuth();
  const [isLiking, setIsLiking] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const likedBy = post.likedByUids || [];
  const isLiked = user ? likedBy.includes(user.uid) : false;

  const handleLike = async () => {
    if (!user || !userData || isLiking) return;
    setIsLiking(true);
    try {
      const postRef = doc(db, 'posts', post.id);
      if (isLiked) {
        await updateDoc(postRef, {
          likedByUids: arrayRemove(user.uid)
        });
      } else {
        await updateDoc(postRef, {
          likedByUids: arrayUnion(user.uid)
        });

        // Create notification if not self-action
        if (post.authorUid !== user.uid) {
          try {
            await addDoc(collection(db, 'notifications'), {
              recipientId: post.authorUid,
              senderId: user.uid,
              senderName: userData.nickname,
              type: 'like',
              postId: post.id,
              status: 'pending',
              timestamp: serverTimestamp()
            });
          } catch (notifErr) {
            console.error("Notification trigger failed:", notifErr);
          }
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDeletePost = async () => {
    if (!user || post.authorUid !== user.uid) return;
    setShowConfirm(true);
  };

  const confirmDeletePost = async () => {
    if (!user || post.authorUid !== user.uid) return;
    setShowConfirm(false);
    try {
      await deleteDoc(doc(db, 'posts', post.id));
      toast.success("게시물이 삭제되었습니다.");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
    }
  };

  return (
    <motion.div 
      id={`post-${post.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 rounded-3xl border border-white/10 shadow-sm overflow-hidden relative z-0"
    >
      <ConfirmModal 
        isOpen={showConfirm}
        message="정말 이 게시물을 삭제하시겠습니까?"
        onConfirm={confirmDeletePost}
        onCancel={() => setShowConfirm(false)}
      />
      <div className="p-4 flex items-center justify-between border-b border-white/5 relative z-10">
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center text-white text-xs font-bold cursor-pointer"
            onClick={() => onProfileClick?.(post.authorUid)}
          >
            {post.authorNickname[0].toUpperCase()}
          </div>
          <div>
            <p 
              className="text-sm font-bold text-white cursor-pointer hover:underline"
              onClick={() => onProfileClick?.(post.authorUid)}
            >
              {post.authorNickname}
            </p>
            <p className="text-[10px] text-neutral-400 font-medium tracking-wide">
              {post.timestamp?.toDate ? post.timestamp.toDate().toLocaleDateString() : 'Just now'}
            </p>
          </div>
        </div>
        {user && post.authorUid === user.uid && (
          <button 
            onClick={handleDeletePost}
            className="p-2 text-neutral-400 hover:text-red-500 transition-colors"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      
      <div className="p-6">
        <p className="text-white/90 leading-relaxed mb-4">{post.content}</p>
        
        {post.imageUrl && (
          <div className="mb-4 rounded-3xl overflow-hidden border border-white/10 shadow-sm">
            <img 
              src={post.imageUrl} 
              alt="Run Verification" 
              className="w-full h-auto object-cover max-h-96"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
        
        {post.runData && (
          <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center shadow-sm">
              {post.runData.type === 'Indoor' ? <Dumbbell className="text-orange-500" /> : <MapIcon className="text-blue-500" />}
            </div>
            <div>
              <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{post.runData.type} Run</p>
              <p className="text-lg font-bold text-white">{post.runData.distance.toFixed(2)} km</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-6 pt-4 border-t border-white/5">
          <button 
            onClick={handleLike} 
            disabled={isLiking}
            className={cn(
              "flex items-center gap-2 transition-colors",
              isLiked ? "text-red-500" : "text-neutral-500 hover:text-red-500"
            )}
          >
            <Heart size={20} className={isLiked ? "fill-red-500" : ""} />
            <span className="text-sm font-bold text-white">{likedBy.length}</span>
          </button>
          <button 
            onClick={onCommentClick}
            className="flex items-center gap-2 text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <MessageCircle size={20} />
            <span className="text-sm font-bold">{post.comments.length}</span>
          </button>
        </div>
      </div>

      {!hideComments && post.comments.length > 0 && (
        <div className="bg-neutral-50 p-4 space-y-3 border-t border-neutral-100">
          {post.comments.slice(0, 2).map((c, i) => (
            <div key={i} className="text-xs">
              <span className="font-bold text-neutral-900 mr-2">{c.authorNickname}</span>
              <span className="text-neutral-600">{c.text}</span>
            </div>
          ))}
          {post.comments.length > 2 && (
            <button 
              onClick={onCommentClick}
              className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest hover:text-neutral-900"
            >
              View all {post.comments.length} comments
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
};

const CommentThread = ({ post, onBack }: { post: Post; onBack: () => void }) => {
  const { user, userData } = useAuth();
  const [comment, setComment] = useState('');
  const [currentPost, setCurrentPost] = useState<Post>(post);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'posts', post.id), (doc) => {
      if (doc.exists()) {
        setCurrentPost({ id: doc.id, ...doc.data() } as Post);
      }
    });
    return () => unsub();
  }, [post.id]);

  const handleComment = async () => {
    if (!comment || !userData || !user) return;
    
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        comments: arrayUnion({
          authorNickname: userData.nickname,
          text: comment,
          timestamp: new Date()
        })
      });
      setComment('');

      // Create notification if not self-action
      if (post.authorUid !== user.uid) {
        try {
          await addDoc(collection(db, 'notifications'), {
            recipientId: post.authorUid,
            senderId: user.uid,
            senderName: userData.nickname,
            type: 'comment',
            postId: post.id,
            status: 'pending',
            timestamp: serverTimestamp()
          });
        } catch (notifErr) {
          console.error("Notification trigger failed:", notifErr);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col pb-24">
      <div className="p-6 bg-white border-b border-neutral-100 sticky top-0 z-20 flex items-center gap-4 shadow-sm">
        <button onClick={onBack} className="p-2 bg-neutral-100 rounded-xl text-neutral-600">
          <ChevronRight className="rotate-180" size={20} />
        </button>
        <h2 className="text-lg font-bold tracking-tight">Comments</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <PostCard post={currentPost} hideComments={true} />
        
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">All Comments</h3>
          {currentPost.comments.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-neutral-100 text-center">
              <p className="text-neutral-400 text-sm">No comments yet. Be the first to leave one!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {currentPost.comments.map((c, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-4 rounded-2xl border border-neutral-100 shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-neutral-900">{c.authorNickname}</span>
                    <span className="text-[10px] text-neutral-400 font-medium">
                      {c.timestamp instanceof Date ? c.timestamp.toLocaleTimeString() : 'Just now'}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-700">{c.text}</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-20 left-0 right-0 p-4 bg-white border-t border-neutral-100 flex gap-2 z-30">
        <input 
          type="text" 
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="댓글을 입력하세요..."
          className="flex-1 bg-neutral-50 px-4 py-3 rounded-2xl text-sm focus:outline-none border border-neutral-100"
        />
        <button 
          onClick={handleComment} 
          disabled={!comment}
          className="bg-neutral-900 text-white font-bold text-sm px-6 rounded-2xl disabled:opacity-50"
        >
          게시
        </button>
      </div>
    </div>
  );
};

const MembersModal = ({ crew, onClose }: { crew: Crew, onClose: () => void }) => {
  const { userData } = useAuth();
  const [members, setMembers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [memberToKick, setMemberToKick] = useState<UserData | null>(null);

  const isLeader = crew.leaderUid === userData?.uid;

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const memberData: UserData[] = [];
        for (const uid of crew.memberUids) {
          const userDoc = await getDoc(doc(db, 'users', uid));
          if (userDoc.exists()) {
            memberData.push(userDoc.data() as UserData);
          }
        }
        setMembers(memberData);
      } catch (error) {
        console.error("Error fetching members:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, [crew.memberUids]);

  const handleKickMember = async (targetMember: UserData) => {
    if (!userData || !crew) return;
    setMemberToKick(targetMember);
  };

  const confirmKickMember = async () => {
    if (!userData || !crew || !memberToKick) return;
    const targetMember = memberToKick;
    setMemberToKick(null);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetMember.uid), { 
        crewIds: arrayRemove(crew.id) 
      });
      batch.update(doc(db, 'crews', crew.id), {
        memberUids: arrayRemove(targetMember.uid)
      });
      
      // Notification
      await addDoc(collection(db, 'notifications'), {
        recipientId: targetMember.uid,
        senderId: userData.uid,
        senderName: userData.nickname,
        type: 'kick',
        status: 'pending',
        timestamp: serverTimestamp()
      });

      await batch.commit();
      toast.success(`${targetMember.nickname} 멤버를 방출했습니다.`);
      setMembers(prev => prev.filter(m => m.uid !== targetMember.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `crews/${crew.id}`);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-4">
      <ConfirmModal 
        isOpen={!!memberToKick}
        message={`정말 ${memberToKick?.nickname} 멤버를 방출하시겠습니까?`}
        onConfirm={confirmKickMember}
        onCancel={() => setMemberToKick(null)}
      />
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-[32px] overflow-hidden max-h-[80vh] flex flex-col"
      >
        <div className="p-6 border-b border-neutral-100 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold tracking-tight">크루 멤버</h3>
            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest">{members.length}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-neutral-100 rounded-full text-neutral-400">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex justify-center p-8">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-6 h-6 border-2 border-neutral-900 border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="space-y-4">
              {members.map((member) => (
                <div key={member.uid} className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-neutral-900 rounded-xl flex items-center justify-center text-white font-bold">
                      {member.nickname[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold">{member.nickname}</p>
                      <p className="text-[10px] text-neutral-400 uppercase font-bold tracking-widest">{member.gender}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs font-bold text-neutral-900">{(member.total_indoor_dist + member.total_outdoor_dist).toFixed(1)}km</p>
                      <p className="text-[10px] text-neutral-400 uppercase font-bold tracking-widest">Total</p>
                    </div>
                    {isLeader && member.uid !== userData.uid && (
                      <button 
                        onClick={() => handleKickMember(member)}
                        className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                        title="Remove Member"
                      >
                        <UserMinus size={18} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const ProfileModal = ({ uid, onClose, crewContext }: { uid: string, onClose: () => void, crewContext?: Crew }) => {
  const { user, userData: currentUserData } = useAuth();
  const [profile, setProfile] = useState<UserData | null>(null);
  const [crewName, setCrewName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isLeaderInContext = crewContext && user?.uid === crewContext.leaderUid;
  const isTargetNotLeader = uid !== crewContext?.leaderUid;
  const canKick = isLeaderInContext && isTargetNotLeader;

  const [stats, setStats] = useState({
    totalDist: 0,
    outdoorDist: 0,
    indoorDist: 0,
    avgPace: "0'00\""
  });

  const normalizePaceDisplay = (pace: any) => {
    if (typeof pace !== 'string' || !pace) return "0'00\"";
    if (pace.match(/^\d+'\d{2}"$/)) return pace;
    const parts = pace.split(/[:']/);
    if (parts.length >= 2) {
      const m = parts[0].trim();
      const s = parts[1].replace(/[^0-9]/g, '').trim();
      return `${m || 0}'${(s || '0').slice(0, 2).padStart(2, '0')}"`;
    }
    return pace;
  };

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserData;
        setProfile(data);
        setIsFollowing(currentUserData?.following?.includes(uid) || false);
        
        if (data.crewIds && data.crewIds.length > 0) {
          getDoc(doc(db, 'crews', data.crewIds[0])).then(crewSnap => {
            if (crewSnap.exists()) setCrewName(crewSnap.data().name);
          });
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, [uid, currentUserData?.following]);

  useEffect(() => {
    if (!uid) return;
    const qAll = query(collection(db, 'users', uid, 'runs'), orderBy('timestamp', 'desc'));
    const unsub = onSnapshot(qAll, (snapAll) => {
      const allRunsData = snapAll.docs.map(d => ({
        distance: d.data().distance || 0,
        time: d.data().duration || d.data().time || 0,
        avgPace: normalizePaceDisplay(d.data().avgPace || d.data().avgSpeed),
        type: d.data().type || 'Outdoor'
      }));

      let totalOutdoor = 0;
      let totalIndoor = 0;
      let totalDuration = 0;

      allRunsData.forEach(r => {
        let runTime = r.time || 0;
        const dist = r.distance || 0;
        if (r.type === 'Outdoor' || r.type === 'outdoor') totalOutdoor += dist;
        else totalIndoor += dist;
        totalDuration += runTime;
      });

      const totalDist = totalOutdoor + totalIndoor;
      
      let paceStr = "0'00\"";
      if (totalDist > 0) {
        const totalSecondsPerKm = totalDuration / totalDist;
        const mins = Math.floor(totalSecondsPerKm / 60);
        const secs = Math.round(totalSecondsPerKm % 60);
        paceStr = `${mins}'${secs.toString().padStart(2, '0')}"`;
      }
      
      setStats({
        totalDist,
        outdoorDist: totalOutdoor,
        indoorDist: totalIndoor,
        avgPace: paceStr
      });
    });
    return () => unsub();
  }, [uid]);

  const handleKickAction = async () => {
    if (!user || !currentUserData || !profile || !crewContext || actionLoading) return;
    setShowConfirm(true);
  };

  const confirmKickAction = async () => {
    if (!user || !currentUserData || !profile || !crewContext) return;
    setShowConfirm(false);
    setActionLoading(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), { 
        crewIds: arrayRemove(crewContext.id) 
      });
      batch.update(doc(db, 'crews', crewContext.id), {
        memberUids: arrayRemove(uid)
      });
      
      // Notification
      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        recipientId: uid,
        senderId: user.uid,
        senderName: currentUserData.nickname,
        type: 'kick',
        status: 'pending',
        timestamp: serverTimestamp()
      });
      
      await batch.commit();
      toast.success(`${profile.nickname} 멤버를 강퇴했습니다.`);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('강퇴 처리 중 오류가 발생했습니다.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFollowAction = async () => {
    if (!user || !currentUserData || !profile || actionLoading) return;
    setActionLoading(true);
    try {
      const batch = writeBatch(db);
      const currentUserRef = doc(db, 'users', user.uid);
      const targetUserRef = doc(db, 'users', uid);

      if (isFollowing) {
        batch.update(currentUserRef, { following: arrayRemove(uid) });
        batch.update(targetUserRef, { followers: arrayRemove(user.uid) });
      } else {
        batch.update(currentUserRef, { following: arrayUnion(uid) });
        batch.update(targetUserRef, { followers: arrayUnion(user.uid) });
        
        // Notification
        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
          recipientId: uid,
          senderId: user.uid,
          senderName: currentUserData.nickname,
          type: 'follow',
          status: 'pending',
          timestamp: serverTimestamp()
        });
      }
      await batch.commit();
      toast.success(isFollowing ? `${profile.nickname}님 팔로우를 취소했습니다` : `${profile.nickname}님을 팔로우합니다`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !profile) return null;

  return (
    <div className="fixed inset-0 bg-black z-[150] overflow-y-auto">
      <ConfirmModal 
        isOpen={showConfirm}
        message={`정말 ${profile?.nickname} 멤버를 강퇴하시겠습니까?`}
        onConfirm={confirmKickAction}
        onCancel={() => setShowConfirm(false)}
      />
      {/* Top Header */}
      <header className="h-16 bg-neutral-900 flex items-center justify-between px-6 border-b border-white/5 z-20 sticky top-0">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-2 -ml-2 text-white/50 hover:text-white transition-colors">
            <X size={24} />
          </button>
          <span className="text-white font-black text-xl tracking-tighter italic ml-2">PROFILE</span>
        </div>
        <div className="flex items-center gap-4">
          {user?.uid !== uid && (
            canKick ? (
              <button 
                onClick={handleKickAction}
                disabled={actionLoading}
                className="py-1.5 px-4 rounded-full text-xs font-bold flex items-center gap-2 transition-all bg-red-500/20 text-red-500 hover:bg-red-500/30"
              >
                {actionLoading ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-3 h-3 border-2 border-current border-t-transparent rounded-full" />
                ) : (
                  <>강퇴하기</>
                )}
              </button>
            ) : (
              <button 
                onClick={handleFollowAction}
                disabled={actionLoading}
                className={cn(
                  "py-1.5 px-4 rounded-full text-xs font-bold flex items-center gap-2 transition-all",
                  isFollowing 
                    ? "bg-white/10 text-white hover:bg-white/20" 
                    : "bg-[#ff6600] text-black hover:bg-[#ff8533]"
                )}
              >
                {actionLoading ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-3 h-3 border-2 border-current border-t-transparent rounded-full" />
                ) : isFollowing ? (
                  <>Unfollow</>
                ) : (
                  <>Follow</>
                )}
              </button>
            )
          )}
        </div>
      </header>

      {/* Hero Section matching Dashboard */}
      <div className="flex flex-col md:flex-row items-center w-full px-6 pt-12 pb-12 md:h-[600px] border-b border-white/5 bg-gradient-to-b from-neutral-900 to-black relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#ff6600]/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="w-full md:w-1/2 flex justify-center items-center mb-10 md:mb-0">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="w-64 h-64 md:w-80 md:h-80 rounded-[48px] border-4 border-[#ff6600] overflow-hidden shadow-[0_0_60px_#ff660044] bg-neutral-800 flex items-center justify-center relative">
              <model-viewer
                src="https://cdn.jsdelivr.net/gh/jaesutang/We-are-the-Asset@main/man_anim.glb"
                alt="3D PoC Model"
                auto-rotate
                camera-controls
                autoplay
                environment-image="neutral"
                style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none opacity-50" />
            </div>
            <div className="absolute -bottom-4 right-4 bg-[#ff6600] text-black text-[10px] font-black px-6 py-2 rounded-full uppercase tracking-[0.2em] shadow-2xl flex items-center gap-2">
              <CheckCircle2 size={12} />
              {profile.gender || 'POC'} ATHLETE
            </div>
          </motion.div>
        </div>

        <div className="flex flex-col items-start justify-center text-left w-full md:w-1/2 p-4 md:p-12 relative z-10">
          <div className="space-y-8 md:space-y-12 w-full">
            <div className="text-left w-full">
              <div className="flex items-center justify-between mb-3 w-full">
                <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter leading-none italic uppercase truncate pr-4">
                  {profile.nickname}
                </h1>
                <div className="flex items-center gap-4 text-white/50 text-xs font-bold uppercase tracking-widest whitespace-nowrap">
                  <span className="flex items-center gap-1"><Users size={14}/> {profile.followers?.length || 0}</span>
                </div>
              </div>
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.4em] mb-8">
                CREW: {crewName || "NONE"}
              </p>
            </div>

            <div className="space-y-6 md:space-y-8 text-left w-full">
              <div className="text-left w-full">
                <p className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                  {stats.totalDist.toFixed(2)} <span className="text-xl md:text-2xl font-bold tracking-tight text-neutral-500">km</span>
                </p>
                <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">토탈 거리 (Total Distance)</p>
              </div>

              <div className="space-y-4 md:space-y-6 text-left w-full">
                <div className="text-left w-full">
                  <p className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                    {stats.outdoorDist.toFixed(2)} <span className="text-base md:text-lg font-bold tracking-tight text-neutral-500">km</span>
                  </p>
                  <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">실외 총주행거리 (Outdoor)</p>
                </div>
                <div className="text-left w-full">
                  <p className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-none mb-2 text-left w-full">
                    {stats.indoorDist.toFixed(2)} <span className="text-base md:text-lg font-bold tracking-tight text-neutral-500">km</span>
                  </p>
                  <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">실내 총주행거리 (Indoor)</p>
                </div>
              </div>

              <div className="text-left w-full">
                <p className="text-4xl md:text-5xl font-black text-blue-400 tracking-tighter leading-none mb-2 text-left w-full">
                  {stats.avgPace}
                </p>
                <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-[0.2em] text-left w-full">평균 페이스 (Avg Pace) /km</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const UserSearchModal = ({ onClose, onSelectUser }: { onClose: () => void, onSelectUser: (uid: string) => void }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<(UserData & { crewName?: string })[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchTerm.length < 2) {
      setResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'users'),
          where('nickname', '>=', searchTerm),
          where('nickname', '<=', searchTerm + '\uf8ff'),
          limit(10)
        );
        const snap = await getDocs(q);
        const users = snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserData));
        
        // Fetch crew names for results
        const usersWithCrews = await Promise.all(users.map(async (u) => {
          if (u.crewIds && u.crewIds.length > 0) {
            const crewSnap = await getDoc(doc(db, 'crews', u.crewIds[0]));
            return { ...u, crewName: crewSnap.exists() ? crewSnap.data().name : 'None' };
          }
          return { ...u, crewName: 'None' };
        }));

        setResults(usersWithCrews);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  return (
    <div className="fixed inset-0 bg-white z-[200] flex flex-col">
      <div className="p-6 border-b border-neutral-100 flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={20} />
          <input 
            autoFocus
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by nickname..."
            className="w-full bg-neutral-50 border border-neutral-200 pl-12 pr-4 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
          />
        </div>
        <button onClick={onClose} className="p-4 bg-neutral-100 rounded-2xl text-neutral-400 hover:text-neutral-900 transition-colors">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex justify-center p-12">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full" />
          </div>
        ) : results.length === 0 ? (
          <div className="text-center p-12 text-neutral-400">
            {searchTerm.length < 2 ? "Type at least 2 characters to search" : "No users found"}
          </div>
        ) : (
          <div className="space-y-4">
            {results.map(user => (
              <button 
                key={user.uid}
                onClick={() => onSelectUser(user.uid)}
                className="w-full flex items-center justify-between p-4 bg-white border border-neutral-100 rounded-3xl hover:bg-neutral-50 transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-neutral-900 rounded-2xl flex items-center justify-center text-white">
                    <UserIcon size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-neutral-900">{user.nickname}</p>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                      {user.gender}, Crew: {user.crewName}
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} className="text-neutral-300 group-hover:text-neutral-900 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const SocialScreen = () => {
  const { user, userData } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'following' | 'discover'>('following');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    if (!user || !userData) return;

    let q;
    if (mode === 'following' && userData.following?.length > 0) {
      q = query(
        collection(db, 'posts'),
        where('visibility', '==', 'social'),
        where('authorUid', 'in', userData.following),
        orderBy('timestamp', 'desc'),
        limit(50)
      );
    } else {
      // Discover mode or no following
      q = query(
        collection(db, 'posts'),
        where('visibility', '==', 'social'),
        orderBy('timestamp', 'desc'),
        limit(50)
      );
      if (mode === 'following' && userData.following?.length === 0) {
        setMode('discover');
      }
    }

    const unsubscribe = onSnapshot(q, (snap) => {
      const fetchedPosts = snap.docs.map(d => ({ id: d.id, ...d.data() } as Post));
      setPosts(fetchedPosts);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching social posts:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, userData, mode]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-32">
      {/* Header */}
      <div className="bg-neutral-900 text-white p-8 pt-12 rounded-b-[40px] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">Social Network</p>
              <h1 className="text-4xl font-bold tracking-tight mb-8">Feed</h1>
            </div>
            <button 
              onClick={() => setIsSearchOpen(true)}
              className="p-3 bg-white/10 rounded-2xl hover:bg-white/20 transition-colors"
            >
              <Search size={24} />
            </button>
          </div>
          
          <div className="flex bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/10">
            <button 
              onClick={() => setMode('following')}
              className={cn(
                "flex-1 py-3 rounded-xl text-xs font-bold transition-all",
                mode === 'following' ? "bg-white text-neutral-900 shadow-lg" : "text-white/60 hover:text-white"
              )}
            >
              Following
            </button>
            <button 
              onClick={() => setMode('discover')}
              className={cn(
                "flex-1 py-3 rounded-xl text-xs font-bold transition-all",
                mode === 'discover' ? "bg-white text-neutral-900 shadow-lg" : "text-white/60 hover:text-white"
              )}
            >
              Discover
            </button>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="px-6 mt-8 space-y-6">
        {loading ? (
          <div className="flex justify-center p-12">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full" />
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-[40px] p-12 text-center border border-neutral-100 shadow-sm">
            <div className="w-20 h-20 bg-neutral-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <MessageSquare className="text-neutral-200" size={40} />
            </div>
            <h3 className="text-xl font-bold tracking-tight mb-2">No posts yet</h3>
            <p className="text-neutral-500 text-sm mb-8">
              {mode === 'following' 
                ? "팔로우한 선수의 소식을 여기서 확인하세요." 
                : "첫 번째 게시물을 남겨보세요!"}
            </p>
            {mode === 'following' && (
              <button 
                onClick={() => setMode('discover')}
                className="bg-neutral-900 text-white font-bold px-8 py-4 rounded-2xl text-sm shadow-xl hover:scale-105 transition-transform"
              >
                Explore Discover Feed
              </button>
            )}
          </div>
        ) : (
          posts.map(post => (
            <PostCard 
              key={post.id} 
              post={post} 
              onProfileClick={(uid) => setSelectedProfileId(uid)}
            />
          ))
        )}
      </div>

      {selectedProfileId && <ProfileModal uid={selectedProfileId} onClose={() => setSelectedProfileId(null)} />}
      {isSearchOpen && (
        <UserSearchModal 
          onClose={() => setIsSearchOpen(false)} 
          onSelectUser={(uid) => {
            setSelectedProfileId(uid);
            setIsSearchOpen(false);
          }} 
        />
      )}
    </div>
  );
};


const FinishRunVerification = ({ 
  runData, 
  onComplete, 
  onCancel 
}: { 
  runData: { distance: number; duration: number; pace: string; type: 'Indoor' | 'Outdoor' };
  onComplete: (imageUrl: string) => void;
  onCancel: () => void;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const handleCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFinish = () => {
    if (photo) {
      onComplete(photo);
    } else {
      toast.error("인증 사진을 촬영해주세요!");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[200] flex flex-col p-6 overflow-y-auto">
      <div className="flex-1 flex flex-col items-center justify-center space-y-8 min-h-full py-12">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold text-white tracking-tight">러닝 완료!</h2>
          <p className="text-white/60 font-medium">달성 인증샷을 남겨주세요.</p>
        </div>

        <div className="w-full max-w-sm aspect-[3/4] bg-neutral-900 rounded-[40px] overflow-hidden border-4 border-white/10 relative group shadow-2xl">
          {photo ? (
            <img src={photo} alt="Verification" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
              <Camera size={64} className="text-white/20" />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-white text-neutral-900 px-8 py-4 rounded-2xl font-bold hover:scale-105 transition-transform shadow-xl"
              >
                Open Camera
              </button>
            </div>
          )}
          {photo && (
            <button 
              onClick={() => setPhoto(null)}
              className="absolute top-4 right-4 p-3 bg-black/60 rounded-full text-white backdrop-blur-md hover:bg-black/80 transition-colors"
            >
              <RotateCcw size={20} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 w-full max-w-sm">
          <div className="bg-white/10 p-4 rounded-2xl text-center backdrop-blur-sm border border-white/5">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Distance</p>
            <p className="text-lg font-bold text-white">{runData.distance.toFixed(2)}km</p>
          </div>
          <div className="bg-white/10 p-4 rounded-2xl text-center backdrop-blur-sm border border-white/5">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Time</p>
            <p className="text-lg font-bold text-white">{runData.duration}m</p>
          </div>
          <div className="bg-white/10 p-4 rounded-2xl text-center backdrop-blur-sm border border-white/5">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Pace</p>
            <p className="text-lg font-bold text-white">{runData.pace}</p>
          </div>
        </div>

        <input 
          type="file" 
          accept="image/*" 
          capture="environment" 
          ref={fileInputRef} 
          onChange={handleCapture} 
          className="hidden" 
        />

        <div className="flex gap-4 w-full max-w-sm pt-4">
          <button 
            onClick={onCancel}
            className="flex-1 py-5 bg-white/10 rounded-[24px] text-white font-bold hover:bg-white/20 transition-colors border border-white/10"
          >
            취소
          </button>
          <button 
            onClick={handleFinish}
            disabled={!photo}
            className="flex-[2] py-5 bg-blue-500 rounded-[24px] text-white font-bold shadow-2xl shadow-blue-500/40 disabled:opacity-50 disabled:grayscale transition-all active:scale-95"
          >
            완료 및 게시
          </button>
        </div>
      </div>
    </div>
  );
};

const IndoorRunScreen = () => {
  const { user, userData } = useAuth();
  const [showQR, setShowQR] = useState(false);

  const generateQR = () => {
    setShowQR(true);
  };

  const qrPayload = user?.uid || "";

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* 2D Stickman Placeholder */}
      <div className="relative flex flex-col items-center justify-center z-10 w-full mb-20">
        <motion.div 
          animate={{
            y: [0, -20, 0],
            rotate: [-5, 5, -5],
          }}
          transition={{
            repeat: Infinity,
            duration: 0.5,
            ease: "easeInOut"
          }}
          className="text-orange-500"
        >
          {/* Simple Stickman SVG */}
          <svg width="200" height="200" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
            {/* Head */}
            <circle cx="50" cy="20" r="12" />
            {/* Body */}
            <line x1="50" y1="32" x2="50" y2="60" />
            {/* Arms */}
            <motion.line 
              x1="50" y1="40" x2="20" y2="50" 
              animate={{ x2: [20, 80, 20], y2: [50, 40, 50] }} 
              transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }} 
            />
            <motion.line 
              x1="50" y1="40" x2="80" y2="50" 
              animate={{ x2: [80, 20, 80], y2: [50, 40, 50] }} 
              transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }} 
            />
            {/* Legs */}
            <motion.line 
              x1="50" y1="60" x2="30" y2="90" 
              animate={{ x2: [30, 70, 30], y2: [90, 80, 90] }} 
              transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }} 
            />
            <motion.line 
              x1="50" y1="60" x2="70" y2="90" 
              animate={{ x2: [70, 30, 70], y2: [90, 80, 90] }} 
              transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }} 
            />
          </svg>
        </motion.div>
        
        <div className="mt-8 text-center space-y-2">
          <h2 className="text-3xl font-black tracking-tighter text-white">Indoor Run</h2>
          <p className="text-neutral-400 font-medium">연동 대기중...</p>
        </div>
      </div>

      {/* Floating Action Button */}
      <div className="absolute bottom-28 left-0 right-0 px-6 flex justify-center z-10">
        <button 
          onClick={generateQR}
          className="bg-[#ff6600] text-white px-10 py-5 rounded-[32px] shadow-[0_0_40px_rgba(255,102,0,0.4)] flex items-center gap-3 hover:scale-[1.02] transition-all active:scale-[0.98]"
        >
          <QrCode size={24} />
          <span className="font-black tracking-tight text-lg">Generate QR</span>
        </button>
      </div>

      {/* QR Modal */}
      <AnimatePresence>
        {showQR && (
          <div className="fixed inset-0 bg-white z-[60] flex flex-col items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-md flex flex-col items-center relative"
            >
              <button 
                onClick={() => setShowQR(false)} 
                className="absolute -top-16 right-0 w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 transition-colors"
              >
                <X size={24} />
              </button>
              
              <div className="w-full aspect-square max-w-[90vw] bg-white rounded-3xl p-4 flex items-center justify-center mb-8">
                <QRCodeSVG value={qrPayload} size={1024} level="L" includeMargin={true} className="w-full h-full" />
              </div>
              
              <h3 className="text-3xl font-black tracking-tighter text-neutral-900">{userData?.nickname || "Gym Profile QR"}</h3>
              <p className="text-lg text-neutral-500 mt-2 text-center font-medium">머신의 스캐너에 QR코드를 인식시켜주세요.</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

function MapUpdater({ center, isRunning }: { center: [number, number] | null, isRunning?: boolean }) {
  const map = useMap();
  
  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 200);
    const t2 = setTimeout(() => map.invalidateSize(), 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    if (center) {
      map.invalidateSize();
      if (isRunning) {
        map.setView(center, 18, { animate: false });
      } else {
        map.setView(center, map.getZoom(), { animate: false });
      }
    }
  }, [center, map, isRunning]);
  return null;
}

const OutdoorRunScreen = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [route, setRoute] = useState<{ lat: number; lng: number }[]>([]);
  const [stats, setStats] = useState<{ distance: number; avgSpeed: string; duration: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pastRuns, setPastRuns] = useState<any[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [currentPosition, setCurrentPosition] = useState<[number, number] | null>(null);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showFinishVerification, setShowFinishVerification] = useState(false);
  
  // Real-time stats state
  const [currentPaceStr, setCurrentPaceStr] = useState("0'00\"");
  const [avgPaceStr, setAvgPaceStr] = useState("0'00\"");
  
  const watchId = useRef<number | null>(null);
  const isFinishingRef = useRef(false);
  const timerRef = useRef<any>(null);
  const lastValidPosRef = useRef<{lat: number, lng: number, timestamp: number} | null>(null);
  const isAutoPausedRef = useRef(false);
  const zeroSpeedStartTimeRef = useRef<number | null>(null);
  const locationHistoryRef = useRef<{lat: number, lng: number, timestamp: number}[]>([]);
  const latestPaceRef = useRef("0'00\"");
  
  // Refs for pace calculation
  const lastIntervalDistanceRef = useRef(0);
  const lastMilestoneDistanceRef = useRef(0);
  const totalDistanceRef = useRef(0);
  const lastPaceUpdateElapsedTimeRef = useRef(0);

  useEffect(() => {
    const handleUnload = () => {
      if (isRunning && user && !isFinishingRef.current) {
        // Best effort cleanup on window close
        deleteDoc(doc(db, 'active_sessions', user.uid));
        updateDoc(doc(db, 'users', user.uid), { isRunning: false });
      }
    };
    window.addEventListener('beforeunload', handleUnload);

    const startSession = async () => {
      if (isRunning && user && !isFinishingRef.current) {
        try {
          if (isFinishingRef.current) return;
          
          const updates: any = { isRunning: true };
          // ONLY IF the user has allowed sharing, set activeRunStatus to 'solo'
          if (userData?.notificationsEnabled) {
            updates.activeRunStatus = 'solo';
            // Run Start Notification
            sendRunNotification(user, userData, userData.crewIds || [], 'start');
          }
          await updateDoc(doc(db, 'users', user.uid), updates);
        } catch (err) {
          console.error("Error starting outdoor session:", err);
        }
      }
    };

    startSession();

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      if (isRunning && user && !isFinishingRef.current) {
        // Final failsafe cleanup on unmount
        deleteDoc(doc(db, 'active_sessions', user.uid));
        updateDoc(doc(db, 'users', user.uid), { 
          isRunning: false,
          activeRunStatus: 'offline'
        }).catch(err => console.error("Cleanup error:", err));
      }
    };
  }, [isRunning, user]);

  useEffect(() => {
    if (isRunning && !isPaused && !countdown) {
      timerRef.current = setInterval(() => {
        if (isFinishingRef.current) {
          clearInterval(timerRef.current);
          return;
        }
        if (isAutoPausedRef.current) return;
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused, countdown]);

  useEffect(() => {
    if (elapsedTime > 0 && elapsedTime % 10 === 0 && !isPaused && !isFinishingRef.current && !countdown) {
      if (totalDistanceRef.current > 0) {
        const avgPace = (elapsedTime / 60) / totalDistanceRef.current;
        setAvgPaceStr(formatPace(avgPace));
      } else {
        setAvgPaceStr("0'00\"");
      }

      if (locationHistoryRef.current.length >= 2) {
        const oldest = locationHistoryRef.current[0];
        const newest = locationHistoryRef.current[locationHistoryRef.current.length - 1];
        const distKm = calculateDistance(oldest.lat, oldest.lng, newest.lat, newest.lng);
        const timeSec = (newest.timestamp - oldest.timestamp) / 1000;
        if (timeSec > 0 && distKm > 0) {
          const rollingSpeedMps = (distKm * 1000) / timeSec;
          if (rollingSpeedMps >= 0.5) {
            const paceStr = formatPace((1000 / rollingSpeedMps) / 60);
            setCurrentPaceStr(paceStr);
            latestPaceRef.current = paceStr;
          } else {
            setCurrentPaceStr("0'00\"");
            latestPaceRef.current = "0'00\"";
          }
        } else {
          setCurrentPaceStr("0'00\"");
          latestPaceRef.current = "0'00\"";
        }
      } else {
        setCurrentPaceStr("0'00\"");
        latestPaceRef.current = "0'00\"";
      }
    }
  }, [elapsedTime, isPaused, countdown]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'runs'),
      orderBy('timestamp', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setPastRuns(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoadingRuns(false);
    }, (error) => {
      console.error("Error fetching outdoor runs:", error);
      setLoadingRuns(false);
    });
    return () => unsubscribe();
  }, [user]);

  const formatPace = (paceDecimal: number) => {
    if (!isFinite(paceDecimal) || paceDecimal === 0 || paceDecimal > 60) return "0'00\"";
    const min = Math.floor(paceDecimal);
    const sec = Math.round((paceDecimal - min) * 60);
    return `${min}'${sec.toString().padStart(2, '0')}"`;
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const currentDistance = useMemo(() => {
    let dist = 0;
    for (let i = 1; i < route.length; i++) {
      dist += calculateDistance(route[i-1].lat, route[i-1].lng, route[i].lat, route[i].lng);
    }
    return dist;
  }, [route]);

  const currentPace = currentDistance > 0 ? (elapsedTime / 60) / currentDistance : 0;

  const startRun = () => {
    if (userData?.locationEnabled === false) {
      toast.error("위치 권한이 필요합니다.");
      return;
    }
    if (!("geolocation" in navigator)) {
      toast.error("위치 기능이 지원되지 않습니다");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const initialPos: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setCurrentPosition(initialPos);
        proceedWithStart();
      },
      (err) => {
        alert("러닝을 기록하려면 위치 권한이 필요합니다. 브라우저 설정에서 위치 권한을 허용해주세요.");
        console.error(err);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  useEffect(() => {
    if (countdown === null) return;
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          startTracking();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownInterval);
  }, [countdown]);

  const proceedWithStart = () => {
    setIsMapOpen(true);
    setCountdown(3);
    setRoute([]);
    setStats(null);
    setElapsedTime(0);
    setIsPaused(false);
    totalDistanceRef.current = 0;
    lastIntervalDistanceRef.current = 0;
    lastMilestoneDistanceRef.current = 0;
    setCurrentPaceStr("0'00\"");
    setAvgPaceStr("0'00\"");
  };

  const startTracking = () => {
    setIsRunning(true);
    setStartTime(Date.now());
    setElapsedTime(1); // Start from 00:01 as requested
    zeroSpeedStartTimeRef.current = null;

    if ("geolocation" in navigator) {
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          if (isFinishingRef.current) return;
          if (position.coords.accuracy > 40) return; // Loosened GPS Accuracy Filter to prevent jumps and dropouts

          const { latitude, longitude } = position.coords;
          const currentTimestamp = position.timestamp;
          
          let speed = position.coords.speed;
          if (speed === null) {
            if (lastValidPosRef.current) {
              const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
              const timeStr = (currentTimestamp - lastValidPosRef.current.timestamp) / 1000;
              speed = timeStr > 0 ? dist / timeStr : 0;
            } else {
              speed = 0;
            }
          }

          const newPos: [number, number] = [latitude, longitude];
          setCurrentPosition(newPos);

          // Update lastLocation in users collection for real-time map
          if (user) {
            updateDoc(doc(db, 'users', user.uid), {
              lastLocation: [latitude, longitude],
              currentPace: latestPaceRef.current
            }).catch(() => {});
          }
          
          if (isPaused) {
            isAutoPausedRef.current = true;
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setCurrentPaceStr("0'00\"");
            latestPaceRef.current = "0'00\"";
            return;
          }

          if (speed !== null && speed < 0.5) {
            if (!zeroSpeedStartTimeRef.current) {
              zeroSpeedStartTimeRef.current = Date.now();
            } else if (Date.now() - zeroSpeedStartTimeRef.current >= 2000) {
              isAutoPausedRef.current = true;
              lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
              setCurrentPaceStr("0'00\"");
              latestPaceRef.current = "0'00\"";
              return;
            }
          } else {
            zeroSpeedStartTimeRef.current = null;
            isAutoPausedRef.current = false;
          }

          if (!lastValidPosRef.current) {
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setRoute(prev => [...prev, { lat: latitude, lng: longitude }]);
            return;
          }

          const lastPos = lastValidPosRef.current;
          const timeElapsedSec = (currentTimestamp - lastPos.timestamp) / 1000;

          // Time-Throttled Accumulation (Smoothing)
          if (timeElapsedSec >= 3) {
            const dKm = calculateDistance(lastPos.lat, lastPos.lng, latitude, longitude);
            const dMeters = dKm * 1000;
            const velocity = dMeters / timeElapsedSec;

            // Time & Speed Outlier Rejection (The "Usain Bolt" Filter)
            if (velocity <= 8 && velocity >= 0.3) {
              totalDistanceRef.current += dKm;
              lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
              setRoute(prev => [...prev, { lat: latitude, lng: longitude }]);
            }
          }

          // Rolling Average Pace Calculation
          locationHistoryRef.current.push({ lat: latitude, lng: longitude, timestamp: currentTimestamp });
          locationHistoryRef.current = locationHistoryRef.current.filter(
            p => currentTimestamp - p.timestamp <= 10000 // 10-second rolling window
          );
        },
        (error) => {
          console.error(error);
          toast.error("GPS 오류: " + error.message);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
      );
    }
  };

  const stopRun = async () => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    
    if (user) {
      // Strict Cleanup: Turn off the light when stopping
      await updateDoc(doc(db, 'users', user.uid), { 
        isRunning: false,
        activeRunStatus: 'offline' 
      });
      // Run Finish Notification
      if (userData?.notificationsEnabled) {
        sendRunNotification(user, userData, userData.crewIds || [], 'finish');
      }
    }

    navigate('/run/summary', { 
      state: { 
        distance: totalDistanceRef.current, 
        time: elapsedTime, 
        avgPace: avgPaceStr,
        type: 'outdoor'
      } 
    });
  };

  const saveRun = async (imageUrl?: string) => {
    if (!user || !stats || !userData) return;

    // 1. KILL TRACKERS & LOCK WRITES IMMEDIATELY
    isFinishingRef.current = true;
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);

    setSaving(true);
    try {
      // 2. Server-First: Wait for DB cleanup before resetting local state
      await deleteDoc(doc(db, 'active_sessions', user.uid));
      await updateDoc(doc(db, 'users', user.uid), { isRunning: false });
      console.log("Status cleaned up in DB (Outdoor Run Finish - Confirmed)");

      let finalImageUrl = imageUrl || null;
      if (finalImageUrl && finalImageUrl.startsWith('data:image') && storage) {
        try {
          const storageRef = ref(storage, `runs/${user.uid}_${Date.now()}.png`);
          await uploadString(storageRef, finalImageUrl, 'data_url');
          finalImageUrl = await getDownloadURL(storageRef);
        } catch (e) {
          console.error("Storage upload error:", e);
          finalImageUrl = null;
        }
      }

      const batch = writeBatch(db);
      
      const newRunRef = doc(collection(db, 'users', user.uid, 'runs'));
      batch.set(newRunRef, {
        userId: user.uid,
        routeCoordinates: route,
        distance: stats.distance,
        avgPace: stats.avgSpeed,
        duration: stats.duration,
        type: 'Outdoor',
        mapName: "City Route",
        imageUrl: finalImageUrl,
        timestamp: serverTimestamp()
      });

      batch.update(doc(db, 'users', user.uid), {
        total_outdoor_dist: increment(stats.distance)
      });

      // Create Post in Crew Feed
      if (userData.crewIds && userData.crewIds.length > 0) {
        const postRef = doc(collection(db, 'posts'));
        batch.set(postRef, {
          visibility: 'crew',
          crewId: userData.crewIds[0],
          authorUid: user.uid,
          authorNickname: userData.nickname,
          content: "런닝 완료! 🏃‍♂️💨",
          imageUrl: finalImageUrl,
          runData: {
            distance: stats.distance,
            duration: stats.duration,
            avgPace: stats.avgSpeed,
            type: 'Outdoor'
          },
          likesCount: 0,
          likedByUids: [],
          comments: [],
          timestamp: serverTimestamp()
        });
      }

      await batch.commit();

      // 3. Global State Reset ONLY after ALL DB operations are 100% finished
      setIsRunning(false);
      setStats(null);
      setIsMapOpen(false);
      setShowFinishVerification(false);
      toast.success("야외 러닝 기록이 저장 및 공유되었습니다!");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'runs_outdoor');
    } finally {
      setSaving(false);
    }
  };

  const shareToCrew = async () => {
    if (!userData?.crewIds || userData.crewIds.length === 0 || !stats) return;
    try {
      await addDoc(collection(db, 'posts'), {
        crewId: userData.crewIds[0],
        authorUid: userData.uid,
        authorNickname: userData.nickname,
        content: `Just finished an outdoor run!`,
        runData: {
          distance: stats.distance,
          type: 'Outdoor'
        },
        likesCount: 0,
        comments: [],
        timestamp: serverTimestamp()
      });
      toast.success('크루 피드에 공유되었습니다!');
      setStats(null);
      setIsMapOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-32">
      {/* Header Section */}
      <div className="bg-neutral-900 text-white p-8 pt-12 rounded-b-[40px] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="relative z-10">
          <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-2">OUTDOOR PERFORMANCE</p>
          <h1 className="text-4xl font-bold tracking-tight mb-6">Match History</h1>
          
          <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/10">
            <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1">TOTAL OUTDOOR DISTANCE</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold tracking-tighter">{(userData?.total_outdoor_dist || 0).toFixed(1)}</span>
              <span className="text-xl font-bold text-white/40 uppercase tracking-widest">KM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Match History List */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold tracking-tight text-neutral-900">Recent Activity</h2>
          <div className="h-px flex-1 bg-neutral-200 mx-4" />
          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{pastRuns.length} RUNS</p>
        </div>

        {loadingRuns ? (
          <div className="flex justify-center p-12">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-neutral-900 border-t-transparent rounded-full" />
          </div>
        ) : pastRuns.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-neutral-100 text-center">
            <div className="w-16 h-16 bg-neutral-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <History className="text-neutral-300" size={32} />
            </div>
            <p className="text-neutral-500 font-medium">아직 실외 러닝 기록이 없습니다.</p>
            <p className="text-xs text-neutral-400 mt-1">재생 버튼을 눌러 첫 러닝을 시작해 보세요.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pastRuns.map((run) => (
              <motion.div 
                key={run.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-sm flex items-center gap-4 relative overflow-hidden group"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-green-500" />
                <div className="w-14 h-14 bg-neutral-50 rounded-2xl flex items-center justify-center text-neutral-900 group-hover:bg-green-50 transition-colors">
                  <Globe size={24} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-bold text-neutral-900">{run.mapName || "City Route"}</p>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                      {run.timestamp?.toDate ? run.timestamp.toDate().toLocaleDateString() : 'Recent'}
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Distance</p>
                      <p className="text-sm font-bold">{run.distance.toFixed(2)}km</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Time</p>
                      <p className="text-sm font-bold">{run.duration || 0}m</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Pace</p>
                      <p className="text-sm font-bold">{run.avgSpeed || "0'00\""}/km</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Play Button */}
      <div className="fixed bottom-28 left-0 right-0 flex justify-center z-40">
        <button 
          onClick={startRun}
          className="bg-neutral-900 text-white w-20 h-20 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform border-4 border-white"
        >
          <Play size={32} fill="currentColor" />
        </button>
      </div>

      {/* Full Screen Map Overlay */}
      <AnimatePresence>
        {isMapOpen && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            className="fixed inset-0 z-[100] bg-neutral-900 flex flex-col"
          >
            <div className="flex-1 relative">
              <MapContainer 
                center={currentPosition || [37.5665, 126.9780]} 
                zoom={18} 
                className="w-full h-full absolute inset-0 z-0"
                zoomControl={false}
              >
                <TileLayer 
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                  subdomains="abcd"
                  maxZoom={20}
                />
                {route.length > 0 && <Polyline positions={route.map(p => [p.lat, p.lng])} color="#00ff00" weight={5} />}
                {currentPosition && (
                  <Marker 
                    position={currentPosition} 
                    icon={L.divIcon({
                      className: 'custom-marker',
                      html: `
                               <div class="flex flex-col items-center drop-shadow-md">
                                 <div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">
                                   <span class="col-start-1 row-start-1 text-[12px] font-bold text-white whitespace-nowrap ${currentPaceStr && currentPaceStr !== "0'00\"" ? 'animate-pop-1' : ''}">${userData?.nickname || 'Me'}</span>
                                   ${currentPaceStr && currentPaceStr !== "0'00\"" ? `<span class="col-start-1 row-start-1 text-[12px] font-extrabold text-white whitespace-nowrap animate-pop-2">${currentPaceStr}/km</span>` : ''}
                                 </div>
                               </div>`,
                      iconSize: [80, 40],
                      iconAnchor: [40, 40]
                    })}
                  />
                )}
                <MapUpdater center={currentPosition} isRunning={isRunning} />
              </MapContainer>

              {/* Countdown Overlay */}
              <AnimatePresence>
                {countdown !== null && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[500] flex items-center justify-center"
                  >
                    <motion.span
                      key={countdown}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-9xl text-white font-bold"
                    >
                      {countdown}
                    </motion.span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Top Left: Session Info */}
              <div className="absolute top-10 left-8 z-20 pointer-events-none">
                <div className="text-white font-bold tracking-tight" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
                  <p className="text-xs uppercase tracking-[0.2em]">Solo Run</p>
                  <p className="text-[8px] text-white/60 uppercase tracking-[0.1em]">Private Session</p>
                </div>
              </div>

              {/* Top Right: Close Button */}
              <div className="absolute top-10 right-8 z-20">
                <button 
                  onClick={() => setIsMapOpen(false)}
                  className="text-white/40 hover:text-white transition-colors font-bold text-2xl"
                >
                  X
                </button>
              </div>

              {/* TIMER - Top Center */}
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
                <span className="text-white font-extrabold text-5xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wider">
                  {formatTimer(elapsedTime)}
                </span>
              </div>

              {/* STATS - Below Timer, Left Aligned, Smaller Font for Mobile */}
              <div className="absolute top-24 left-4 flex flex-col gap-2 z-50 pointer-events-none">
                <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
                  DISTANCE {totalDistanceRef.current.toFixed(2)} km
                </span>
                <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
                  CURRENT PACE {currentPaceStr} /km
                </span>
                <span className="text-white font-extrabold text-lg md:text-xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] tracking-wide">
                  AVG PACE {avgPaceStr} /km
                </span>
              </div>

              {/* Bottom Controls */}
              {!stats && (
                <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center gap-12">
                  {/* Pause/Resume Button */}
                  <button 
                    onClick={() => setIsPaused(!isPaused)}
                    className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
                  >
                    {isPaused ? (
                      <Play size={64} fill="currentColor" stroke="none" />
                    ) : (
                      <Pause size={64} fill="currentColor" stroke="none" />
                    )}
                  </button>

                  {/* Stop Button */}
                  {isPaused && (
                    <button 
                      onClick={stopRun}
                      className="text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.9)] hover:scale-110 transition-transform"
                    >
                      <Square size={56} fill="currentColor" stroke="none" />
                    </button>
                  )}
                </div>
              )}

              {/* Stats Summary Modal (Restyled to be minimalist) */}
              {stats && (
                <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center p-8 pointer-events-auto">
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full max-w-md space-y-8 text-center"
                  >
                    <div className="space-y-2">
                      <p className="text-white/60 font-bold uppercase tracking-widest text-xs">Run Summary</p>
                      <h2 className="text-4xl font-black text-white italic tracking-tighter">Great Work!</h2>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                      <div className="text-center">
                        <p className="text-white/40 font-bold uppercase tracking-widest text-[10px]">Distance</p>
                        <p className="text-3xl font-black text-white italic">{stats.distance} km</p>
                      </div>
                      <div className="text-center">
                        <p className="text-white/40 font-bold uppercase tracking-widest text-[10px]">Avg Pace</p>
                        <p className="text-3xl font-black text-white italic">{stats.avgSpeed}/km</p>
                      </div>
                    </div>

                    <div className="space-y-4 pt-8">
                      <button 
                        onClick={() => setShowFinishVerification(true)}
                        disabled={saving}
                        className="w-full bg-white text-black font-black py-5 rounded-2xl flex items-center justify-center gap-2 text-lg uppercase tracking-tight shadow-xl"
                      >
                        {saving ? "Saving..." : "Finish & Save"}
                      </button>
                      <button 
                        onClick={() => setStats(null)}
                        className="w-full bg-white/10 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 border border-white/10"
                      >
                        Discard
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showFinishVerification && stats && (
        <FinishRunVerification 
          runData={{
            distance: stats.distance,
            duration: stats.duration,
            pace: stats.avgSpeed,
            type: 'Outdoor'
          }}
          onComplete={(imageUrl) => saveRun(imageUrl)}
          onCancel={() => setShowFinishVerification(false)}
        />
      )}
    </div>
  );
};

// --- Main App Logic ---

const PostEditorModal = ({ onClose }: { onClose: () => void }) => {
  const { user, userData } = useAuth();
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'social' | 'crew'>('social');
  const [loading, setLoading] = useState(false);

  const handlePost = async () => {
    if (!user || !userData || !content || loading) return;
    setLoading(true);
    try {
      const postData: any = {
        visibility,
        authorUid: user.uid,
        authorNickname: userData.nickname,
        content,
        likesCount: 0,
        likedByUids: [],
        comments: [],
        timestamp: serverTimestamp()
      };

      if (visibility === 'crew') {
        if (!userData.crewIds || userData.crewIds.length === 0) {
          toast.error("크루에 가입해야 게시글을 작성할 수 있습니다.");
          setLoading(false);
          return;
        }
        postData.crewId = userData.crewIds[0];
      }

      await addDoc(collection(db, 'posts'), postData);
      toast.success(`${visibility}에 공유되었습니다!`);
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-white z-[150] flex flex-col">
      <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-white sticky top-0">
        <button onClick={onClose} className="flex items-center gap-2 text-neutral-500 font-bold text-sm">
          <ChevronLeft size={20} /> 취소
        </button>
        <h2 className="text-xl font-bold tracking-tight">게시글 작성</h2>
        <button 
          onClick={handlePost}
          disabled={loading || !content}
          className="bg-neutral-900 text-white px-6 py-2 rounded-xl font-bold text-sm disabled:opacity-50"
        >
          {loading ? "작성 중..." : "게시"}
        </button>
      </div>

      <div className="flex-1 p-6 space-y-8 overflow-y-auto">
        <div className="space-y-4">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Audience</label>
          <div className="flex bg-neutral-100 p-1 rounded-2xl">
            <button 
              onClick={() => setVisibility('social')}
              className={cn(
                "flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2",
                visibility === 'social' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500"
              )}
            >
              <Globe size={16} /> 🌍 Share to Social
            </button>
            <button 
              onClick={() => setVisibility('crew')}
              disabled={!userData?.crewIds || userData.crewIds.length === 0}
              className={cn(
                "flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-30",
                visibility === 'crew' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500"
              )}
            >
              <Users size={16} /> 🤝 Share to Crew
            </button>
          </div>
          {(!userData?.crewIds || userData.crewIds.length === 0) && visibility === 'crew' && (
            <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest">Join a crew to share with them!</p>
          )}
        </div>

        <div className="space-y-4">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Content</label>
          <textarea 
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="무슨 생각을 하고 계신가요?"
            className="w-full h-64 bg-transparent text-2xl font-medium focus:outline-none resize-none placeholder:text-neutral-200"
          />
        </div>
      </div>
    </div>
  );
};

const PlaceholderScreen = ({ title }: { title: string }) => (
  <div className="min-h-screen flex items-center justify-center bg-neutral-50">
    <div className="text-center">
      <div className="w-20 h-20 bg-neutral-200 rounded-3xl flex items-center justify-center mx-auto mb-4">
        <Activity size={40} className="text-neutral-400" />
      </div>
      <h2 className="text-2xl font-bold text-neutral-900">{title}</h2>
      <p className="text-neutral-500 mt-2">This feature is coming soon.</p>
    </div>
  </div>
);

const NotificationToast = () => {
  const { user, userData } = useAuth();
  const [notification, setNotification] = useState<any>(null);

  useEffect(() => {
    if (!user || !userData?.crewIds || userData.crewIds.length === 0) return;

    const q = query(
      collection(db, 'notifications'),
      where('crewId', 'in', userData.crewIds),
      orderBy('timestamp', 'desc'),
      limit(1)
    );

    const unsub = onSnapshot(q, (snap) => {
      if (snap.empty) return;
      const data = snap.docs[0].data();
      
      // Don't show if it's from the current user
      if (data.senderId === user.uid) return;

      // Check selective sharing
      if (data.visibleToUids && !data.visibleToUids.includes(user.uid)) return;
      
      // Only show if it's recent (e.g. within last 10 seconds)
      const now = Date.now();
      const ts = data.timestamp?.toMillis() || now;
      if (now - ts > 10000) return;

      setNotification(data);
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    });

    return () => unsub();
  }, [user, userData]);

  if (!notification) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -100, opacity: 0 }}
        className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000] w-[90%] max-w-sm"
      >
        <div className="bg-neutral-900/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white">
            <Activity size={20} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Crew Activity</p>
            <p className="text-sm font-medium text-white">{notification.message}</p>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

const AppContent = () => {
  const { user, userData, loading, isAuthReady } = useAuth();
  const [isPostEditorOpen, setIsPostEditorOpen] = useState(false);
  
  const hasKorean = (str: string) => /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/.test(str);

  const location = useLocation();
  const isImmersive = location.pathname.startsWith('/crew/') && location.pathname !== '/crew' || 
                      location.pathname.startsWith('/personal/run') ||
                      location.pathname.startsWith('/lobby/');

  if (!isAuthReady || loading) return <LoadingScreen />;
  if (!user) return <LoginScreen />;
  if (!userData || !userData.nickname || hasKorean(userData.nickname)) return <OnboardingScreen />;

  return (
    <div className="min-h-screen bg-neutral-900 text-white font-sans selection:bg-white selection:text-neutral-900 pb-24">
      <NotificationToast />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/crew/*" element={<CrewListScreen />} />
        <Route path="/personal/*" element={<PersonalRunScreen />} />
        <Route path="/character" element={<CharacterScreen />} />
        <Route path="/lobby/list" element={<CrewRunLobbyScreen />} />
        <Route path="/lobby/:roomId" element={<LobbyRoomScreen />} />
        <Route path="/run/group/:sessionId" element={<ActiveGroupMapScreen />} />
        <Route path="/run/solo" element={<ActiveSoloRunScreen />} />
        <Route path="/run/indoor" element={<IndoorRunScreen />} />
        <Route path="/run/summary" element={<RunSummaryScreen />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

      {!isImmersive && <BottomNav />}
      {!isImmersive && (
        <div className="fixed bottom-28 right-6 flex flex-col gap-4 z-[100]">
        </div>
      )}

      {isPostEditorOpen && <PostEditorModal onClose={() => setIsPostEditorOpen(false)} />}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const loginAsTestUser = () => {
    const mockUser = {
      uid: 'test_user_777',
      email: 'test@run.com',
      displayName: 'Test User',
    } as any;
    setUser(mockUser);
    setIsAuthReady(true);
  };

  const handleLogout = async () => {
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), { 
        isRunning: false,
        activeRunStatus: 'offline' 
      }).catch(() => {});
    }
    await logout();
    setUser(null);
    setUserData(null);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      }
      setIsAuthReady(true);
      if (!firebaseUser && user?.uid !== 'test_user_777') {
        setUserData(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const userRef = doc(db, 'users', user.uid);
    
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setUserData(doc.data() as UserData);
      } else {
        setUserData(null);
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, userData, loading, isAuthReady, loginAsTestUser, logout: handleLogout }}>
      <Router>
        <Toaster position="top-center" richColors />
        <AppContent />
      </Router>
    </AuthContext.Provider>
  );
}
