const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const oldModal = `{/* QR Modal */}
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
      </AnimatePresence>`;

const newModal = `{/* QR Modal */}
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
      </AnimatePresence>`;

const oldPayload = `  const qrPayload = JSON.stringify({
    uid: user?.uid,
    config: userData?.characterCustomization || {
      gender: '남성',
      hair: '짧은 머리',
      top: '티셔츠',
      bottom: '반바지',
      socks: '발목 양말',
      shoes: '운동화',
    }
  });`;

const newPayload = `  const qrPayload = user?.uid || "";`;

content = content.replace(oldModal, newModal);
content = content.replace(oldPayload, newPayload);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched QR');
