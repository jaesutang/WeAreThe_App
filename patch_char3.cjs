const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `  const defaultCustomization = {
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

const replacement = `  const defaultCustomization = {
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
      const config = { ...defaultCustomization, ...userData.character_config };
      delete config.shape;
      delete config.avatarShape;
      setCustomization(config as Record<string, string>);
      setIsInitialized(true);
    }
  }, [userData?.character_config, isInitialized]);`;

content = content.replace(target, replacement);
fs.writeFileSync('src/App.tsx', content);
console.log('Patched Char Initialization 3');
