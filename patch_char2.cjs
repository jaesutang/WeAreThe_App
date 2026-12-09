const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target2 = `  const [customization, setCustomization] = useState<Record<string, string>>(() => userData?.character_config || {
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

const replacement2 = `  const defaultCustomization = {
    gender: 'male',
    hair: 'short',
    top: 'tshirt',
    bottom: 'shorts',
    socks: 'ankle',
    shoes: 'sneakers',
  };

  const [customization, setCustomization] = useState<Record<string, string>>(() => {
    if (userData?.character_config) {
      const config = { ...defaultCustomization, ...userData.character_config };
      delete config.shape;
      delete config.avatarShape;
      return config as Record<string, string>;
    }
    return defaultCustomization;
  });

  useEffect(() => {
    if (userData?.character_config) {
      setCustomization(prev => {
        const config = { ...defaultCustomization, ...userData.character_config, ...prev };
        delete config.shape;
        delete config.avatarShape;
        return config as Record<string, string>;
      });
    }
  }, [userData?.character_config]);`;

content = content.replace(target2, replacement2);
fs.writeFileSync('src/App.tsx', content);
console.log('Patched Char Initialization');
