const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target1 = `const customParts = [
  { id: 'gender', label: '성별', options: ['남성', '여성', '기타'] },
  { id: 'hair', label: '헤어', options: ['짧은 머리', '긴 머리', '포니테일'] },
  { id: 'top', label: '상의', options: ['티셔츠', '후드티', '셔츠'] },
  { id: 'bottom', label: '하의', options: ['반바지', '청바지', '트레이닝 복'] },
  { id: 'socks', label: '양말', options: ['발목 양말', '긴 양말', '줄무늬 양말'] },
  { id: 'shoes', label: '신발', options: ['운동화', '구두', '샌들'] },
];`;

const replacement1 = `const customParts = [
  { id: 'gender', label: '성별', options: [{value: 'male', label: '남성'}, {value: 'female', label: '여성'}, {value: 'other', label: '기타'}] },
  { id: 'hair', label: '헤어', options: [{value: 'short', label: '짧은 머리'}, {value: 'long', label: '긴 머리'}, {value: 'ponytail', label: '포니테일'}] },
  { id: 'top', label: '상의', options: [{value: 'tshirt', label: '티셔츠'}, {value: 'hoodie', label: '후드티'}, {value: 'shirt', label: '셔츠'}] },
  { id: 'bottom', label: '하의', options: [{value: 'shorts', label: '반바지'}, {value: 'jeans', label: '청바지'}, {value: 'training', label: '트레이닝 복'}] },
  { id: 'socks', label: '양말', options: [{value: 'ankle', label: '발목 양말'}, {value: 'long', label: '긴 양말'}, {value: 'striped', label: '줄무늬 양말'}] },
  { id: 'shoes', label: '신발', options: [{value: 'sneakers', label: '운동화'}, {value: 'dress', label: '구두'}, {value: 'sandals', label: '샌들'}] },
];`;

const target2 = `  const [customization, setCustomization] = useState<Record<string, string>>(() => userData?.characterCustomization || {
    gender: '남성',
    hair: '짧은 머리',
    top: '티셔츠',
    bottom: '반바지',
    socks: '발목 양말',
    shoes: '운동화',
  });

  useEffect(() => {
    if (userData?.characterCustomization) {
      setCustomization(userData.characterCustomization);
    }
  }, [userData?.characterCustomization]);`;

const replacement2 = `  const [customization, setCustomization] = useState<Record<string, string>>(() => userData?.character_config || {
    gender: 'male',
    hair: 'short',
    top: 'tshirt',
    bottom: 'shorts',
    socks: 'ankle',
    shoes: 'sneakers',
  });

  useEffect(() => {
    if (userData?.character_config) {
      setCustomization(userData.character_config as Record<string, string>);
    }
  }, [userData?.character_config]);`;

const target3 = `      await updateDoc(doc(db, 'users', user.uid), {
        characterCustomization: customization
      });`;

const replacement3 = `      await updateDoc(doc(db, 'users', user.uid), {
        character_config: customization
      });`;

const target4 = `              {part.options.map(option => {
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
                  </button>`;

const replacement4 = `              {part.options.map(option => {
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
                  </button>`;

content = content.replace(target1, replacement1);
content = content.replace(target2, replacement2);
content = content.replace(target3, replacement3);
content = content.replace(target4, replacement4);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched CharacterScreen');
