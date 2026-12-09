const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target1 = `<button 
          className="flex-1 bg-white/5 rounded-[40px] border border-white/5 flex flex-col items-center justify-center gap-6 group hover:bg-white/10 transition-all opacity-50 cursor-not-allowed"
        >
          <div className="w-24 h-24 bg-orange-500/20 text-orange-400 rounded-[32px] flex items-center justify-center">
            <Dumbbell size={48} />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-2">Indoor Run</h3>
            <p className="text-neutral-500 text-sm font-medium">출시 예정</p>
          </div>
        </button>`;

const replacement1 = `<button 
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
        </button>`;

content = content.replace(target1, replacement1);

const target2 = `  const qrPayload = JSON.stringify({
    uid: user?.uid,
    config: userData?.character_config
  });`;

const replacement2 = `  const qrPayload = JSON.stringify({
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

content = content.replace(target2, replacement2);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched');
