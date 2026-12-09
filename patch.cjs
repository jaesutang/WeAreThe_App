const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const s1 = `  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);`;
const r1 = `  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);`;

const s2 = `      <button 
        onClick={() => {
          if (mapInstance && mapCenter) mapInstance.setView(mapCenter, 18);
        }}
        className="absolute bottom-32 right-6 z-[10] p-4 bg-blue-500 text-white rounded-full shadow-2xl hover:bg-blue-600 transition-all active:scale-95"
      >
        <MapIcon size={24} />
      </button>`;

const r2 = `      <button 
        onClick={() => {
          if (mapInstance && mapCenter) mapInstance.setView(mapCenter, 18);
        }}
        className="absolute bottom-32 right-6 z-[10] p-4 bg-blue-500 text-white rounded-full shadow-2xl hover:bg-blue-600 transition-all active:scale-95"
      >
        <MapIcon size={24} />
      </button>
      <button 
        onClick={() => window.dispatchEvent(new CustomEvent('open-crew-records'))}
        className="absolute bottom-52 right-6 z-[10] p-4 bg-orange-500 text-white rounded-full shadow-2xl hover:bg-orange-600 transition-all active:scale-95 pointer-events-auto"
      >
        <History size={24} />
      </button>`;

content = content.replace(s1, r1);
content = content.replace(s2, r2);

const s3 = `      {selectedMemberUid && (
        <div className="pointer-events-auto">
          <ProfileModal 
            uid={selectedMemberUid} 
            onClose={() => setSelectedMemberUid(null)} 
            crewContext={crew}
          />
        </div>
      )}
    </div>
  );
};`;

const r3 = `      {selectedMemberUid && (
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
              <CrewFeedView crewId={crew.id} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};`;

content = content.replace(s3, r3);

const s4 = `  const [memberToKick, setMemberToKick] = useState<UserData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const isLeader = user?.uid === crew.leaderUid;`;

const r4 = `  const [memberToKick, setMemberToKick] = useState<UserData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const isLeader = user?.uid === crew.leaderUid;

  useEffect(() => {
    const handleOpenRecords = () => setShowRecords(true);
    window.addEventListener('open-crew-records', handleOpenRecords);
    return () => window.removeEventListener('open-crew-records', handleOpenRecords);
  }, []);`;

content = content.replace(s4, r4);

fs.writeFileSync('src/App.tsx', content);
console.log("Patched!");
