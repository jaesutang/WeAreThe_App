const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const lines = content.split('\n');
const start = lines.findIndex(l => l.startsWith('const IndoorRunScreen = () => {'));

let end = -1;
let openBrackets = 0;
for (let i = start; i < lines.length; i++) {
  if (lines[i].includes('{')) openBrackets += (lines[i].match(/\{/g) || []).length;
  if (lines[i].includes('}')) openBrackets -= (lines[i].match(/\}/g) || []).length;
  if (openBrackets === 0 && lines[i].includes('}')) {
    end = i;
    break;
  }
}

if (start !== -1 && end !== -1) {
  const newScreen = `const IndoorRunScreen = () => {
  const { user, userData } = useAuth();
  const [showQR, setShowQR] = useState(false);

  const generateQR = () => {
    setShowQR(true);
  };

  const qrPayload = JSON.stringify({
    uid: user?.uid,
    config: userData?.characterCustomization || {
      gender: '남성',
      hair: '짧은 머리',
      top: '티셔츠',
      bottom: '반바지',
      socks: '발목 양말',
      shoes: '운동화',
    }
  });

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
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-neutral-900 p-10 rounded-[40px] shadow-2xl border border-white/10 flex flex-col items-center w-full max-w-sm relative"
            >
              <button 
                onClick={() => setShowQR(false)} 
                className="absolute top-6 right-6 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/20 transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="p-6 bg-white rounded-[32px] shadow-[0_0_40px_rgba(255,255,255,0.1)] mb-8 mt-4">
                <QRCodeSVG value={qrPayload} size={200} />
              </div>
              
              <h3 className="text-2xl font-black tracking-tighter text-white">Gym Profile QR</h3>
              <p className="text-sm text-neutral-400 mt-2 text-center font-medium">머신의 스캐너에 QR코드를 인식시켜주세요.</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};`;

  content = [...lines.slice(0, start), newScreen, ...lines.slice(end + 1)].join('\n');
  fs.writeFileSync('src/App.tsx', content);
  console.log('Replaced IndoorRunScreen');
} else {
  console.log('Not found');
}
