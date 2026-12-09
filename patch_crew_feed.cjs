const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldCrewFeedViewStr = `const CrewFeedView = ({ crewId }: { crewId: string }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      where('crewId', '==', crewId),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() } as Post)));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching crew feed:", error);
      setLoading(false);
    });

    return () => unsub();
  }, [crewId]);

  if (loading) return (
    <div className="flex justify-center p-12">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
    </div>
  );

  if (posts.length === 0) return (
    <div className="p-12 text-center py-20">
      <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center mx-auto mb-6 shadow-inner">
        <Camera className="text-white/20" size={40} />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">아직 등록된 러닝 기록이 없습니다.</h3>
      <p className="text-white/50 text-sm font-medium">런닝을 완료하고 첫 인증샷을 남겨보세요!</p>
    </div>
  );

  return (
    <div className="space-y-6 px-6">
      {posts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
};`;

const newCrewFeedViewStr = `interface O_CrewRunRecord {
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
    return \`\${m.toString().padStart(2, '0')}:\${s.toString().padStart(2, '0')}\`;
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
};`;

content = content.replace(oldCrewFeedViewStr, newCrewFeedViewStr);

const oldCall = `<CrewFeedView crewId={crew.id} />`;
const newCall = `<CrewFeedView crewId={crew.id} members={members} />`;
content = content.replace(oldCall, newCall);

fs.writeFileSync('src/App.tsx', content);
console.log("Feed view patched");
