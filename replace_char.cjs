const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const lines = content.split('\n');

const startIndex = lines.findIndex(l => l.startsWith('const CharacterScreen = () => {'));
let endIndex = -1;
for (let i = startIndex; i < lines.length; i++) {
  if (lines[i].startsWith('const RunSummaryScreen = () => {')) {
    endIndex = i;
    break;
  }
}

if (startIndex !== -1 && endIndex !== -1) {
  const replacement = `const customParts = [
  { id: 'gender', label: '성별', options: ['남성', '여성', '기타'] },
  { id: 'hair', label: '헤어', options: ['짧은 머리', '긴 머리', '포니테일'] },
  { id: 'top', label: '상의', options: ['티셔츠', '후드티', '셔츠'] },
  { id: 'bottom', label: '하의', options: ['반바지', '청바지', '트레이닝 복'] },
  { id: 'socks', label: '양말', options: ['발목 양말', '긴 양말', '줄무늬 양말'] },
  { id: 'shoes', label: '신발', options: ['운동화', '구두', '샌들'] },
];

const CharacterScreen = () => {
  const { user, userData } = useAuth();
  const [saving, setSaving] = useState(false);
  const [customization, setCustomization] = useState<Record<string, string>>({
    gender: '남성',
    hair: '짧은 머리',
    top: '티셔츠',
    bottom: '반바지',
    socks: '발목 양말',
    shoes: '운동화',
  });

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
        characterCustomization: customization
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
          src="https://modelviewer.dev/shared-assets/models/Astronaut.glb"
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
                const isSelected = customization[part.id] === option;
                return (
                  <button
                    key={option}
                    onClick={() => handleSelectOption(part.id, option)}
                    className={cn(
                      "whitespace-nowrap px-6 py-3 rounded-2xl font-bold transition-all text-sm",
                      isSelected
                        ? "bg-[#ff6600] text-white shadow-[0_0_20px_rgba(255,102,0,0.3)]"
                        : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10"
                    )}
                  >
                    {option}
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
`;
  
  const newContent = [...lines.slice(0, startIndex), replacement, ...lines.slice(endIndex)].join('\n');
  fs.writeFileSync('src/App.tsx', newContent);
  console.log('Replaced successfully.');
} else {
  console.log('Could not find start/end bounds.');
}
