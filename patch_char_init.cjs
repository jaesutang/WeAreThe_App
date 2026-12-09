const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `  const [customization, setCustomization] = useState<Record<string, string>>({
    gender: '남성',
    hair: '짧은 머리',
    top: '티셔츠',
    bottom: '반바지',
    socks: '발목 양말',
    shoes: '운동화',
  });`;

const replacement = `  const [customization, setCustomization] = useState<Record<string, string>>(() => userData?.characterCustomization || {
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

content = content.replace(target, replacement);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched char init');
